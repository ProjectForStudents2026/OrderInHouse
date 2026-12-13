import asyncio
import logging
from contextlib import AsyncExitStack

from mcp import ClientSession
from mcp.client.sse import sse_client

from config import settings

logger = logging.getLogger("yasny_dom.mcp")
if not logger.handlers:
    _handler = logging.StreamHandler()
    _handler.setFormatter(
        logging.Formatter("%(asctime)s [%(levelname)s] %(name)s: %(message)s")
    )
    logger.addHandler(_handler)
logger.setLevel(logging.INFO)
logger.propagate = False

_stack: AsyncExitStack | None = None
_session: ClientSession | None = None
_tools: list[dict] = []


async def _connect() -> None:
    global _stack, _session, _tools
    await stop()
    _stack = AsyncExitStack()
    try:
        read, write = await _stack.enter_async_context(sse_client(settings.mcp_url))
        _session = await _stack.enter_async_context(ClientSession(read, write))
        await _session.initialize()
        listed = await _session.list_tools()
        allowed = set(settings.mcp_tools)
        selected = [tool for tool in listed.tools if not allowed or tool.name in allowed]
        _tools = [
            {
                "name": tool.name,
                "description": tool.description or "",
                "parameters": _schema(tool),
            }
            for tool in selected
        ]
        logger.info(
            "MCP: подключено к %s, инструментов %d: %s",
            settings.mcp_url,
            len(_tools),
            ", ".join(tool["name"] for tool in _tools) or "нет",
        )
    except Exception as exc:
        logger.error("MCP: не удалось подключиться к %s (%s)", settings.mcp_url, exc)
        await stop()


async def start(attempts: int = 5, delay: float = 2.0) -> None:
    if not settings.mcp_url:
        logger.info("MCP: адрес сервера не задан (MCP_URL), инструменты недоступны")
        return
    for attempt in range(1, attempts + 1):
        await _connect()
        if is_ready():
            return
        if attempt < attempts:
            logger.info("MCP: повтор подключения через %.0f с (%d/%d)", delay, attempt, attempts)
            await asyncio.sleep(delay)


async def stop() -> None:
    global _stack, _session, _tools
    _session = None
    _tools = []
    if _stack is not None:
        try:
            await _stack.aclose()
        except Exception as exc:
            logger.warning("MCP: ошибка при закрытии соединения (%s)", exc)
        _stack = None


def tools() -> list[dict]:
    return _tools


def _schema(tool) -> dict:
    raw = getattr(tool, "input_schema", None) or getattr(tool, "inputSchema", None) or {}
    if not isinstance(raw, dict):
        raw = {}
    raw.setdefault("type", "object")
    raw.setdefault("properties", {})
    return raw


def is_ready() -> bool:
    return _session is not None and bool(_tools)


async def call_tool(name: str, arguments: dict) -> str:
    if _session is None:
        raise RuntimeError("MCP-сессия не установлена")
    result = await _session.call_tool(name, arguments)
    parts: list[str] = []
    for item in result.content:
        text = getattr(item, "text", None)
        if text:
            parts.append(text)
    text = "\n".join(parts).strip()
    if getattr(result, "is_error", False) or getattr(result, "isError", False):
        logger.warning("MCP: инструмент %s вернул ошибку: %s", name, text[:500])
        return text or "Инструмент вернул ошибку."
    return text

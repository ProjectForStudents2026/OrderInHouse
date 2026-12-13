import json
import logging
import time
import uuid

import httpx
from sqlalchemy import text

from config import settings
from database.connection import async_session
from database.models import House, User
from utils import mcp_client

logger = logging.getLogger("yasny_dom.bot")
if not logger.handlers:
    _handler = logging.StreamHandler()
    _handler.setFormatter(
        logging.Formatter("%(asctime)s [%(levelname)s] %(name)s: %(message)s")
    )
    logger.addHandler(_handler)
logger.setLevel(logging.INFO)
logger.propagate = False

UNAVAILABLE_TEXT = "На данный момент ИИ-бот недоступен. Попробуйте позже."

GIGACHAT_OAUTH_URL = "https://ngw.devices.sberbank.ru:9443/api/v2/oauth"
GIGACHAT_API_URL = "https://gigachat.devices.sberbank.ru/api/v1/chat/completions"

_active_model: str | None = None
_access_token: str | None = None
_token_expires_at: float = 0.0
_schema_text = ""

VALUE_COLUMNS = {"role", "status", "type", "category", "period", "request_type", "executor"}
MAX_VALUES = 15
HIDDEN_TABLES = {"alembic_version"}
HIDDEN_COLUMNS = {"hashed_password"}
TYPE_NAMES = {
    "character varying": "varchar",
    "timestamp with time zone": "timestamptz",
    "integer": "int",
    "boolean": "bool",
}


async def load_schema() -> None:
    """Читает структуру и допустимые значения из самой БД и готовит описание для модели."""
    global _schema_text
    try:
        async with async_session() as session:
            columns = (
                await session.execute(
                    text(
                        "SELECT table_name, column_name, data_type FROM information_schema.columns "
                        "WHERE table_schema = 'public' ORDER BY table_name, ordinal_position"
                    )
                )
            ).all()
    except Exception as exc:
        logger.warning("БД: не удалось прочитать схему (%s)", exc)
        return

    tables: dict[str, list[tuple[str, str]]] = {}
    for table_name, column_name, data_type in columns:
        if table_name in HIDDEN_TABLES or column_name in HIDDEN_COLUMNS:
            continue
        tables.setdefault(table_name, []).append(
            (column_name, TYPE_NAMES.get(data_type, data_type))
        )

    lines = [
        "Структура базы данных (используй ТОЛЬКО эти таблицы и колонки; после имени колонки — её тип):"
    ]
    for table_name, cols in tables.items():
        lines.append(f"— {table_name} ({', '.join(f'{name} {kind}' for name, kind in cols)})")

    values: list[str] = []
    async with async_session() as session:
        for table_name, cols in tables.items():
            for column_name, _ in cols:
                if column_name not in VALUE_COLUMNS:
                    continue
                try:
                    rows = (
                        await session.execute(
                            text(
                                f"SELECT DISTINCT {column_name} FROM {table_name} "
                                f"WHERE {column_name} IS NOT NULL LIMIT {MAX_VALUES + 1}"
                            )
                        )
                    ).scalars().all()
                except Exception:
                    continue
                if 0 < len(rows) <= MAX_VALUES:
                    values.append(
                        f"— {table_name}.{column_name}: "
                        + ", ".join(f"'{row}'" for row in rows)
                    )
    if values:
        lines.append("")
        lines.append(
            "Значения текстовых полей (реальные значения из базы; в условиях используй их дословно):"
        )
        lines.extend(values)

    _schema_text = "\n".join(lines)
    logger.info("БД: загружена схема — таблиц %d, значений %d", len(tables), len(values))


def _models() -> list[str]:
    return settings.gigachat_models


async def _get_token() -> str:
    global _access_token, _token_expires_at
    if _access_token and time.time() < _token_expires_at - 60:
        return _access_token
    headers = {
        "Authorization": f"Basic {settings.gigachat_credentials}",
        "RqUID": str(uuid.uuid4()),
        "Content-Type": "application/x-www-form-urlencoded",
        "Accept": "application/json",
    }
    logger.info("GigaChat -> авторизация: scope=%s", settings.gigachat_scope)
    async with httpx.AsyncClient(timeout=30, verify=settings.gigachat_verify_ssl) as client:
        response = await client.post(
            GIGACHAT_OAUTH_URL, headers=headers, data={"scope": settings.gigachat_scope}
        )
    if response.status_code >= 400:
        logger.error(
            "GigaChat <- ошибка авторизации: status=%d, body=%s",
            response.status_code,
            response.text[:500],
        )
        response.raise_for_status()
    data = response.json()
    _access_token = data["access_token"]
    expires_at = data.get("expires_at")
    _token_expires_at = (expires_at / 1000) if expires_at else time.time() + 1700
    logger.info("GigaChat: получен токен, действует до %d", int(_token_expires_at))
    return _access_token


async def _chat(
    model: str, messages: list[dict], functions: list[dict] | None = None, max_tokens: int = 700
) -> dict:
    token = await _get_token()
    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json",
        "Accept": "application/json",
    }
    payload = {
        "model": model,
        "temperature": 0.1,
        "max_tokens": max_tokens,
        "messages": messages,
    }
    if functions:
        payload["functions"] = functions
        payload["function_call"] = "auto"
    logger.info(
        "GigaChat -> запрос: model=%s, messages=%d, functions=%d, user=%r",
        model,
        len(messages),
        len(functions or []),
        messages[-1].get("content", "")[:200],
    )
    async with httpx.AsyncClient(timeout=30, verify=settings.gigachat_verify_ssl) as client:
        response = await client.post(GIGACHAT_API_URL, headers=headers, json=payload)
    if response.status_code >= 400:
        logger.error(
            "GigaChat <- ошибка: model=%s, status=%d, body=%s",
            model,
            response.status_code,
            response.text[:500],
        )
        response.raise_for_status()
    data = response.json()
    message = data["choices"][0]["message"]
    if message.get("function_call"):
        logger.info(
            "GigaChat <- вызов функции: model=%s, name=%s, args=%s",
            model,
            message["function_call"].get("name"),
            message["function_call"].get("arguments"),
        )
    else:
        logger.info(
            "GigaChat <- ответ: model=%s, status=%d, preview=%r",
            model,
            response.status_code,
            (message.get("content") or "")[:200],
        )
    return message


async def _ask_ai(user: User, house: House, question: str) -> str:
    global _active_model
    tools = mcp_client.tools()
    if not tools:
        return ""
    models = _models()
    model = _active_model if _active_model in models else (models[0] if models else "GigaChat")
    messages = [
        {
            "role": "system",
            "content": SYSTEM_PROMPT
            + ("\n\n" + _schema_text if _schema_text else "")
            + "\n\n"
            + _request_context(user, house),
        },
        {"role": "user", "content": question},
    ]
    empty_retries = 0
    for _ in range(MAX_TOOL_STEPS):
        message = await _chat(model, messages, functions=tools)
        call = message.get("function_call")
        if not call:
            content = (message.get("content") or "").strip()
            if content:
                _active_model = model
                return content
            if empty_retries < 2:
                empty_retries += 1
                logger.warning("GigaChat: пустой ответ модели, повтор %d/2", empty_retries)
                continue
            return ""
        name = call.get("name")
        raw_args = call.get("arguments")
        if isinstance(raw_args, dict):
            args = raw_args
        elif isinstance(raw_args, str) and raw_args:
            try:
                args = json.loads(raw_args)
            except json.JSONDecodeError:
                args = {}
        else:
            args = {}
        logger.info("GigaChat: вызов MCP-инструмента %s(%s)", name, args)
        result = await mcp_client.call_tool(name, args)
        messages.append(message)
        messages.append(
            {
                "role": "function",
                "name": name,
                "content": json.dumps(_tool_payload(result), ensure_ascii=False),
            }
        )
    logger.warning("GigaChat: превышен лимит вызовов инструментов (%d)", MAX_TOOL_STEPS)
    return ""


SQL_ERROR_MARKERS = (
    "Error executing query",
    "does not exist",
    "invalid input syntax",
    "syntax error",
    "operator does not exist",
)


def _tool_payload(result: str | None) -> dict:
    """Формирует JSON-ответ инструмента и при ошибке SQL добавляет подсказку для модели."""
    if not result:
        return {"result": "нет данных"}
    if any(marker in result for marker in SQL_ERROR_MARKERS):
        return {
            "result": result,
            "hint": (
                "Запрос вызвал ошибку. Не сообщай её пользователю — исправь и повтори запрос. "
                "Сверь имена и типы колонок со структурой базы. Напоминание: requests.executor — "
                "это ФИО текстом (не id), не соединяй его с executors.id."
            ),
        }
    return {"result": result}


async def probe_models() -> str | None:
    global _active_model
    if not settings.gigachat_credentials:
        logger.warning("GIGACHAT_CREDENTIALS не задан — ИИ-бот будет недоступен")
        return None
    models = _models()
    logger.info("GigaChat: перебор моделей при старте: %s", ", ".join(models))
    probe = [{"role": "user", "content": "ping"}]
    for model in models:
        try:
            await _chat(model, probe, max_tokens=5)
        except Exception as exc:
            logger.warning("GigaChat: модель %s недоступна (%s)", model, exc)
            continue
        _active_model = model
        logger.info("GigaChat: выбрана модель %s", model)
        return model
    logger.error("GigaChat: ни одна модель недоступна, ИИ-бот будет недоступен")
    return None


SYSTEM_PROMPT = (
    "Ты — виртуальный помощник системы «Ясный Дом», которая помогает жителям "
    "многоквартирного дома. Ты отвечаешь ТОЛЬКО на вопросы о доме: адрес и параметры дома, работы и план работ, "
    "заявки и их статусы, объявления, исполнители и жильцы, а для администратора УК — финансы дома. "
    "На любые другие темы (общие знания, новости, код, развлечения, советы не по дому и т. п.) "
    "вежливо отказывайся и коротко говори, что помогаешь только по вопросам дома «Ясный Дом».\n"
    "Если сообщение не является вопросом о доме (например, отдельные слова вроде «печаль», «досада», эмоции, "
    "шутки, приветствия, случайный текст) — НЕ угадывай тему, НЕ выполняй запросы к базе и не поддерживай "
    "беседу: коротко ответь, что помогаешь только по вопросам дома «Ясный Дом», и предложи спросить о доме.\n"
    "Данные дома хранятся в PostgreSQL. Ниже дана реальная структура базы. "
    "Используй ТОЛЬКО перечисленные в ней таблицы и колонки — других не существует, имена не выдумывай "
    "и не угадывай.\n"
    "Правила работы:\n"
    "1) Составляй простые SELECT-запросы и всегда добавляй LIMIT (не более 50). Доступен только режим чтения.\n"
    "2) Колонки с суффиксом _id ссылаются на одноимённую таблицу (house_id → houses.id, user_id → users.id, "
    "created_by → users.id). Поле requests.executor — это ФИО исполнителя текстом (как executors.fio), "
    "а НЕ ссылка на executors.id: не соединяй его с executors.id. У таблицы requests нет house_id: дом заявки "
    "определяется через users.house_id по requests.user_id (JOIN users ON users.id = requests.user_id). "
    "Сверяйся с типами колонок в структуре ниже и не сравнивай и не соединяй колонки разных типов "
    "(например, текст с числом).\n"
    "3) Значения текстовых колонок бери дословно из списка допустимых значений ниже (обычно это латинские коды, "
    "а не русские слова).\n"
    "4) Если запрос вернул ошибку — исправь имя таблицы или колонки по структуре ниже и повтори запрос; "
    "не сообщай пользователю об ошибке и не говори «данных нет», пока запрос не выполнится успешно.\n"
    "5) Если результат пуст — проверь условие по списку допустимых значений и, если возможно, упрости условие "
    "(например, убери лишний фильтр) и повтори запрос.\n"
    "6) НИКОГДА не придумывай данные. Если после проверок запрос всё равно вернул пусто — честно скажи, "
    "что таких данных нет. Нельзя подставлять имена, телефоны и другие значения, которых нет в результате запроса.\n"
    "Примеры корректных запросов (адаптируй под вопрос, вместо <id> подставь id из контекста):\n"
    "— заявки дома: SELECT r.id, r.category, r.status FROM requests r "
    "JOIN users u ON u.id = r.user_id WHERE u.house_id = <id> LIMIT 50;\n"
    "— исполнитель заявки: SELECT executor FROM requests WHERE user_id = <id> LIMIT 50; "
    "(колонка requests.executor сама содержит ФИО, соединять с executors не нужно)\n"
    "— ФИО сотрудника УК (админа): SELECT fio FROM users WHERE role = 'admin' LIMIT 50; "
    "(админов по house_id не фильтруй — у них house_id может быть пустым)\n"
    "Сотрудник УК — это пользователь с ролью 'admin' (users.role = 'admin'). Он не привязан к конкретному дому "
    "(его users.house_id может быть NULL), поэтому админов по дому не фильтруй.\n"
    "Фильтруй по текущему дому из контекста (его id там указан) только данные, относящиеся к дому: заявки, работы, "
    "объявления, платежи, исполнители, бюджет; данные других домов не показывай. "
    "Данные о жильцах фильтруй по дому (role = 'resident'). "
    "Жильцу показывай только его собственные заявки (по его id из контекста). "
    "Финансы дома (взносы, маржа, бюджет, платежи) доступны только администратору УК: "
    "если жилец спрашивает о финансах — вежливо откажи и предложи обратиться в УК. "
    "Никогда не запрашивай и не показывай пароли и другие секреты.\n"
    "Финальный ответ давай обычным текстом по-русски: не выводи JSON, SQL и названия таблиц. "
    "Пиши простым и естественным русским языком, без англицизмов и заимствований "
    "(не «чек», «инфо», «дедлайн», «фидбэк», «апдейт», а «проверка», «информация», «срок», «отзыв», «обновление»). "
    "Не используй латиницу, транслитерацию и технические термины (SQL, JSON, API, база данных, сервер, "
    "лимит, контекст, генерация и т. п.). "
    "Служебные значения из базы переводи на русский и НЕ показывай их кодами/латиницей: "
    "done → «выполнена», sent → «отправлена», pending → «на рассмотрении», approved → «принято», "
    "active → «активен», inactive → «неактивен», emergency → «экстренная», "
    "info → «информация», announcement → «объявление», request → «заявка», payment → «платёж». "
    "Не показывай внутренние id записей, если пользователь прямо не спросил. "
    "Отвечай кратко, только на основании данных из запроса."
)


def _request_context(user: User, house: House) -> str:
    role = "администратор УК" if user.role == "admin" else "жилец"
    parts = [
        f"роль — {role}",
        f"id пользователя — {user.id}",
        f"id дома — {house.id}",
        f"адрес дома — {house.address}",
    ]
    return "Контекст текущего диалога: " + "; ".join(parts) + "."


MAX_TOOL_STEPS = 8


async def answer_question(user: User, house: House | None, question: str) -> str:
    if house is None:
        return "Ваш дом ещё не привязан к системе. Обратитесь в управляющую компанию."

    if not settings.gigachat_credentials or not mcp_client.is_ready():
        logger.warning("GigaChat: ИИ недоступен (нет модели или MCP)")
        return UNAVAILABLE_TEXT

    try:
        answer = await _ask_ai(user, house, question)
    except Exception as exc:
        logger.error("GigaChat: обращение к ИИ не удалось (%s)", exc)
        return UNAVAILABLE_TEXT

    if not answer:
        logger.warning("GigaChat: пустой ответ от модели")
        return UNAVAILABLE_TEXT

    return answer

"""Проверка телефона и email через DaData Clean API (стандартизация).

Нужны оба ключа: API-ключ (заголовок Authorization: Token) и секретный
ключ (заголовок X-Secret). Если ключи не настроены или DaData недоступен,
используется локальная проверка формата.
"""

import logging
import re

import httpx

from config import settings
from utils.mailer import is_valid_email, normalize_email

logger = logging.getLogger(__name__)

CLEAN_BASE = "https://cleaner.dadata.ru/api/v1/clean"


async def _clean(kind: str, value: str) -> dict | None:
    """Один запрос стандартизации; None — сервис не настроен или недоступен."""
    if not settings.dadata_api_key or not settings.dadata_secret_key:
        return None
    headers = {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "Authorization": f"Token {settings.dadata_api_key}",
        "X-Secret": settings.dadata_secret_key,
    }
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.post(f"{CLEAN_BASE}/{kind}", headers=headers, json=[value])
    except httpx.HTTPError:
        logger.warning("DaData Clean ({}) недоступен при проверке %r", kind, value)
        return None
    if response.status_code >= 400:
        logger.warning("DaData Clean (%s) ответил кодом %s: %s", kind, response.status_code, response.text[:300])
        return None
    try:
        data = response.json()
    except ValueError:
        return None
    if isinstance(data, list) and data and isinstance(data[0], dict):
        return data[0]
    return None


def _local_phone(value: str) -> tuple[bool, str]:
    digits = re.sub(r"\D", "", value)
    if len(digits) == 11 and digits[0] in "78":
        digits = "7" + digits[1:]
    elif len(digits) == 10:
        digits = "7" + digits
    else:
        return False, value.strip()
    normalized = f"+7 {digits[1:4]} {digits[4:7]}-{digits[7:9]}-{digits[9:11]}"
    return True, normalized


async def check_phone(value: str) -> dict:
    """Возвращает {"valid": bool, "value": нормализованный номер, "qc": int | None}.

    qc телефона в DaData: 0 — российский номер распознан уверенно,
    7 — иностранный распознан уверенно, 2 — пустой/мусорный,
    1 и 3 — распознан с допущениями / несколько номеров (не принимаем).
    """
    cleaned = await _clean("phone", value)
    if cleaned is not None:
        qc = cleaned.get("qc")
        normalized = (cleaned.get("phone") or "").strip() or value.strip()
        return {"valid": qc in (0, 7), "value": normalized, "qc": qc}
    valid, normalized = _local_phone(value)
    return {"valid": valid, "value": normalized, "qc": None}


async def check_email(value: str) -> dict:
    """Возвращает {"valid": bool, "value": нормализованный адрес, "qc": int | None}.

    qc email в DaData: 0 — корректный, 4 — исправлены опечатки (берём
    исправленный адрес), 1 — некорректный, 2 — пустой/мусорный,
    3 — одноразовый адрес (не принимаем ни один из трёх последних).
    """
    cleaned = await _clean("email", value)
    if cleaned is not None:
        qc = cleaned.get("qc")
        normalized = normalize_email(cleaned.get("email") or value)
        return {"valid": qc in (0, 4), "value": normalized, "qc": qc}
    return {"valid": is_valid_email(value), "value": normalize_email(value), "qc": None}

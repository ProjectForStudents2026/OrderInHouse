import logging
import re
from typing import Annotated

import httpx
from fastapi import APIRouter, HTTPException, Query, status

from config import settings
from utils.dadata_clean import check_email, check_phone

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/address", tags=["Адреса"])

DADATA_BASE = "https://suggestions.dadata.ru/suggestions/api/4_1/rs/suggest"
ADDRESS_URL = f"{DADATA_BASE}/address"
FIO_URL = f"{DADATA_BASE}/fio"
COUNTRY = "Россия"
SUGGESTIONS_LIMIT = 10

Bounds = tuple[str, str] | None

STREET_TYPE_WORDS = {
    "ул", "улица", "пр", "просп", "проспект", "пр-кт", "пер", "переулок",
    "проезд", "шоссе", "бульвар", "б-р", "пл", "площадь", "наб", "набережная",
    "аллея", "тупик", "мкр", "микрорайон", "кв-л", "квартал",
}

NAME_WORD = re.compile(r"[А-Яа-яЁёA-Za-z]+")


def _capitalize_name(value: str) -> str:
    """Приводит названия из DaData (часто капсом) к обычному виду."""
    return NAME_WORD.sub(lambda match: match.group(0).capitalize(), value)


async def _request(url: str, payload: dict) -> list[dict]:
    """Выполняет запрос к DaData и возвращает список подсказок."""
    if not settings.dadata_api_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Сервис подсказок адреса не настроен",
        )
    body = {**payload, "count": SUGGESTIONS_LIMIT, "language": "ru"}
    headers = {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "Authorization": f"Token {settings.dadata_api_key}",
    }
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.post(url, headers=headers, json=body)
    except httpx.HTTPError:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Сервис подсказок адреса недоступен",
        )
    if response.status_code >= 400:
        logger.warning("DaData ответил кодом %s: %s", response.status_code, response.text[:500])
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Сервис подсказок адреса недоступен",
        )
    return response.json().get("suggestions", [])


async def _address_suggest(query: str, location: dict, bounds: Bounds) -> list[dict]:
    payload: dict = {"query": query, "locations": [location]}
    if bounds:
        payload["from_bound"] = {"value": bounds[0]}
        payload["to_bound"] = {"value": bounds[1]}
    return await _request(ADDRESS_URL, payload)


def _city_location(city_fias_id: str | None, city: str | None) -> dict:
    if city_fias_id:
        return {"country": COUNTRY, "city_fias_id": city_fias_id}
    if city:
        return {"country": COUNTRY, "city": city}
    return {"country": COUNTRY}


def _normalize_street(value: str) -> str:
    text = value.lower().replace("ё", "е")
    text = re.sub(r"[^\w\s]", " ", text)
    words = [word for word in text.split() if word and word not in STREET_TYPE_WORDS]
    return " ".join(words)


def _street_items(suggestions: list[dict]) -> list[dict]:
    result = []
    for item in suggestions:
        data = item.get("data", {})
        street = data.get("street") or data.get("settlement")
        if not street:
            continue
        result.append(
            {
                "value": street,
                "label": data.get("street_with_type") or street,
                "fiasId": data.get("street_fias_id") or data.get("settlement_fias_id"),
            }
        )
    return result


async def _street_suggestions(query: str, city_fias_id: str | None, city: str | None) -> list[dict]:
    """Подсказки улиц: строгий запрос по уровню улицы, при пустом ответе или ошибке — без ограничения уровня."""
    location = _city_location(city_fias_id, city)
    for bounds in (("street", "street"), None):
        try:
            result = _street_items(await _address_suggest(query, location, bounds))
        except HTTPException as exc:
            if exc.status_code == status.HTTP_503_SERVICE_UNAVAILABLE:
                raise
            continue
        if result:
            return result
    return []


@router.get(
    "/cities",
    summary="Подсказки городов",
    responses={status.HTTP_503_SERVICE_UNAVAILABLE: {"description": "Сервис подсказок не настроен"}},
)
async def cities(
    query: Annotated[str, Query(min_length=2, max_length=100, description="Название города")],
) -> list[dict]:
    suggestions = await _address_suggest(query, {"country": COUNTRY}, ("city", "city"))
    result = []
    for item in suggestions:
        data = item.get("data", {})
        city = data.get("city") or data.get("settlement")
        if not city:
            continue
        region = data.get("region_with_type")
        result.append(
            {
                "value": city,
                "label": f"{city}, {region}" if region else city,
                "fiasId": data.get("city_fias_id") or data.get("settlement_fias_id"),
            }
        )
    return result


@router.get(
    "/streets",
    summary="Подсказки улиц",
    responses={status.HTTP_503_SERVICE_UNAVAILABLE: {"description": "Сервис подсказок не настроен"}},
)
async def streets(
    query: Annotated[str, Query(min_length=2, max_length=100, description="Название улицы")],
    city_fias_id: Annotated[str | None, Query(description="ФИАС-идентификатор города")] = None,
    city: Annotated[str | None, Query(max_length=100, description="Название города")] = None,
) -> list[dict]:
    return await _street_suggestions(query, city_fias_id, city)


@router.get(
    "/houses",
    summary="Подсказки домов",
    responses={status.HTTP_503_SERVICE_UNAVAILABLE: {"description": "Сервис подсказок не настроен"}},
)
async def houses(
    query: Annotated[str, Query(min_length=1, max_length=50, description="Номер дома")],
    city_fias_id: Annotated[str | None, Query(description="ФИАС-идентификатор города")] = None,
    city: Annotated[str | None, Query(max_length=100, description="Название города")] = None,
    street_fias_id: Annotated[str | None, Query(description="ФИАС-идентификатор улицы")] = None,
    street: Annotated[str | None, Query(max_length=100, description="Название улицы")] = None,
) -> list[dict]:
    location = _city_location(city_fias_id, city)
    if street_fias_id:
        location["street_fias_id"] = street_fias_id
    elif street:
        location["street"] = street
    suggestions = await _address_suggest(query, location, ("house", "house"))
    result = []
    for item in suggestions:
        data = item.get("data", {})
        house = data.get("house")
        if not house:
            continue
        result.append(
            {
                "value": house,
                "label": item.get("unrestricted_value") or house,
                "fiasId": data.get("house_fias_id") or data.get("fias_id"),
            }
        )
    return result


@router.get(
    "/suggest",
    summary="Подсказки полного адреса",
    responses={status.HTTP_503_SERVICE_UNAVAILABLE: {"description": "Сервис подсказок не настроен"}},
)
async def suggest(
    query: Annotated[str, Query(min_length=3, max_length=200, description="Адрес одной строкой")],
) -> list[dict]:
    suggestions = await _address_suggest(query, {"country": COUNTRY}, None)
    result = []
    for item in suggestions:
        data = item.get("data", {})
        city = _capitalize_name(data.get("city") or data.get("settlement") or "")
        street = _capitalize_name(data.get("street") or "")
        house = data.get("house") or ""
        if not street and not house:
            continue
        parts = []
        if city:
            parts.append(f"г. {city}")
        if street:
            parts.append(f"ул. {street}")
        if house:
            parts.append(f"д. {house}")
        result.append(
            {
                "value": ", ".join(parts),
                "city": city,
                "street": street,
                "house": house,
                "cityFias": data.get("city_fias_id") or data.get("settlement_fias_id"),
                "streetFias": data.get("street_fias_id") or data.get("settlement_fias_id"),
            }
        )
    return result


@router.get(
    "/fio",
    summary="Подсказки ФИО",
    responses={status.HTTP_503_SERVICE_UNAVAILABLE: {"description": "Сервис подсказок не настроен"}},
)
async def fio(
    query: Annotated[str, Query(min_length=2, max_length=60, description="Фамилия, имя или отчество")],
) -> list[dict]:
    suggestions = await _request(FIO_URL, {"query": query})
    return [{"value": item["value"]} for item in suggestions if item.get("value")]


@router.get(
    "/verify-phone",
    summary="Проверка телефона через DaData",
    responses={status.HTTP_503_SERVICE_UNAVAILABLE: {"description": "Сервис подсказок не настроен"}},
)
async def verify_phone(
    phone: Annotated[str, Query(min_length=1, max_length=64, description="Телефон для проверки")],
) -> dict:
    """Проверяет номер стандартизацией DaData; без настроенных ключей — локальный формат."""
    result = await check_phone(phone)
    return {"valid": result["valid"], "phone": result["value"], "qc": result["qc"]}


@router.get(
    "/verify-email",
    summary="Проверка электронной почты через DaData",
    responses={status.HTTP_503_SERVICE_UNAVAILABLE: {"description": "Сервис подсказок не настроен"}},
)
async def verify_email(
    email: Annotated[str, Query(min_length=1, max_length=255, description="Электронная почта для проверки")],
) -> dict:
    """Проверяет адрес стандартизацией DaData; без ключей — локальный формат."""
    result = await check_email(email)
    return {"valid": result["valid"], "email": result["value"], "qc": result["qc"]}


@router.get(
    "/verify-street",
    summary="Проверка улицы в городе",
    responses={status.HTTP_503_SERVICE_UNAVAILABLE: {"description": "Сервис подсказок не настроен"}},
)
async def verify_street(
    street: Annotated[str, Query(min_length=2, max_length=100, description="Название улицы")],
    city: Annotated[str | None, Query(max_length=100, description="Название города")] = None,
    city_fias_id: Annotated[str | None, Query(description="ФИАС-идентификатор города")] = None,
) -> dict:
    """Проверяет, что улица существует в указанном городе. При выключенном сервисе возвращает valid=None."""
    if not settings.dadata_api_key:
        return {"valid": None, "street": None}
    try:
        options = await _street_suggestions(street, city_fias_id, city)
    except HTTPException:
        return {"valid": None, "street": None}
    target = _normalize_street(street)
    if target:
        for item in options:
            candidate = _normalize_street(item["value"])
            if candidate and (candidate == target or candidate.startswith(target) or target.startswith(candidate)):
                return {"valid": True, "street": item["value"]}
    return {"valid": False, "street": None}

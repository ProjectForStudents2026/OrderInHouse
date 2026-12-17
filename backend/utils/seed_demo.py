"""Демо-данные для сайта: дом, жилец и администратор УК.

Вызывается при старте приложения (main.lifespan). Идемпотентно: при
каждом запуске приводит демо-аккаунты к заданным логинам и паролям.
"""

import logging

from sqlalchemy import select

from database.connection import async_session
from database.models import House, User
from utils.security import hash_password

logger = logging.getLogger(__name__)

DEMO_HOUSE_ADDRESS = "г. Пенза, ул. Демонстрационная, д. 1"
DEMO_RESIDENT = {"username": "user", "password": "mCP456_kaPi"}
DEMO_ADMIN = {"username": "admin", "password": "mCP456_kaAD"}


async def _upsert_user(db, username: str, **fields) -> None:
    existing = (
        await db.execute(select(User).where(User.username == username))
    ).scalar_one_or_none()
    if existing is None:
        db.add(User(username=username, **fields))
    else:
        for key, value in fields.items():
            setattr(existing, key, value)


async def seed_demo_users(session_factory=None) -> None:
    factory = session_factory or async_session
    try:
        async with factory() as db:
            house = (
                await db.execute(select(House).where(House.address == DEMO_HOUSE_ADDRESS))
            ).scalar_one_or_none()
            if house is None:
                house = House(
                    address=DEMO_HOUSE_ADDRESS,
                    apartments_count=120,
                    monthly_fee=5000,
                    margin_percent=5,
                )
                db.add(house)
                await db.flush()

            await _upsert_user(
                db,
                DEMO_RESIDENT["username"],
                hashed_password=hash_password(DEMO_RESIDENT["password"]),
                role="resident",
                fio="Демонстрационный жилец",
                house_id=house.id,
                entrance="1",
                apartment_number="1",
                floor="1",
                phone="+7 900 000-00-00",
                email="user@yasnydom.local",
                email_verified=True,
                status="approved",
                agreement_accepted=True,
            )
            await _upsert_user(
                db,
                DEMO_ADMIN["username"],
                hashed_password=hash_password(DEMO_ADMIN["password"]),
                role="admin",
                fio="Администратор управляющей компании",
                house_id=None,
                entrance=None,
                apartment_number=None,
                floor=None,
                phone="+7 900 000-00-01",
                email="admin@yasnydom.local",
                email_verified=True,
                status="approved",
                agreement_accepted=True,
            )
            await db.commit()
            logger.info("Демо-данные внесены: жилец %s, администратор %s", DEMO_RESIDENT["username"], DEMO_ADMIN["username"])
    except Exception:
        logger.exception("Не удалось внести демо-данные")

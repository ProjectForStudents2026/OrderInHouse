import asyncio
from datetime import date

from sqlalchemy import select

from database.connection import async_session
from database.models import BudgetItem, User, Work
from utils.security import hash_password

ADMIN = {
    "username": "admin",
    "password": "admin123",
    "fio": "Администратор УК",
    "city": "Пенза",
    "street": "Приборостроителей",
    "house_number": "3",
    "entrance": "-",
    "apartment_number": "-",
    "floor": "-",
}

RESIDENTS = [
    {"username": "resident1", "fio": "Иванов Иван Иванович", "apartment_number": "1", "entrance": "1", "floor": "1"},
    {"username": "resident2", "fio": "Петрова Анна Сергеевна", "apartment_number": "2", "entrance": "1", "floor": "2"},
    {"username": "resident3", "fio": "Сидоров Пётр Алексеевич", "apartment_number": "3", "entrance": "1", "floor": "3"},
    {"username": "resident4", "fio": "Кузнецова Ольга Ивановна", "apartment_number": "4", "entrance": "1", "floor": "4"},
    {"username": "resident5", "fio": "Смирнов Дмитрий Олегович", "apartment_number": "5", "entrance": "1", "floor": "5"},
]

BUDGET_ITEMS = [
    {"name": "Уборка территории", "cost_price": 4000, "margin": 400, "period": "ежемесячно"},
    {"name": "Вывоз мусора", "cost_price": 5000, "margin": 500, "period": "ежемесячно"},
    {"name": "Обслуживание лифта", "cost_price": 6000, "margin": 600, "period": "ежемесячно"},
]

WORKS = [
    {
        "title": "Ремонт освещения в подъезде",
        "planned_date": date(2026, 12, 15),
        "cost": 3500,
        "description": "Замена ламп и светильников на лестничных клетках.",
        "status": "planned",
    },
]


async def seed() -> None:
    async with async_session() as db:
        if await db.scalar(select(User).where(User.username == ADMIN["username"])) is None:
            db.add(
                User(
                    username=ADMIN["username"],
                    hashed_password=hash_password(ADMIN["password"]),
                    role="admin",
                    fio=ADMIN["fio"],
                    city=ADMIN["city"],
                    street=ADMIN["street"],
                    house_number=ADMIN["house_number"],
                    entrance=ADMIN["entrance"],
                    apartment_number=ADMIN["apartment_number"],
                    floor=ADMIN["floor"],
                    status="approved",
                    agreement_accepted=True,
                )
            )

        for item in RESIDENTS:
            if await db.scalar(select(User).where(User.username == item["username"])) is not None:
                continue
            db.add(
                User(
                    username=item["username"],
                    hashed_password=hash_password("resident123"),
                    role="resident",
                    fio=item["fio"],
                    city="Пенза",
                    street="Приборостроителей",
                    house_number="3",
                    entrance=item["entrance"],
                    apartment_number=item["apartment_number"],
                    floor=item["floor"],
                    status="approved",
                    agreement_accepted=True,
                )
            )

        for item in BUDGET_ITEMS:
            if await db.scalar(select(BudgetItem).where(BudgetItem.name == item["name"])) is not None:
                continue
            db.add(BudgetItem(**item))

        for item in WORKS:
            if await db.scalar(select(Work).where(Work.title == item["title"])) is not None:
                continue
            db.add(Work(**item))

        await db.commit()
    print("Демо-данные успешно загружены.")


if __name__ == "__main__":
    asyncio.run(seed())

from datetime import date

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from database.models import BudgetItem, Payment, Work

# Значения по умолчанию для дома (используются при авто-создании дома жильцом)
DEFAULT_MONTHLY_FEE = 5000
DEFAULT_APARTMENTS_COUNT = 5
DEFAULT_MARGIN_PERCENT = 5

# Стандартный набор услуг, который создаётся каждому новому дому
DEFAULT_SERVICES = [
    {"name": "Уборка территории", "cost_price": 4000, "margin": 400, "period": "ежемесячно"},
    {"name": "Вывоз мусора", "cost_price": 5000, "margin": 500, "period": "ежемесячно"},
    {"name": "Обслуживание лифта", "cost_price": 6000, "margin": 600, "period": "ежемесячно"},
]


def format_money(value: int) -> str:
    return f"{value:,}".replace(",", " ") + " ₽"


def build_address(city: str, street: str, house_number: str) -> str:
    """Единый формат адреса дома, чтобы жильцы одного дома попадали в одну запись."""
    return f"г. {city.strip()}, ул. {street.strip()}, д. {house_number.strip()}"


async def add_default_services(db: AsyncSession, house_id: int) -> None:
    """Наполнить новый дом стандартным набором услуг."""
    for item in DEFAULT_SERVICES:
        db.add(BudgetItem(house_id=house_id, **item))


async def total_income(db: AsyncSession, house_id: int) -> int:
    result = await db.execute(
        select(func.coalesce(func.sum(Payment.amount), 0)).where(Payment.house_id == house_id)
    )
    return int(result.scalar_one())


async def total_expenses(db: AsyncSession, house_id: int) -> int:
    result = await db.execute(
        select(func.coalesce(func.sum(BudgetItem.cost_price + BudgetItem.margin), 0)).where(
            BudgetItem.house_id == house_id
        )
    )
    return int(result.scalar_one())


async def spent_on_works(db: AsyncSession, house_id: int) -> int:
    result = await db.execute(
        select(func.coalesce(func.sum(Work.cost), 0)).where(
            Work.house_id == house_id, Work.status == "completed"
        )
    )
    return int(result.scalar_one())


async def treasury(db: AsyncSession, house_id: int) -> int:
    """Казна дома = поступившие платежи − стоимость выполненных работ."""
    return await total_income(db, house_id) - await spent_on_works(db, house_id)


async def amount_due(
    db: AsyncSession, house_id: int, apartment_number: str | None, monthly_fee: int, today: date | None = None
) -> int:
    if not apartment_number:
        return 0
    today = today or date.today()
    month_start = today.replace(day=1)
    result = await db.execute(
        select(func.coalesce(func.sum(Payment.amount), 0)).where(
            Payment.house_id == house_id,
            Payment.apartment_number == apartment_number,
            Payment.paid_at >= month_start,
        )
    )
    paid = int(result.scalar_one())
    return max(monthly_fee - paid, 0)

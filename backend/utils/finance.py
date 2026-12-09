from datetime import date

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from database.models import BudgetItem, Payment, Work

MONTHLY_FEE = 5000
APARTMENTS_COUNT = 5
TREASURY_START = 25000
MARGIN_PERCENT = 5


def format_money(value: int) -> str:
    return f"{value:,}".replace(",", " ") + " ₽"


async def total_income(db: AsyncSession) -> int:
    result = await db.execute(select(func.coalesce(func.sum(Payment.amount), 0)))
    return int(result.scalar_one())


async def total_expenses(db: AsyncSession) -> int:
    result = await db.execute(
        select(func.coalesce(func.sum(BudgetItem.cost_price + BudgetItem.margin), 0))
    )
    return int(result.scalar_one())


async def spent_on_works(db: AsyncSession) -> int:
    result = await db.execute(
        select(func.coalesce(func.sum(Work.cost), 0)).where(Work.status == "completed")
    )
    return int(result.scalar_one())


async def treasury(db: AsyncSession) -> int:
    return TREASURY_START + await total_income(db) - await spent_on_works(db)


async def amount_due(db: AsyncSession, apartment_number: str, today: date | None = None) -> int:
    today = today or date.today()
    month_start = today.replace(day=1)
    result = await db.execute(
        select(func.coalesce(func.sum(Payment.amount), 0)).where(
            Payment.apartment_number == apartment_number,
            Payment.paid_at >= month_start,
        )
    )
    paid = int(result.scalar_one())
    return max(MONTHLY_FEE - paid, 0)

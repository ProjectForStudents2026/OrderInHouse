from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database.models import Notification, User


async def notify(db: AsyncSession, user_id: int, title: str, body: str = "", type: str = "info") -> None:
    """Создать адресное уведомление пользователю (в рамках текущей транзакции)."""
    db.add(Notification(user_id=user_id, title=title, body=body, type=type))


async def notify_admins(db: AsyncSession, title: str, body: str = "", type: str = "info") -> None:
    """Уведомить всех администраторов УК."""
    result = await db.execute(select(User.id).where(User.role == "admin"))
    for user_id in result.scalars().all():
        db.add(Notification(user_id=user_id, title=title, body=body, type=type))


async def notify_house_residents(
    db: AsyncSession, house_id: int, title: str, body: str = "", type: str = "info"
) -> None:
    """Уведомить всех одобренных жильцов дома."""
    result = await db.execute(
        select(User.id).where(
            User.house_id == house_id,
            User.role == "resident",
            User.status == "approved",
        )
    )
    for user_id in result.scalars().all():
        db.add(Notification(user_id=user_id, title=title, body=body, type=type))

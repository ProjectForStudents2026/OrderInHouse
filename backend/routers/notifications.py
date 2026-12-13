from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from database.connection import get_db
from database.models import Notification, User
from utils.schemas import NotificationResponse, UnreadCount
from utils.security import get_current_user

router = APIRouter(prefix="/notifications", tags=["Уведомления"])


@router.get(
    "",
    response_model=list[NotificationResponse],
    summary="Мои уведомления",
    responses={status.HTTP_401_UNAUTHORIZED: {"description": "Требуется авторизация"}},
)
async def list_notifications(
    limit: int = Query(30, ge=1, le=100, description="Сколько последних уведомлений вернуть"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[Notification]:
    result = await db.execute(
        select(Notification)
        .where(Notification.user_id == current_user.id)
        .order_by(Notification.created_at.desc(), Notification.id.desc())
        .limit(limit)
    )
    return list(result.scalars().all())


@router.get(
    "/unread-count",
    response_model=UnreadCount,
    summary="Количество непрочитанных уведомлений",
    responses={status.HTTP_401_UNAUTHORIZED: {"description": "Требуется авторизация"}},
)
async def unread_count(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> UnreadCount:
    result = await db.execute(
        select(func.count())
        .select_from(Notification)
        .where(Notification.user_id == current_user.id, Notification.is_read.is_(False))
    )
    return UnreadCount(count=int(result.scalar_one()))


@router.post(
    "/read-all",
    summary="Отметить все уведомления прочитанными",
    responses={status.HTTP_401_UNAUTHORIZED: {"description": "Требуется авторизация"}},
)
async def mark_all_read(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    await db.execute(
        update(Notification)
        .where(Notification.user_id == current_user.id, Notification.is_read.is_(False))
        .values(is_read=True)
    )
    await db.commit()
    return {"detail": "Все уведомления прочитаны"}


@router.post(
    "/{notification_id}/read",
    response_model=NotificationResponse,
    summary="Отметить уведомление прочитанным",
    responses={
        status.HTTP_401_UNAUTHORIZED: {"description": "Требуется авторизация"},
        status.HTTP_404_NOT_FOUND: {"description": "Уведомление не найдено"},
    },
)
async def mark_read(
    notification_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Notification:
    result = await db.execute(
        select(Notification).where(
            Notification.id == notification_id, Notification.user_id == current_user.id
        )
    )
    notification = result.scalar_one_or_none()
    if notification is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Уведомление не найдено")
    notification.is_read = True
    await db.commit()
    await db.refresh(notification)
    return notification

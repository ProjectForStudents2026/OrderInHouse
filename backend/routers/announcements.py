from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from database.connection import get_db
from database.models import Announcement, User
from utils.notifications import notify_house_residents
from utils.schemas import AnnouncementCreate, AnnouncementResponse
from utils.security import get_current_admin, resolve_house_id

router = APIRouter(prefix="/announcements", tags=["Объявления"])


async def purge_expired(db: AsyncSession, house_id: int) -> None:
    """Удаляет объявления дома, у которых истёк срок автоматического удаления."""
    await db.execute(
        delete(Announcement).where(
            Announcement.house_id == house_id,
            Announcement.expires_at.is_not(None),
            Announcement.expires_at <= datetime.now(timezone.utc),
        )
    )
    await db.commit()


@router.get(
    "",
    response_model=list[AnnouncementResponse],
    summary="Лента объявлений дома",
    responses={status.HTTP_401_UNAUTHORIZED: {"description": "Требуется авторизация"}},
)
async def list_announcements(
    house_id: int = Depends(resolve_house_id),
    db: AsyncSession = Depends(get_db),
) -> list[Announcement]:
    await purge_expired(db, house_id)
    result = await db.execute(
        select(Announcement)
        .where(Announcement.house_id == house_id)
        .order_by(Announcement.created_at.desc(), Announcement.id.desc())
    )
    return list(result.scalars().all())


@router.post(
    "",
    response_model=AnnouncementResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Добавить объявление",
    responses={
        status.HTTP_401_UNAUTHORIZED: {"description": "Требуется авторизация"},
        status.HTTP_403_FORBIDDEN: {"description": "Недостаточно прав"},
    },
)
async def create_announcement(
    payload: AnnouncementCreate,
    _: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> Announcement:
    expires_at = (
        datetime.now(timezone.utc) + timedelta(minutes=payload.expires_in_minutes)
        if payload.expires_in_minutes
        else None
    )
    announcement = Announcement(
        house_id=payload.house_id,
        title=payload.title,
        body=payload.body,
        expires_at=expires_at,
    )
    db.add(announcement)
    await notify_house_residents(
        db,
        payload.house_id,
        "Новое объявление",
        payload.title,
        "announcement",
    )
    await db.commit()
    await db.refresh(announcement)
    return announcement


@router.delete(
    "/{announcement_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Удалить объявление",
    responses={
        status.HTTP_401_UNAUTHORIZED: {"description": "Требуется авторизация"},
        status.HTTP_403_FORBIDDEN: {"description": "Недостаточно прав"},
        status.HTTP_404_NOT_FOUND: {"description": "Объявление не найдено"},
    },
)
async def delete_announcement(
    announcement_id: int,
    _: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> None:
    result = await db.execute(
        select(Announcement).where(Announcement.id == announcement_id)
    )
    announcement = result.scalar_one_or_none()
    if announcement is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Объявление не найдено",
        )
    await db.delete(announcement)
    await db.commit()

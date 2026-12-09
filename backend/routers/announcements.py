from fastapi import APIRouter, Depends, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database.connection import get_db
from database.models import Announcement, User
from utils.schemas import AnnouncementCreate, AnnouncementResponse
from utils.security import get_current_admin, get_current_user

router = APIRouter(prefix="/announcements", tags=["Объявления"])


@router.get(
    "",
    response_model=list[AnnouncementResponse],
    summary="Лента объявлений дома",
    responses={status.HTTP_401_UNAUTHORIZED: {"description": "Требуется авторизация"}},
)
async def list_announcements(
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[Announcement]:
    result = await db.execute(
        select(Announcement).order_by(Announcement.created_at.desc(), Announcement.id.desc())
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
    announcement = Announcement(title=payload.title, body=payload.body)
    db.add(announcement)
    await db.commit()
    await db.refresh(announcement)
    return announcement

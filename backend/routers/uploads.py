from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database.connection import get_db
from database.models import User, UserPhoto
from utils.files import UPLOAD_DIR
from utils.security import get_current_user

router = APIRouter(prefix="/uploads", tags=["Служебные"])


def _resolve_path(filename: str) -> Path:
    name = Path(filename).name
    path = (UPLOAD_DIR / name).resolve()
    if UPLOAD_DIR not in path.parents:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Файл не найден")
    return path


@router.get("/{filename}", summary="Загруженное изображение (только для авторизованных)")
async def get_upload(
    filename: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    path = _resolve_path(filename)
    if not path.is_file():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Файл не найден")

    avatar_owner = (
        await db.execute(select(User.id).where(User.avatar == path.name))
    ).scalar_one_or_none()
    photo_owner = (
        await db.execute(select(UserPhoto.user_id).where(UserPhoto.filename == path.name))
    ).scalar_one_or_none()

    if avatar_owner is None and photo_owner is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Файл не найден")

    is_avatar = avatar_owner is not None
    is_owner = current_user.id in (avatar_owner, photo_owner)
    is_admin = current_user.role == "admin"

    if not (is_avatar or is_owner or is_admin):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Недостаточно прав")

    return FileResponse(path)

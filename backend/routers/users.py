from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession

from database.connection import get_db
from database.models import User
from utils.files import delete_photo, save_photo
from utils.schemas import PasswordChange, ProfileUpdate, UserResponse
from utils.security import get_current_user, hash_password, verify_password

router = APIRouter(tags=["Пользователи"])


@router.get(
    "/me",
    response_model=UserResponse,
    summary="Профиль текущего пользователя",
    responses={status.HTTP_401_UNAUTHORIZED: {"description": "Требуется авторизация"}},
)
async def get_me(current_user: User = Depends(get_current_user)) -> User:
    return current_user


@router.patch(
    "/me",
    response_model=UserResponse,
    summary="Обновить профиль",
    responses={
        status.HTTP_400_BAD_REQUEST: {"description": "Некорректные данные профиля"},
        status.HTTP_401_UNAUTHORIZED: {"description": "Требуется авторизация"},
    },
)
async def update_me(
    payload: ProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> User:
    if payload.fio is not None:
        fio = payload.fio.strip()
        if not fio:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail="ФИО не может быть пустым"
            )
        current_user.fio = fio
    # Телефон и электронная почта обязательны при изменении профиля
    phone = (payload.phone or "").strip()
    if not phone:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Укажите телефон"
        )
    current_user.phone = phone
    email = (payload.email or "").strip()
    if not email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Укажите электронную почту"
        )
    current_user.email = email
    # Адресные данные квартиры редактируют только жильцы
    if current_user.role == "resident":
        for field in ("entrance", "apartment_number", "floor"):
            value = getattr(payload, field)
            if value is not None:
                setattr(current_user, field, value.strip() or None)
    await db.commit()
    await db.refresh(current_user)
    return current_user


@router.post(
    "/me/password",
    summary="Сменить пароль",
    responses={
        status.HTTP_400_BAD_REQUEST: {"description": "Неверный текущий пароль"},
        status.HTTP_401_UNAUTHORIZED: {"description": "Требуется авторизация"},
    },
)
async def change_password(
    payload: PasswordChange,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    if not verify_password(payload.current_password, current_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Неверный текущий пароль"
        )
    current_user.hashed_password = hash_password(payload.new_password)
    await db.commit()
    return {"detail": "Пароль изменён"}


@router.post(
    "/me/avatar",
    response_model=UserResponse,
    summary="Загрузить фото профиля",
    responses={
        status.HTTP_400_BAD_REQUEST: {"description": "Файл не является изображением"},
        status.HTTP_401_UNAUTHORIZED: {"description": "Требуется авторизация"},
    },
)
async def upload_avatar(
    file: UploadFile = File(..., description="Файл изображения"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> User:
    old = current_user.avatar
    current_user.avatar = await save_photo(file)
    await db.commit()
    await db.refresh(current_user)
    if old:
        delete_photo(old)
    return current_user


@router.delete(
    "/me/avatar",
    response_model=UserResponse,
    summary="Удалить фото профиля",
    responses={status.HTTP_401_UNAUTHORIZED: {"description": "Требуется авторизация"}},
)
async def delete_avatar(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> User:
    old = current_user.avatar
    current_user.avatar = None
    await db.commit()
    await db.refresh(current_user)
    if old:
        delete_photo(old)
    return current_user

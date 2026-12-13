from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, HTTPException, Response, UploadFile, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from database.connection import get_db
from database.models import House, User, UserPhoto
from utils.files import save_photo
from utils.finance import (
    DEFAULT_APARTMENTS_COUNT,
    DEFAULT_MARGIN_PERCENT,
    DEFAULT_MONTHLY_FEE,
    add_default_services,
    build_address,
)
from utils.notifications import notify_admins
from utils.schemas import LoginRequest, RegisterRequest, UserResponse
from utils.security import clear_auth_cookie, create_access_token, hash_password, set_auth_cookie, verify_password

from config import settings

router = APIRouter(prefix="/auth", tags=["Авторизация"])


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Регистрация жильца",
    responses={
        status.HTTP_409_CONFLICT: {"description": "Логин уже занят"},
        status.HTTP_401_UNAUTHORIZED: {"description": "Неверный ключ доступа к системе"},
        status.HTTP_400_BAD_REQUEST: {"description": "Загруженный файл не является изображением"}
    },
)
async def register(
    form: Annotated[RegisterRequest, Form()],
    photos: Annotated[list[UploadFile], File(description="Фото документов, подтверждающих личность")],
    db: AsyncSession = Depends(get_db),
) -> User:
    if form.secret_key != settings.password_system_authenication:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Неверный ключ доступа к системе")

    if not photos:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Приложите фото документа, подтверждающего личность",
        )

    result = await db.execute(select(User).where(User.username == form.username))
    if result.scalar_one_or_none() is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Логин уже занят")

    address = build_address(form.city, form.street, form.house_number)
    house_result = await db.execute(select(House).where(func.lower(House.address) == address.lower()))
    house = house_result.scalar_one_or_none()
    if house is None:
        house = House(
            address=address,
            apartments_count=DEFAULT_APARTMENTS_COUNT,
            monthly_fee=DEFAULT_MONTHLY_FEE,
            margin_percent=DEFAULT_MARGIN_PERCENT,
        )
        db.add(house)
        await db.flush()
        await add_default_services(db, house.id)

    user = User(
        username=form.username,
        hashed_password=hash_password(form.password),
        role="resident",
        fio=form.fio,
        phone=form.phone.strip(),
        email=form.email.strip(),
        house_id=house.id,
        entrance=form.entrance,
        apartment_number=form.apartment_number,
        floor=form.floor,
        agreement_accepted=form.agreement_accepted,
    )
    for photo in photos:
        user.photos.append(UserPhoto(filename=await save_photo(photo)))
    db.add(user)
    await notify_admins(
        db,
        "Новая заявка на регистрацию",
        f"{form.fio} (логин {form.username}, кв. {form.apartment_number}) ожидает подтверждения.",
        "info",
    )
    await db.commit()
    await db.refresh(user)
    return user


@router.post(
    "/login",
    summary="Вход в систему",
    responses={
        status.HTTP_401_UNAUTHORIZED: {"description": "Неверный логин или пароль"},
        status.HTTP_403_FORBIDDEN: {"description": "Заявка ещё не одобрена администратором"},
    },
)
async def login(
    payload: LoginRequest,
    response: Response,
    db: AsyncSession = Depends(get_db),
) -> dict:
    if payload.secret_key != settings.password_system_authenication:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Неверный ключ доступа к системе")
    result = await db.execute(select(User).where(User.username == payload.username))
    user = result.scalar_one_or_none()
    if user is None or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Неверный логин или пароль")
    if user.role != "admin" and user.status != "approved":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Заявка ещё не одобрена администратором")
    set_auth_cookie(response, create_access_token(user.username))
    return {"detail": "Успешный вход"}


@router.post(
    "/logout",
    summary="Выход из системы",
)
async def logout(response: Response) -> dict:
    clear_auth_cookie(response)
    return {"detail": "Успешный выход"}

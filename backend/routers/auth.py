from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database.connection import get_db
from database.models import User
from utils.schemas import LoginRequest, RegisterRequest, TokenResponse, UserResponse
from utils.security import create_access_token, hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["Авторизация"])


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Регистрация пользователя",
    responses={status.HTTP_409_CONFLICT: {"description": "Логин уже занят"}},
)
async def register(payload: RegisterRequest, db: AsyncSession = Depends(get_db)) -> User:
    result = await db.execute(select(User).where(User.username == payload.username))
    if result.scalar_one_or_none() is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Логин уже занят")
    user = User(
        username=payload.username,
        hashed_password=hash_password(payload.password),
        fio=payload.fio,
        city=payload.city,
        street=payload.street,
        house_number=payload.house_number,
        entrance=payload.entrance,
        apartment_number=payload.apartment_number,
        floor=payload.floor,
        agreement_accepted=payload.agreement_accepted,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


@router.post(
    "/login",
    response_model=TokenResponse,
    summary="Вход в систему",
    responses={status.HTTP_401_UNAUTHORIZED: {"description": "Неверный логин или пароль"}},
)
async def login(payload: LoginRequest, db: AsyncSession = Depends(get_db)) -> TokenResponse:
    result = await db.execute(select(User).where(User.username == payload.username))
    user = result.scalar_one_or_none()
    if user is None or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Неверный логин или пароль")
    return TokenResponse(access_token=create_access_token(user.username))

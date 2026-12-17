from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from config import password_change_locked
from database.connection import get_db
from database.models import EmailCode, User
from utils.dadata_clean import check_email, check_phone
from utils.files import delete_photo, save_photo
from utils.mailer import (
    generate_code,
    hash_code,
    normalize_email,
    send_verification_email,
    verify_code_hash,
)
from utils.schemas import (
    EmailBindConfirm,
    EmailBindRequest,
    PasswordChange,
    ProfileUpdate,
    UserResponse,
)
from utils.security import get_current_user, hash_password, verify_password

CODE_TTL_MINUTES = 15
MAX_CODE_ATTEMPTS = 5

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
    phone = (payload.phone or "").strip()
    if not phone:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Укажите телефон"
        )
    phone_result = await check_phone(phone)
    if not phone_result["valid"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Некорректный номер телефона. Проверьте номер и попробуйте ещё раз.",
        )
    current_user.phone = phone_result["value"]
    email = (payload.email or "").strip()
    if not email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Укажите электронную почту"
        )
    email_result = await check_email(email)
    if not email_result["valid"]:
        detail = (
            "Одноразовые адреса электронной почты не допускаются."
            if email_result["qc"] == 3
            else "Некорректный адрес электронной почты. Проверьте адрес и попробуйте ещё раз."
        )
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=detail)
    email = email_result["value"]
    if (current_user.email or "").strip().lower() != email.lower():
        current_user.email_verified = False
    current_user.email = email
    if current_user.role == "admin":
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
        status.HTTP_403_FORBIDDEN: {"description": "Во время презентации смена пароля запрещена"},
    },
)
async def change_password(
    payload: PasswordChange,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    if password_change_locked(current_user.username):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Во время презентации смена пароля запрещена",
        )
    if not verify_password(payload.current_password, current_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Неверный текущий пароль"
        )
    current_user.hashed_password = hash_password(payload.new_password)
    await db.commit()
    return {"detail": "Пароль изменён"}


@router.post(
    "/me/email/request",
    summary="Отправить код для привязки электронной почты",
    responses={
        status.HTTP_400_BAD_REQUEST: {"description": "Некорректный адрес электронной почты"},
        status.HTTP_409_CONFLICT: {"description": "Почта уже привязана к другому аккаунту"},
        status.HTTP_503_SERVICE_UNAVAILABLE: {"description": "Почтовый сервер недоступен"},
    },
)
async def request_email_bind(
    payload: EmailBindRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    email_result = await check_email(payload.email)
    if not email_result["valid"]:
        detail = (
            "Одноразовые адреса электронной почты не допускаются."
            if email_result["qc"] == 3
            else "Укажите корректный адрес электронной почты"
        )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=detail,
        )
    target = email_result["value"]
    existing = await db.execute(
        select(User.id).where(
            User.id != current_user.id,
            func.lower(User.email) == target,
            User.email_verified.is_(True),
        )
    )
    if existing.scalar_one_or_none() is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Эта электронная почта уже привязана к другому аккаунту",
        )

    code = generate_code()
    try:
        await send_verification_email(target, code, CODE_TTL_MINUTES)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Не удалось отправить письмо через почтовый сервер: {exc}",
        ) from exc

    await db.execute(
        update(EmailCode)
        .where(
            EmailCode.user_id == current_user.id,
            EmailCode.purpose == "verify_email",
            EmailCode.used.is_(False),
        )
        .values(used=True)
    )
    db.add(
        EmailCode(
            user_id=current_user.id,
            purpose="verify_email",
            target_email=target,
            code_hash=hash_code(code),
            expires_at=datetime.now(timezone.utc) + timedelta(minutes=CODE_TTL_MINUTES),
        )
    )
    await db.commit()
    return {
        "detail": f"Код подтверждения отправлен на {target}",
        "expires_in_minutes": CODE_TTL_MINUTES,
    }


@router.post(
    "/me/email/confirm",
    response_model=UserResponse,
    summary="Подтвердить привязку электронной почты по коду из письма",
    responses={
        status.HTTP_400_BAD_REQUEST: {"description": "Неверный или просроченный код подтверждения"},
    },
)
async def confirm_email_bind(
    payload: EmailBindConfirm,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> User:
    target = normalize_email(payload.email)
    result = await db.execute(
        select(EmailCode)
        .where(
            EmailCode.user_id == current_user.id,
            EmailCode.purpose == "verify_email",
            EmailCode.target_email == target,
            EmailCode.used.is_(False),
        )
        .order_by(EmailCode.id.desc())
        .limit(1)
    )
    record = result.scalar_one_or_none()
    now = datetime.now(timezone.utc)
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Код подтверждения не найден. Запросите новый код.",
        )
    expires_at = (
        record.expires_at
        if record.expires_at.tzinfo is not None
        else record.expires_at.replace(tzinfo=timezone.utc)
    )
    if expires_at < now:
        record.used = True
        await db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Срок действия кода истёк. Запросите новый код.",
        )
    if not verify_code_hash(payload.code, record.code_hash):
        record.attempts += 1
        if record.attempts >= MAX_CODE_ATTEMPTS:
            record.used = True
        await db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Неверный код подтверждения",
        )

    record.used = True
    current_user.email = target
    current_user.email_verified = True
    await db.commit()
    await db.refresh(current_user)
    return current_user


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

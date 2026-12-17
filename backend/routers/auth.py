from datetime import datetime, timedelta, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, HTTPException, Response, UploadFile, status
from sqlalchemy import func, or_, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from database.connection import get_db
from database.models import EmailCode, House, User, UserPhoto
from utils.dadata_clean import check_email, check_phone
from utils.files import save_photo
from utils.mailer import (
    generate_code,
    hash_code,
    mask_email,
    normalize_email,
    send_password_reset_email,
    verify_code_hash,
)
from utils.notifications import notify_admins
from utils.schemas import (
    ForgotPasswordRequest,
    LoginRequest,
    RegisterRequest,
    ResetPasswordRequest,
    UserResponse,
)
from utils.security import clear_auth_cookie, create_access_token, hash_password, set_auth_cookie, verify_password

from config import password_change_locked, settings

router = APIRouter(prefix="/auth", tags=["Авторизация"])

RESET_TTL_MINUTES = 15
MAX_RESET_ATTEMPTS = 5


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Регистрация жильца",
    responses={
        status.HTTP_403_FORBIDDEN: {"description": "Регистрация закрыта"},
        status.HTTP_409_CONFLICT: {"description": "Логин уже занят"},
        status.HTTP_400_BAD_REQUEST: {"description": "Дом не найден или файл не является изображением"}
    },
)
async def register(
    form: Annotated[RegisterRequest, Form()],
    photos: Annotated[list[UploadFile], File(description="Фото документов, подтверждающих личность")],
    db: AsyncSession = Depends(get_db),
) -> User:
    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Регистрация закрыта. Доступ возможен по демо-аккаунтам.")

    if not photos:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Приложите фото документа, подтверждающего личность",
        )

    result = await db.execute(select(User).where(User.username == form.username))
    if result.scalar_one_or_none() is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Логин уже занят")

    house = await db.get(House, form.house_id)
    if house is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Дом не найден. Выберите дом из списка.")

    phone_result = await check_phone(form.phone)
    if not phone_result["valid"]:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Некорректный номер телефона. Проверьте номер и попробуйте ещё раз.")
    email_result = await check_email(form.email)
    if not email_result["valid"]:
        detail = (
            "Одноразовые адреса электронной почты не допускаются."
            if email_result["qc"] == 3
            else "Некорректный адрес электронной почты. Проверьте адрес и попробуйте ещё раз."
        )
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=detail)

    user = User(
        username=form.username,
        hashed_password=hash_password(form.password),
        role="resident",
        fio=form.fio,
        phone=phone_result["value"],
        email=email_result["value"],
        house_id=house.id,
        entrance=form.entrance,
        apartment_number=form.apartment_number,
        floor=form.floor,
        agreement_accepted=form.agreement_accepted,
        status="approved" if settings.auto_approve_registrations else "pending",
    )
    for photo in photos:
        user.photos.append(UserPhoto(filename=await save_photo(photo)))
    db.add(user)
    await notify_admins(
        db,
        "Новая регистрация",
        f"{form.fio} (логин {form.username}, кв. {form.apartment_number}) "
        + ("зарегистрировался — доступ открыт автоматически." if settings.auto_approve_registrations else "ожидает подтверждения."),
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
        status.HTTP_403_FORBIDDEN: {"description": "Заявка ещё не одобрена администратором или аккаунт заблокирован"},
    },
)
async def login(
    payload: LoginRequest,
    response: Response,
    db: AsyncSession = Depends(get_db),
) -> dict:
    result = await db.execute(select(User).where(User.username == payload.username))
    user = result.scalar_one_or_none()
    if user is None or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Неверный логин или пароль")
    if user.role != "admin" and user.status != "approved":
        if settings.auto_approve_registrations and user.status == "pending":
            user.status = "approved"
            await db.commit()
        elif user.status in ("rejected", "blocked"):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Заявка отклонена или аккаунт заблокирован. Обратитесь в управляющую компанию.")
        else:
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


async def _find_user_by_identifier(db: AsyncSession, identifier: str) -> User | None:
    ident = identifier.strip()
    if not ident:
        return None
    result = await db.execute(
        select(User).where(
            or_(
                User.username == ident,
                func.lower(User.email) == normalize_email(ident),
            )
        )
    )
    return result.scalars().first()


@router.post(
    "/forgot-password",
    summary="Запросить код восстановления пароля на привязанную почту",
    responses={
        status.HTTP_400_BAD_REQUEST: {"description": "К аккаунту не привязана подтверждённая почта"},
        status.HTTP_404_NOT_FOUND: {"description": "Пользователь не найден"},
        status.HTTP_503_SERVICE_UNAVAILABLE: {"description": "Почтовый сервер недоступен"},
    },
)
async def forgot_password(
    payload: ForgotPasswordRequest,
    db: AsyncSession = Depends(get_db),
) -> dict:
    user = await _find_user_by_identifier(db, payload.identifier)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Пользователь с таким логином или почтой не найден",
        )
    if not user.email or not user.email_verified:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="К аккаунту не привязана подтверждённая почта. Привяжите её в личном кабинете или обратитесь в УК.",
        )

    target = normalize_email(user.email)
    code = generate_code()
    try:
        await send_password_reset_email(target, code, RESET_TTL_MINUTES)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Не удалось отправить письмо через почтовый сервер: {exc}",
        ) from exc

    await db.execute(
        update(EmailCode)
        .where(
            EmailCode.user_id == user.id,
            EmailCode.purpose == "reset_password",
            EmailCode.used.is_(False),
        )
        .values(used=True)
    )
    db.add(
        EmailCode(
            user_id=user.id,
            purpose="reset_password",
            target_email=target,
            code_hash=hash_code(code),
            expires_at=datetime.now(timezone.utc) + timedelta(minutes=RESET_TTL_MINUTES),
        )
    )
    await db.commit()
    return {
        "detail": "Код для восстановления пароля отправлен на привязанную почту",
        "masked_email": mask_email(target),
        "expires_in_minutes": RESET_TTL_MINUTES,
    }


@router.post(
    "/reset-password",
    summary="Сбросить пароль по коду из письма",
    responses={
        status.HTTP_400_BAD_REQUEST: {"description": "Неверный или просроченный код восстановления"},
        status.HTTP_403_FORBIDDEN: {"description": "Во время презентации смена пароля запрещена"},
    },
)
async def reset_password(
    payload: ResetPasswordRequest,
    db: AsyncSession = Depends(get_db),
) -> dict:
    user = await _find_user_by_identifier(db, payload.identifier)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Неверный код восстановления или логин",
        )
    if password_change_locked(user.username):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Во время презентации смена пароля запрещена",
        )

    result = await db.execute(
        select(EmailCode)
        .where(
            EmailCode.user_id == user.id,
            EmailCode.purpose == "reset_password",
            EmailCode.used.is_(False),
        )
        .order_by(EmailCode.id.desc())
        .limit(1)
    )
    record = result.scalar_one_or_none()
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Код восстановления не найден. Запросите новый код.",
        )

    now = datetime.now(timezone.utc)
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
        if record.attempts >= MAX_RESET_ATTEMPTS:
            record.used = True
        await db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Неверный код восстановления",
        )

    record.used = True
    user.hashed_password = hash_password(payload.new_password)
    await db.commit()
    return {"detail": "Пароль успешно обновлён. Теперь вы можете войти с новым паролем."}

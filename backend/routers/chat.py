from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from database.connection import get_db
from database.models import ChatMessage, ChatThread, User
from utils.notifications import notify_admins
from utils.schemas import (
    ChatContact,
    ChatMessageCreate,
    ChatMessageResponse,
    ResidentChatResponse,
)
from utils.security import get_current_user

router = APIRouter(prefix="/chat", tags=["Чат"])


async def _get_thread(db: AsyncSession, user_id: int) -> ChatThread | None:
    result = await db.execute(select(ChatThread).where(ChatThread.user_id == user_id))
    return result.scalar_one_or_none()


async def _uc_contact(db: AsyncSession) -> ChatContact:
    result = await db.execute(select(User).where(User.role == "admin").order_by(User.id))
    admin = result.scalars().first()
    if admin is None:
        return ChatContact()
    return ChatContact(fio=admin.fio, phone=admin.phone, email=admin.email)


async def _thread_messages(
    db: AsyncSession, thread_id: int, resident_fio: str, uc_fio: str
) -> list[ChatMessageResponse]:
    result = await db.execute(
        select(ChatMessage).where(ChatMessage.thread_id == thread_id).order_by(ChatMessage.id)
    )
    return [
        ChatMessageResponse(
            id=message.id,
            sender=message.sender,
            sender_name=resident_fio if message.sender == "resident" else uc_fio,
            text=message.text,
            created_at=message.created_at,
        )
        for message in result.scalars().all()
    ]


async def _build_response(
    db: AsyncSession, thread: ChatThread | None, resident_fio: str
) -> ResidentChatResponse:
    contact = await _uc_contact(db)
    if thread is None:
        return ResidentChatResponse(status="none", messages=[], contact=contact)
    return ResidentChatResponse(
        status=thread.status,
        messages=await _thread_messages(db, thread.id, resident_fio, contact.fio or "УК"),
        contact=contact,
    )


@router.get(
    "",
    response_model=ResidentChatResponse,
    summary="Мой чат с управляющей компанией",
    responses={status.HTTP_401_UNAUTHORIZED: {"description": "Требуется авторизация"}},
)
async def get_my_chat(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ResidentChatResponse:
    thread = await _get_thread(db, current_user.id)
    if thread is not None:
        await db.execute(
            update(ChatMessage)
            .where(
                ChatMessage.thread_id == thread.id,
                ChatMessage.sender == "admin",
                ChatMessage.is_read.is_(False),
            )
            .values(is_read=True)
        )
        await db.commit()
    return await _build_response(db, thread, current_user.fio)


@router.post(
    "/messages",
    response_model=ResidentChatResponse,
    summary="Отправить сообщение в управляющую компанию",
    responses={
        status.HTTP_400_BAD_REQUEST: {"description": "Чат закрыт или пустое сообщение"},
        status.HTTP_401_UNAUTHORIZED: {"description": "Требуется авторизация"},
    },
)
async def send_my_message(
    payload: ChatMessageCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ResidentChatResponse:
    text = payload.text.strip()
    if not text:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Введите текст сообщения")
    thread = await _get_thread(db, current_user.id)
    if thread is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Переписку начинает управляющая компания. Дождитесь сообщения от УК.",
        )
    if thread.status == "closed":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Чат закрыт управляющей компанией.",
        )
    db.add(ChatMessage(thread_id=thread.id, sender="resident", text=text))
    await notify_admins(db, "Новое сообщение от жильца", f"{current_user.fio}: {text[:140]}", "chat")
    await db.commit()
    return await _build_response(db, thread, current_user.fio)

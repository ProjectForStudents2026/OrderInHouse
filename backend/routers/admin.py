from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from database.connection import get_db
from database.models import ChatMessage, ChatThread, House, Payment, Request, User, Work
from routers.requests import build_request
from utils.csv import csv_response
from utils.files import photo_url
from utils.finance import format_money, treasury
from utils.notifications import notify, notify_house_residents
from utils.report import build_table_pdf
from utils.schemas import (
    AdminChatCreate,
    AdminChatResponse,
    ChatMessageResponse,
    ChatThreadItem,
    PhotoResponse,
    CountResponse,
    PaymentCreate,
    PaymentResponse,
    RequestResponse,
    RequestUpdate,
    ResidentResponse,
    ResidentStatusUpdate,
    WorkCreate,
    WorkResponse,
    WorkStatusUpdate,
)
from utils.security import get_current_admin

router = APIRouter(prefix="/admin", tags=["Администрирование"])


def build_resident(user: User) -> ResidentResponse:
    return ResidentResponse(
        id=user.id,
        username=user.username,
        fio=user.fio,
        house_id=user.house_id,
        house_address=user.house_address,
        entrance=user.entrance,
        apartment_number=user.apartment_number,
        floor=user.floor,
        status=user.status,
        agreement_accepted=user.agreement_accepted,
        created_at=user.created_at,
        photos=[PhotoResponse(id=photo.id, url=photo_url(photo.filename)) for photo in user.photos],
    )


@router.get(
    "/residents",
    response_model=list[ResidentResponse],
    summary="Список заявок и жильцов дома",
    responses={status.HTTP_403_FORBIDDEN: {"description": "Недостаточно прав"}},
)
async def list_residents(
    house_id: int = Query(..., description="Идентификатор дома"),
    status_filter: str | None = Query(None, alias="status", description="Фильтр по статусу: pending, approved, rejected или blocked"),
    _: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> list[ResidentResponse]:
    query = (
        select(User)
        .where(User.role == "resident", User.house_id == house_id)
        .order_by(User.created_at.desc(), User.id.desc())
    )
    if status_filter:
        query = query.where(User.status == status_filter)
    result = await db.execute(query)
    return [build_resident(user) for user in result.scalars().all()]


@router.get(
    "/residents/{resident_id}",
    response_model=ResidentResponse,
    summary="Заявка жильца",
    responses={
        status.HTTP_403_FORBIDDEN: {"description": "Недостаточно прав"},
        status.HTTP_404_NOT_FOUND: {"description": "Жилец не найден"},
    },
)
async def get_resident(
    resident_id: int,
    _: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> ResidentResponse:
    result = await db.execute(select(User).where(User.id == resident_id, User.role == "resident"))
    user = result.scalar_one_or_none()
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Жилец не найден")
    return build_resident(user)


@router.patch(
    "/residents/{resident_id}",
    response_model=ResidentResponse,
    summary="Одобрить, отклонить или заблокировать жильца",
    responses={
        status.HTTP_403_FORBIDDEN: {"description": "Недостаточно прав"},
        status.HTTP_404_NOT_FOUND: {"description": "Жилец не найден"},
    },
)
async def update_resident_status(
    resident_id: int,
    payload: ResidentStatusUpdate,
    _: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> ResidentResponse:
    result = await db.execute(select(User).where(User.id == resident_id, User.role == "resident"))
    user = result.scalar_one_or_none()
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Жилец не найден")
    user.status = payload.status
    if payload.status == "approved":
        await notify(
            db,
            user.id,
            "Регистрация одобрена",
            "Управляющая компания подтвердила вашу регистрацию. Добро пожаловать!",
            "info",
        )
    await db.commit()
    await db.refresh(user)
    return build_resident(user)


@router.delete(
    "/residents/{resident_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Удалить жильца",
    responses={
        status.HTTP_403_FORBIDDEN: {"description": "Недостаточно прав"},
        status.HTTP_404_NOT_FOUND: {"description": "Жилец не найден"},
    },
)
async def delete_resident(
    resident_id: int,
    _: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> None:
    result = await db.execute(select(User).where(User.id == resident_id, User.role == "resident"))
    user = result.scalar_one_or_none()
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Жилец не найден")
    await db.delete(user)
    await db.commit()


@router.get(
    "/payments",
    response_model=list[PaymentResponse],
    summary="История платежей дома",
    responses={status.HTTP_403_FORBIDDEN: {"description": "Недостаточно прав"}},
)
async def list_payments(
    house_id: int = Query(..., description="Идентификатор дома"),
    _: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> list[Payment]:
    result = await db.execute(
        select(Payment)
        .where(Payment.house_id == house_id)
        .order_by(Payment.paid_at.desc(), Payment.id.desc())
    )
    return list(result.scalars().all())


PAYMENT_HEADERS = ["ID", "Дата", "Квартира", "Сумма"]


async def _house_title(db: AsyncSession, house_id: int) -> str:
    house = await db.get(House, house_id)
    return house.address if house else f"Дом #{house_id}"


async def _payment_rows(db: AsyncSession, house_id: int) -> list[list]:
    result = await db.execute(
        select(Payment)
        .where(Payment.house_id == house_id)
        .order_by(Payment.paid_at, Payment.id)
    )
    return [
        [
            payment.id,
            payment.paid_at.strftime("%d.%m.%Y") if payment.paid_at else "",
            payment.apartment_number,
            payment.amount,
        ]
        for payment in result.scalars().all()
    ]


@router.get(
    "/payments/export",
    summary="Выгрузка платежей дома в CSV",
    response_class=Response,
    responses={status.HTTP_403_FORBIDDEN: {"description": "Недостаточно прав"}},
)
async def export_payments(
    house_id: int = Query(..., description="Идентификатор дома"),
    _: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> Response:
    rows = [PAYMENT_HEADERS] + await _payment_rows(db, house_id)
    return csv_response(rows, "payments.csv")


@router.get(
    "/payments/export.pdf",
    summary="Выгрузка платежей дома в PDF",
    response_class=Response,
    responses={status.HTTP_403_FORBIDDEN: {"description": "Недостаточно прав"}},
)
async def export_payments_pdf(
    house_id: int = Query(..., description="Идентификатор дома"),
    _: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> Response:
    pdf_bytes = build_table_pdf(
        "Платежи дома",
        f"{await _house_title(db, house_id)} · сформировано {date.today():%d.%m.%Y}",
        PAYMENT_HEADERS,
        await _payment_rows(db, house_id),
    )
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="payments.pdf"'},
    )


@router.post(
    "/payments",
    response_model=PaymentResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Внести платёж по квартире",
    responses={
        status.HTTP_403_FORBIDDEN: {"description": "Недостаточно прав"},
        status.HTTP_404_NOT_FOUND: {"description": "Квартира не найдена"},
    },
)
async def create_payment(
    payload: PaymentCreate,
    admin: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> Payment:
    result = await db.execute(
        select(User).where(
            User.role == "resident",
            User.house_id == payload.house_id,
            User.apartment_number == payload.apartment_number,
        )
    )
    residents = list(result.scalars().all())
    if not residents:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Квартира не найдена")
    payment = Payment(
        house_id=payload.house_id,
        apartment_number=payload.apartment_number,
        amount=payload.amount,
        paid_at=payload.paid_at or date.today(),
        created_by=admin.id,
    )
    db.add(payment)
    for resident in residents:
        await notify(
            db,
            resident.id,
            "Платёж зачислен",
            f"Внесён платёж {payload.amount} ₽ по кв. {payload.apartment_number}.",
            "payment",
        )
    await db.commit()
    await db.refresh(payment)
    return payment


REQUEST_FLOW = {"sent": "in_progress", "in_progress": "done", "done": None}


@router.get(
    "/requests",
    response_model=list[RequestResponse],
    summary="Все заявки жильцов",
    responses={status.HTTP_403_FORBIDDEN: {"description": "Недостаточно прав"}},
)
async def list_requests(
    house_id: int = Query(..., description="Идентификатор дома"),
    status_filter: str | None = Query(None, alias="status", description="Фильтр по статусу: sent, in_progress или done"),
    _: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> list[RequestResponse]:
    query = (
        select(Request)
        .join(User, Request.user_id == User.id)
        .where(User.house_id == house_id)
        .order_by(Request.created_at.desc(), Request.id.desc())
    )
    if status_filter:
        query = query.where(Request.status == status_filter)
    result = await db.execute(query)
    return [build_request(request) for request in result.scalars().all()]


REQUEST_STATUS_LABELS = {"sent": "Отправлено", "in_progress": "В работе", "done": "Завершено"}
REQUEST_TYPE_LABELS = {"emergency": "Аварийная", "planned": "Плановая"}
REQUEST_HEADERS = [
    "ID", "Дата", "ФИО", "Квартира", "Категория", "Тип", "Статус", "Исполнитель", "Описание",
]


async def _request_rows(
    db: AsyncSession, house_id: int, status_filter: str | None
) -> list[list]:
    query = (
        select(Request)
        .join(User, Request.user_id == User.id)
        .where(User.house_id == house_id)
        .order_by(Request.created_at.desc(), Request.id.desc())
    )
    if status_filter:
        query = query.where(Request.status == status_filter)
    result = await db.execute(query)
    rows = []
    for request in result.scalars().all():
        resident = request.resident
        rows.append(
            [
                request.id,
                request.created_at.strftime("%d.%m.%Y") if request.created_at else "",
                resident.fio if resident else "",
                resident.apartment_number if resident else "",
                request.category,
                REQUEST_TYPE_LABELS.get(request.request_type, request.request_type),
                REQUEST_STATUS_LABELS.get(request.status, request.status),
                request.executor or "",
                request.description or "",
            ]
        )
    return rows


@router.get(
    "/requests/export",
    summary="Выгрузка заявок дома в CSV",
    response_class=Response,
    responses={status.HTTP_403_FORBIDDEN: {"description": "Недостаточно прав"}},
)
async def export_requests(
    house_id: int = Query(..., description="Идентификатор дома"),
    status_filter: str | None = Query(None, alias="status", description="Фильтр по статусу: sent, in_progress или done"),
    _: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> Response:
    rows = [REQUEST_HEADERS] + await _request_rows(db, house_id, status_filter)
    return csv_response(rows, "requests.csv")


@router.get(
    "/requests/export.pdf",
    summary="Выгрузка заявок дома в PDF",
    response_class=Response,
    responses={status.HTTP_403_FORBIDDEN: {"description": "Недостаточно прав"}},
)
async def export_requests_pdf(
    house_id: int = Query(..., description="Идентификатор дома"),
    status_filter: str | None = Query(None, alias="status", description="Фильтр по статусу: sent, in_progress или done"),
    _: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> Response:
    pdf_bytes = build_table_pdf(
        "Заявки жильцов",
        f"{await _house_title(db, house_id)} · сформировано {date.today():%d.%m.%Y}",
        REQUEST_HEADERS,
        await _request_rows(db, house_id, status_filter),
    )
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="requests.pdf"'},
    )


@router.get(
    "/requests/active-count",
    response_model=CountResponse,
    summary="Количество незавершённых заявок дома",
    responses={status.HTTP_403_FORBIDDEN: {"description": "Недостаточно прав"}},
)
async def active_requests_count(
    house_id: int = Query(..., description="Идентификатор дома"),
    _: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> CountResponse:
    result = await db.execute(
        select(func.count())
        .select_from(Request)
        .join(User, Request.user_id == User.id)
        .where(User.house_id == house_id, Request.status != "done")
    )
    return CountResponse(count=int(result.scalar_one()))


@router.patch(
    "/requests/{request_id}",
    response_model=RequestResponse,
    summary="Обновить статус заявки и исполнителя",
    responses={
        status.HTTP_400_BAD_REQUEST: {"description": "Недопустимый переход статуса"},
        status.HTTP_403_FORBIDDEN: {"description": "Недостаточно прав"},
        status.HTTP_404_NOT_FOUND: {"description": "Заявка не найдена"},
    },
)
async def update_request(
    request_id: int,
    payload: RequestUpdate,
    _: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> RequestResponse:
    result = await db.execute(select(Request).where(Request.id == request_id))
    request = result.scalar_one_or_none()
    if request is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Заявка не найдена")
    status_changed = payload.status is not None and payload.status != request.status
    if status_changed:
        if REQUEST_FLOW.get(request.status) != payload.status:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Недопустимый переход статуса: {request.status} → {payload.status}",
            )
        request.status = payload.status
    executor_changed = payload.executor is not None and payload.executor != request.executor
    if executor_changed:
        if request.status == "done":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Заявка завершена — изменить исполнителя нельзя",
            )
        request.executor = payload.executor
    resident = request.resident
    if resident is not None:
        if status_changed:
            label = {"in_progress": "взята в работу", "done": "завершена"}.get(
                payload.status, "обновлена"
            )
            await notify(
                db,
                resident.id,
                "Статус заявки изменён",
                f"Ваша заявка «{request.category}» {label}.",
                "request",
            )
        if executor_changed:
            await notify(
                db,
                resident.id,
                "Назначен исполнитель",
                f"По заявке «{request.category}» назначен исполнитель: {payload.executor}.",
                "request",
            )
    await db.commit()
    await db.refresh(request)
    return build_request(request)


@router.get(
    "/works",
    response_model=list[WorkResponse],
    summary="Список работ",
    responses={status.HTTP_403_FORBIDDEN: {"description": "Недостаточно прав"}},
)
async def list_admin_works(
    house_id: int = Query(..., description="Идентификатор дома"),
    _: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> list[Work]:
    result = await db.execute(
        select(Work)
        .where(Work.house_id == house_id)
        .order_by(Work.planned_date.desc(), Work.id.desc())
    )
    return list(result.scalars().all())


@router.post(
    "/works",
    response_model=WorkResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Назначить плановую работу",
    responses={status.HTTP_403_FORBIDDEN: {"description": "Недостаточно прав"}},
)
async def create_work(
    payload: WorkCreate,
    _: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> Work:
    work = Work(
        house_id=payload.house_id,
        title=payload.title,
        planned_date=payload.planned_date,
        cost=payload.cost,
        description=payload.description,
    )
    db.add(work)
    await notify_house_residents(
        db,
        payload.house_id,
        "Запланирована работа",
        f"{payload.title} — {payload.planned_date:%d.%m.%Y}.",
        "work",
    )
    await db.commit()
    await db.refresh(work)
    return work


@router.patch(
    "/works/{work_id}",
    response_model=WorkResponse,
    summary="Обновить статус работы",
    responses={
        status.HTTP_409_CONFLICT: {"description": "Недостаточно средств в казне дома"},
        status.HTTP_403_FORBIDDEN: {"description": "Недостаточно прав"},
        status.HTTP_404_NOT_FOUND: {"description": "Работа не найдена"},
    },
)
async def update_work(
    work_id: int,
    payload: WorkStatusUpdate,
    _: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> Work:
    result = await db.execute(select(Work).where(Work.id == work_id).with_for_update())
    work = result.scalar_one_or_none()
    if work is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Работа не найдена")
    previous = work.status
    if payload.status == "completed" and previous != "completed":
        # Different works spend the same balance. Serialize debits per house.
        await db.execute(select(House.id).where(House.id == work.house_id).with_for_update())
        available = await treasury(db, work.house_id)
        if work.cost > available:
            if available < 0:
                detail = (
                    f"Казна дома в дефиците ({format_money(available)}): "
                    f"списание работы ({format_money(work.cost)}) заблокировано до пополнения казны."
                )
            else:
                detail = (
                    f"Недостаточно средств в казне: доступно {format_money(available)}, "
                    f"стоимость работы {format_money(work.cost)}."
                )
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=detail)
        await notify_house_residents(
            db,
            work.house_id,
            "Работа выполнена",
            work.title,
            "work",
        )
    work.status = payload.status
    await db.commit()
    await db.refresh(work)
    return work


async def _uc_fio(db: AsyncSession) -> str:
    result = await db.execute(select(User).where(User.role == "admin").order_by(User.id))
    admin = result.scalars().first()
    return admin.fio if admin else "УК"


def _chat_payload(thread: ChatThread, uc_fio: str) -> AdminChatResponse:
    resident = thread.resident
    resident_fio = resident.fio if resident else "—"
    return AdminChatResponse(
        thread_id=thread.id,
        user_id=thread.user_id,
        fio=resident_fio,
        apartment_number=resident.apartment_number if resident else None,
        status=thread.status,
        messages=[
            ChatMessageResponse(
                id=message.id,
                sender=message.sender,
                sender_name=resident_fio if message.sender == "resident" else uc_fio,
                text=message.text,
                created_at=message.created_at,
            )
            for message in thread.messages
        ],
    )


@router.get(
    "/chats",
    response_model=list[ChatThreadItem],
    summary="Чаты с жильцами дома",
    responses={status.HTTP_403_FORBIDDEN: {"description": "Недостаточно прав"}},
)
async def list_chats(
    house_id: int = Query(..., description="Идентификатор дома"),
    _: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> list[ChatThreadItem]:
    result = await db.execute(select(ChatThread).where(ChatThread.house_id == house_id))
    threads = list(result.scalars().all())
    threads.sort(key=lambda thread: thread.messages[-1].id if thread.messages else 0, reverse=True)
    items = []
    for thread in threads:
        messages = thread.messages
        last = messages[-1] if messages else None
        resident = thread.resident
        items.append(
            ChatThreadItem(
                thread_id=thread.id,
                user_id=thread.user_id,
                fio=resident.fio if resident else "—",
                apartment_number=resident.apartment_number if resident else None,
                status=thread.status,
                unread=sum(1 for message in messages if message.sender == "resident" and not message.is_read),
                last_message=last.text[:120] if last else None,
                last_at=last.created_at if last else None,
            )
        )
    return items


@router.get(
    "/chats/{thread_id}",
    response_model=AdminChatResponse,
    summary="Переписка с жильцом",
    responses={
        status.HTTP_403_FORBIDDEN: {"description": "Недостаточно прав"},
        status.HTTP_404_NOT_FOUND: {"description": "Чат не найден"},
    },
)
async def get_chat(
    thread_id: int,
    _: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> AdminChatResponse:
    result = await db.execute(select(ChatThread).where(ChatThread.id == thread_id))
    thread = result.scalar_one_or_none()
    if thread is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Чат не найден")
    await db.execute(
        update(ChatMessage)
        .where(
            ChatMessage.thread_id == thread_id,
            ChatMessage.sender == "resident",
            ChatMessage.is_read.is_(False),
        )
        .values(is_read=True)
    )
    await db.commit()
    return _chat_payload(thread, await _uc_fio(db))


@router.post(
    "/chats/messages",
    response_model=AdminChatResponse,
    summary="Написать жильцу",
    responses={
        status.HTTP_400_BAD_REQUEST: {"description": "Жилец не привязан к дому"},
        status.HTTP_403_FORBIDDEN: {"description": "Недостаточно прав"},
        status.HTTP_404_NOT_FOUND: {"description": "Жилец не найден"},
    },
)
async def send_chat_message(
    payload: AdminChatCreate,
    _: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> AdminChatResponse:
    result = await db.execute(
        select(User).where(User.id == payload.user_id, User.role == "resident")
    )
    resident = result.scalar_one_or_none()
    if resident is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Жилец не найден")
    if resident.house_id is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Жилец не привязан к дому"
        )
    result = await db.execute(select(ChatThread).where(ChatThread.user_id == resident.id))
    thread = result.scalar_one_or_none()
    if thread is None:
        thread = ChatThread(house_id=resident.house_id, user_id=resident.id, status="open")
        db.add(thread)
        await db.flush()
    elif thread.status == "closed":
        thread.status = "open"
    text = payload.text.strip()
    db.add(ChatMessage(thread_id=thread.id, sender="admin", text=text))
    await notify(db, resident.id, "Сообщение от УК", text[:140], "chat")
    await db.commit()
    result = await db.execute(select(ChatThread).where(ChatThread.id == thread.id))
    return _chat_payload(result.scalar_one(), await _uc_fio(db))


@router.post(
    "/chats/{thread_id}/close",
    response_model=AdminChatResponse,
    summary="Закрыть чат с жильцом",
    responses={
        status.HTTP_403_FORBIDDEN: {"description": "Недостаточно прав"},
        status.HTTP_404_NOT_FOUND: {"description": "Чат не найден"},
    },
)
async def close_chat(
    thread_id: int,
    _: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> AdminChatResponse:
    result = await db.execute(select(ChatThread).where(ChatThread.id == thread_id))
    thread = result.scalar_one_or_none()
    if thread is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Чат не найден")
    thread.status = "closed"
    await db.commit()
    return _chat_payload(thread, await _uc_fio(db))


@router.post(
    "/chats/{thread_id}/reopen",
    response_model=AdminChatResponse,
    summary="Открыть чат с жильцом заново",
    responses={
        status.HTTP_403_FORBIDDEN: {"description": "Недостаточно прав"},
        status.HTTP_404_NOT_FOUND: {"description": "Чат не найден"},
    },
)
async def reopen_chat(
    thread_id: int,
    _: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> AdminChatResponse:
    result = await db.execute(select(ChatThread).where(ChatThread.id == thread_id))
    thread = result.scalar_one_or_none()
    if thread is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Чат не найден")
    thread.status = "open"
    await db.commit()
    return _chat_payload(thread, await _uc_fio(db))


@router.delete(
    "/chats/{thread_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Удалить историю чата",
    responses={
        status.HTTP_403_FORBIDDEN: {"description": "Недостаточно прав"},
        status.HTTP_404_NOT_FOUND: {"description": "Чат не найден"},
    },
)
async def delete_chat(
    thread_id: int,
    _: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> None:
    result = await db.execute(select(ChatThread).where(ChatThread.id == thread_id))
    thread = result.scalar_one_or_none()
    if thread is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Чат не найден")
    await db.delete(thread)
    await db.commit()

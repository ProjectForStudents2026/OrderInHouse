from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from database.connection import get_db
from database.models import Payment, Request, User, Work
from routers.requests import build_request
from utils.files import photo_url
from utils.notifications import notify, notify_house_residents
from utils.schemas import (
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
    result = await db.execute(select(Work).where(Work.id == work_id))
    work = result.scalar_one_or_none()
    if work is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Работа не найдена")
    previous = work.status
    work.status = payload.status
    if payload.status == "completed" and previous != "completed":
        await notify_house_residents(
            db,
            work.house_id,
            "Работа выполнена",
            work.title,
            "work",
        )
    await db.commit()
    await db.refresh(work)
    return work

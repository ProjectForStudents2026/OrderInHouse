from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from database.connection import get_db
from database.models import Request, User
from utils.notifications import notify_admins
from utils.schemas import CountResponse, RequestCreate, RequestResponse
from utils.security import get_current_user

router = APIRouter(prefix="/requests", tags=["Заявки"])


def build_request(request: Request) -> RequestResponse:
    return RequestResponse(
        id=request.id,
        fio=request.resident.fio,
        apartment_number=request.resident.apartment_number,
        category=request.category,
        request_type=request.request_type,
        description=request.description,
        status=request.status,
        executor=request.executor,
        created_at=request.created_at,
        updated_at=request.updated_at,
    )


@router.post(
    "",
    response_model=RequestResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Подать заявку на устранение проблемы",
    responses={status.HTTP_401_UNAUTHORIZED: {"description": "Требуется авторизация"}},
)
async def create_request(
    payload: RequestCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> RequestResponse:
    request = Request(
        user_id=current_user.id,
        category=payload.category,
        request_type=payload.request_type,
        description=payload.description,
    )
    request.resident = current_user
    db.add(request)
    kind = "аварийная" if payload.request_type == "emergency" else "плановая"
    await notify_admins(
        db,
        f"Новая {kind} заявка",
        f"{current_user.fio}, кв. {current_user.apartment_number}: {payload.category}.",
        "request",
    )
    await db.commit()
    await db.refresh(request)
    return build_request(request)


@router.get(
    "/my",
    response_model=list[RequestResponse],
    summary="Мои заявки и их статусы",
    responses={status.HTTP_401_UNAUTHORIZED: {"description": "Требуется авторизация"}},
)
async def my_requests(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[RequestResponse]:
    result = await db.execute(
        select(Request)
        .where(Request.user_id == current_user.id)
        .order_by(Request.created_at.desc(), Request.id.desc())
    )
    return [build_request(request) for request in result.scalars().all()]


@router.get(
    "/active-count",
    response_model=CountResponse,
    summary="Количество незавершённых заявок жильца",
    responses={status.HTTP_401_UNAUTHORIZED: {"description": "Требуется авторизация"}},
)
async def active_requests_count(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> CountResponse:
    result = await db.execute(
        select(func.count())
        .select_from(Request)
        .where(Request.user_id == current_user.id, Request.status != "done")
    )
    return CountResponse(count=int(result.scalar_one()))


@router.delete(
    "/{request_id}",
    status_code=status.HTTP_403_FORBIDDEN,
    summary="Отзыв отправленной заявки жильцом запрещён",
    responses={
        status.HTTP_401_UNAUTHORIZED: {"description": "Требуется авторизация"},
        status.HTTP_403_FORBIDDEN: {"description": "Отзыв заявки недоступен"},
    },
)
async def withdraw_request(
    request_id: int,
    current_user: User = Depends(get_current_user),
) -> None:
    # Жилец не может отозвать уже отправленную заявку — только УК закрывает её.
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Отозвать отправленную заявку нельзя. Обратитесь в управляющую компанию.",
    )

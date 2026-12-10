from fastapi import APIRouter, Depends, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database.connection import get_db
from database.models import Request, User
from utils.notifications import notify_admins
from utils.schemas import RequestCreate, RequestResponse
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

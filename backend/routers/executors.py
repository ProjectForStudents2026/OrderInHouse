from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database.connection import get_db
from database.models import Executor, User
from utils.schemas import ExecutorCreate, ExecutorResponse, ExecutorUpdate
from utils.security import get_current_admin

router = APIRouter(prefix="/admin/executors", tags=["Исполнители"])


@router.get(
    "",
    response_model=list[ExecutorResponse],
    summary="Справочник исполнителей дома",
    responses={status.HTTP_403_FORBIDDEN: {"description": "Недостаточно прав"}},
)
async def list_executors(
    house_id: int = Query(..., description="Идентификатор дома"),
    _: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> list[Executor]:
    result = await db.execute(
        select(Executor)
        .where(Executor.house_id == house_id)
        .order_by(Executor.fio, Executor.id)
    )
    return list(result.scalars().all())


@router.post(
    "",
    response_model=ExecutorResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Добавить исполнителя",
    responses={status.HTTP_403_FORBIDDEN: {"description": "Недостаточно прав"}},
)
async def create_executor(
    payload: ExecutorCreate,
    _: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> Executor:
    executor = Executor(
        house_id=payload.house_id,
        fio=payload.fio.strip(),
        phone=(payload.phone or "").strip() or None,
        specialization=payload.specialization,
        status=payload.status,
    )
    db.add(executor)
    await db.commit()
    await db.refresh(executor)
    return executor


@router.patch(
    "/{executor_id}",
    response_model=ExecutorResponse,
    summary="Обновить данные исполнителя",
    responses={
        status.HTTP_403_FORBIDDEN: {"description": "Недостаточно прав"},
        status.HTTP_404_NOT_FOUND: {"description": "Исполнитель не найден"},
    },
)
async def update_executor(
    executor_id: int,
    payload: ExecutorUpdate,
    _: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> Executor:
    executor = await db.get(Executor, executor_id)
    if executor is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Исполнитель не найден")
    if payload.fio is not None:
        executor.fio = payload.fio.strip()
    if payload.phone is not None:
        executor.phone = payload.phone.strip() or None
    if payload.specialization is not None:
        executor.specialization = payload.specialization
    if payload.status is not None:
        executor.status = payload.status
    await db.commit()
    await db.refresh(executor)
    return executor


@router.delete(
    "/{executor_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Удалить исполнителя",
    responses={
        status.HTTP_403_FORBIDDEN: {"description": "Недостаточно прав"},
        status.HTTP_404_NOT_FOUND: {"description": "Исполнитель не найден"},
    },
)
async def delete_executor(
    executor_id: int,
    _: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> None:
    executor = await db.get(Executor, executor_id)
    if executor is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Исполнитель не найден")
    await db.delete(executor)
    await db.commit()

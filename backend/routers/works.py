from fastapi import APIRouter, Depends, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database.connection import get_db
from database.models import Work
from utils.schemas import WorkResponse
from utils.security import resolve_house_id

router = APIRouter(prefix="/works", tags=["Работы"])


@router.get(
    "",
    response_model=list[WorkResponse],
    summary="План работ и смета по дому",
    responses={status.HTTP_401_UNAUTHORIZED: {"description": "Требуется авторизация"}},
)
async def list_works(
    house_id: int = Depends(resolve_house_id),
    db: AsyncSession = Depends(get_db),
) -> list[Work]:
    result = await db.execute(
        select(Work)
        .where(Work.house_id == house_id)
        .order_by(Work.planned_date.desc(), Work.id.desc())
    )
    return list(result.scalars().all())

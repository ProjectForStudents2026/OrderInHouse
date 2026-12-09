from fastapi import APIRouter, Depends, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database.connection import get_db
from database.models import User, Work
from utils.schemas import WorkResponse
from utils.security import get_current_user

router = APIRouter(prefix="/works", tags=["Работы"])


@router.get(
    "",
    response_model=list[WorkResponse],
    summary="План работ и смета по дому",
    responses={status.HTTP_401_UNAUTHORIZED: {"description": "Требуется авторизация"}},
)
async def list_works(
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[Work]:
    result = await db.execute(
        select(Work).order_by(Work.planned_date.desc(), Work.id.desc())
    )
    return list(result.scalars().all())

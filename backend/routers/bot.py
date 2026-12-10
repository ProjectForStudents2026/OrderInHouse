from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from database.connection import get_db
from database.models import House, User
from utils.bot import answer_question
from utils.schemas import BotRequest, BotResponse
from utils.security import get_current_user, resolve_house_id

router = APIRouter(prefix="/bot", tags=["ИИ-бот"])


@router.post(
    "/ask",
    response_model=BotResponse,
    summary="Задать вопрос ИИ-боту по данным дома",
    responses={status.HTTP_401_UNAUTHORIZED: {"description": "Требуется авторизация"}},
)
async def ask_bot(
    payload: BotRequest,
    house_id: int = Depends(resolve_house_id),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> BotResponse:
    house = await db.get(House, house_id)
    answer = await answer_question(db, current_user, house, payload.question)
    return BotResponse(answer=answer)

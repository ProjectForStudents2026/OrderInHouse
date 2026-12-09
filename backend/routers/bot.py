from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from database.connection import get_db
from database.models import User
from utils.bot import answer_question
from utils.schemas import BotRequest, BotResponse
from utils.security import get_current_user

router = APIRouter(prefix="/bot", tags=["ИИ-бот"])


@router.post(
    "/ask",
    response_model=BotResponse,
    summary="Задать вопрос ИИ-боту по данным дома",
    responses={status.HTTP_401_UNAUTHORIZED: {"description": "Требуется авторизация"}},
)
async def ask_bot(
    payload: BotRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> BotResponse:
    answer = await answer_question(db, current_user, payload.question)
    return BotResponse(answer=answer)

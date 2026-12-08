from fastapi import APIRouter, Depends, status

from database.models import User
from utils.schemas import UserResponse
from utils.security import get_current_user

router = APIRouter(tags=["Пользователи"])


@router.get(
    "/me",
    response_model=UserResponse,
    summary="Профиль текущего пользователя",
    responses={status.HTTP_401_UNAUTHORIZED: {"description": "Требуется авторизация"}},
)
async def get_me(current_user: User = Depends(get_current_user)) -> User:
    return current_user

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from database.connection import get_db
from database.models import House, User
from utils.finance import add_default_services, treasury
from utils.schemas import HouseCreate, HouseOption, HouseResponse
from utils.security import get_current_admin

router = APIRouter(prefix="/houses", tags=["Дома"])


async def build_house(db: AsyncSession, house: House) -> HouseResponse:
    residents = await db.execute(
        select(func.count())
        .select_from(User)
        .where(User.house_id == house.id, User.role == "resident", User.status == "approved")
    )
    return HouseResponse(
        id=house.id,
        address=house.address,
        apartments_count=house.apartments_count,
        monthly_fee=house.monthly_fee,
        margin_percent=house.margin_percent,
        residents_count=int(residents.scalar_one()),
        treasury=await treasury(db, house.id),
    )


@router.get(
    "",
    response_model=list[HouseResponse],
    summary="Список домов в управлении",
    responses={status.HTTP_403_FORBIDDEN: {"description": "Недостаточно прав"}},
)
async def list_houses(
    _: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> list[HouseResponse]:
    result = await db.execute(select(House).order_by(House.address))
    return [await build_house(db, house) for house in result.scalars().all()]


@router.get(
    "/available",
    response_model=list[HouseOption],
    summary="Список домов для выбора при регистрации",
)
async def available_houses(db: AsyncSession = Depends(get_db)) -> list[House]:
    result = await db.execute(select(House).order_by(House.address))
    return list(result.scalars().all())


@router.post(
    "",
    response_model=HouseResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Добавить дом в управление",
    responses={
        status.HTTP_403_FORBIDDEN: {"description": "Недостаточно прав"},
        status.HTTP_409_CONFLICT: {"description": "Дом с таким адресом уже существует"},
    },
)
async def create_house(
    payload: HouseCreate,
    _: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> HouseResponse:
    address = payload.address.strip()
    existing = await db.execute(select(House).where(func.lower(House.address) == address.lower()))
    if existing.scalar_one_or_none() is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Дом с таким адресом уже в управлении")
    house = House(
        address=address,
        apartments_count=payload.apartments_count,
        monthly_fee=payload.monthly_fee,
        margin_percent=payload.margin_percent,
    )
    db.add(house)
    await db.flush()
    await add_default_services(db, house.id)
    await db.commit()
    await db.refresh(house)
    return await build_house(db, house)


@router.delete(
    "/{house_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Удалить дом из управления",
    responses={
        status.HTTP_403_FORBIDDEN: {"description": "Недостаточно прав"},
        status.HTTP_404_NOT_FOUND: {"description": "Дом не найден"},
    },
)
async def delete_house(
    house_id: int,
    _: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> None:
    house = await db.get(House, house_id)
    if house is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Дом не найден")

    await db.execute(delete(User).where(User.house_id == house_id, User.role == "resident"))
    await db.delete(house)
    await db.commit()

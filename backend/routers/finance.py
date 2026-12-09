from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database.connection import get_db
from database.models import BudgetItem, User
from utils.finance import (
    APARTMENTS_COUNT,
    MARGIN_PERCENT,
    MONTHLY_FEE,
    amount_due,
    total_expenses,
    total_income,
    treasury,
)
from utils.report import build_finance_report
from utils.schemas import BudgetItemResponse, FinanceSummary, PersonalFinance
from utils.security import get_current_admin, get_current_user

router = APIRouter(tags=["Финансы"])


@router.get(
    "/me/finance",
    response_model=PersonalFinance,
    summary="Личный финансовый кабинет жильца",
    responses={status.HTTP_401_UNAUTHORIZED: {"description": "Требуется авторизация"}},
)
async def my_finance(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> PersonalFinance:
    return PersonalFinance(
        fio=current_user.fio,
        city=current_user.city,
        street=current_user.street,
        house_number=current_user.house_number,
        apartment_number=current_user.apartment_number,
        amount_due=await amount_due(db, current_user.apartment_number),
        treasury=await treasury(db),
    )


@router.get(
    "/finance/summary",
    response_model=FinanceSummary,
    summary="Сводка по финансам дома",
    responses={status.HTTP_401_UNAUTHORIZED: {"description": "Требуется авторизация"}},
)
async def finance_summary(
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> FinanceSummary:
    return FinanceSummary(
        treasury=await treasury(db),
        monthly_fee=MONTHLY_FEE,
        apartments_count=APARTMENTS_COUNT,
        margin_percent=MARGIN_PERCENT,
        expected_monthly_income=MONTHLY_FEE * APARTMENTS_COUNT,
        income_total=await total_income(db),
        expense_total=await total_expenses(db),
    )


@router.get(
    "/finance/items",
    response_model=list[BudgetItemResponse],
    summary="Список услуг с себестоимостью и маржой",
    responses={status.HTTP_401_UNAUTHORIZED: {"description": "Требуется авторизация"}},
)
async def list_items(
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[BudgetItem]:
    result = await db.execute(select(BudgetItem).order_by(BudgetItem.id))
    return list(result.scalars().all())


@router.get(
    "/finance/items/{item_id}",
    response_model=BudgetItemResponse,
    summary="Детализация услуги",
    responses={
        status.HTTP_401_UNAUTHORIZED: {"description": "Требуется авторизация"},
        status.HTTP_404_NOT_FOUND: {"description": "Услуга не найдена"},
    },
)
async def get_item(
    item_id: int,
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> BudgetItem:
    result = await db.execute(select(BudgetItem).where(BudgetItem.id == item_id))
    item = result.scalar_one_or_none()
    if item is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Услуга не найдена")
    return item


@router.get(
    "/finance/report.pdf",
    summary="Выгрузка финансового отчёта в PDF",
    response_class=Response,
    responses={
        status.HTTP_200_OK: {"content": {"application/pdf": {}}, "description": "PDF-файл отчёта"},
        status.HTTP_403_FORBIDDEN: {"description": "Недостаточно прав"},
    },
)
async def finance_report(
    _: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> Response:
    result = await db.execute(select(BudgetItem).order_by(BudgetItem.id))
    items = [(item.name, item.cost_price, item.margin) for item in result.scalars().all()]
    pdf_bytes = build_finance_report(
        treasury=await treasury(db),
        monthly_fee=MONTHLY_FEE,
        apartments_count=APARTMENTS_COUNT,
        margin_percent=MARGIN_PERCENT,
        income_total=await total_income(db),
        expense_total=await total_expenses(db),
        items=items,
    )
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="finance_report.pdf"'},
    )

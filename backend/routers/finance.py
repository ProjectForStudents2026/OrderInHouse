from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database.connection import get_db
from database.models import BudgetItem, House, Payment, User
from utils.csv import csv_response
from utils.finance import (
    amount_due,
    format_money,
    total_expenses,
    total_income,
    treasury,
)
from utils.notifications import notify, notify_admins
from utils.report import build_finance_report, build_receipt_pdf, build_table_pdf, period_label
from utils.schemas import BudgetItemResponse, FinanceSummary, PaymentResponse, PayRequest, PersonalFinance
from utils.security import get_current_admin, get_current_user, resolve_house_id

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
    house = current_user.house
    house_id = current_user.house_id
    return PersonalFinance(
        fio=current_user.fio,
        house_address=current_user.house_address,
        apartment_number=current_user.apartment_number,
        monthly_fee=house.monthly_fee if house else 0,
        amount_due=(
            await amount_due(db, house_id, current_user.apartment_number, house.monthly_fee)
            if house_id and house
            else 0
        ),
        treasury=await treasury(db, house_id) if house_id else 0,
    )


@router.get(
    "/me/services",
    response_model=list[BudgetItemResponse],
    summary="Услуги дома жильца",
    responses={status.HTTP_401_UNAUTHORIZED: {"description": "Требуется авторизация"}},
)
async def my_services(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[BudgetItem]:
    if current_user.house_id is None:
        return []
    result = await db.execute(
        select(BudgetItem).where(BudgetItem.house_id == current_user.house_id).order_by(BudgetItem.id)
    )
    return list(result.scalars().all())


@router.get(
    "/me/payments",
    response_model=list[PaymentResponse],
    summary="История моих платежей",
    responses={status.HTTP_401_UNAUTHORIZED: {"description": "Требуется авторизация"}},
)
async def my_payments(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[Payment]:
    if current_user.house_id is None or not current_user.apartment_number:
        return []
    result = await db.execute(
        select(Payment)
        .where(
            Payment.house_id == current_user.house_id,
            Payment.apartment_number == current_user.apartment_number,
        )
        .order_by(Payment.paid_at.desc(), Payment.id.desc())
    )
    return list(result.scalars().all())


@router.get(
    "/me/receipt.pdf",
    summary="Квитанция жильца в PDF",
    response_class=Response,
    responses={
        status.HTTP_200_OK: {"content": {"application/pdf": {}}, "description": "PDF-квитанция"},
        status.HTTP_400_BAD_REQUEST: {"description": "Жилец не привязан к квартире"},
        status.HTTP_401_UNAUTHORIZED: {"description": "Требуется авторизация"},
    },
)
async def my_receipt(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Response:
    if current_user.house_id is None or not current_user.apartment_number:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Пользователь не привязан к квартире",
        )
    house = await db.get(House, current_user.house_id)
    if house is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Дом не найден")
    result = await db.execute(
        select(BudgetItem)
        .where(BudgetItem.house_id == current_user.house_id)
        .order_by(BudgetItem.id)
    )
    items = [
        (item.name, item.period, item.cost_price + item.margin)
        for item in result.scalars().all()
    ]
    due = await amount_due(
        db, current_user.house_id, current_user.apartment_number, house.monthly_fee
    )
    pdf_bytes = build_receipt_pdf(
        fio=current_user.fio,
        house_address=current_user.house_address,
        apartment_number=current_user.apartment_number,
        period=period_label(date.today()),
        monthly_fee=house.monthly_fee,
        paid_this_month=max(house.monthly_fee - due, 0),
        amount_due=due,
        treasury=await treasury(db, current_user.house_id),
        items=items,
    )
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="receipt.pdf"'},
    )


@router.post(
    "/me/pay",
    response_model=PaymentResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Оплатить услуги (взнос) со стороны жильца",
    responses={
        status.HTTP_400_BAD_REQUEST: {"description": "Нет задолженности или жилец не привязан к квартире"},
        status.HTTP_401_UNAUTHORIZED: {"description": "Требуется авторизация"},
    },
)
async def pay_services(
    payload: PayRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Payment:
    if current_user.house_id is None or not current_user.apartment_number:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Пользователь не привязан к квартире",
        )
    house = current_user.house
    due = await amount_due(
        db, current_user.house_id, current_user.apartment_number, house.monthly_fee
    )
    amount = payload.amount or due
    if amount <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Задолженность отсутствует",
        )
    payment = Payment(
        house_id=current_user.house_id,
        apartment_number=current_user.apartment_number,
        amount=amount,
        paid_at=date.today(),
        created_by=current_user.id,
    )
    db.add(payment)
    await notify(
        db,
        current_user.id,
        "Платёж принят",
        f"Оплата услуг на сумму {amount} ₽ по кв. {current_user.apartment_number} зачислена.",
        "payment",
    )
    await notify_admins(
        db,
        "Новый платёж жильца",
        f"{current_user.fio}, кв. {current_user.apartment_number}: оплачено {amount} ₽.",
        "payment",
    )
    await db.commit()
    await db.refresh(payment)
    return payment


@router.get(
    "/finance/summary",
    response_model=FinanceSummary,
    summary="Сводка по финансам дома",
    responses={status.HTTP_401_UNAUTHORIZED: {"description": "Требуется авторизация"}},
)
async def finance_summary(
    house_id: int = Depends(resolve_house_id),
    _: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> FinanceSummary:
    house = await db.get(House, house_id)
    if house is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Дом не найден")
    return FinanceSummary(
        treasury=await treasury(db, house_id),
        monthly_fee=house.monthly_fee,
        apartments_count=house.apartments_count,
        margin_percent=house.margin_percent,
        expected_monthly_income=house.monthly_fee * house.apartments_count,
        income_total=await total_income(db, house_id),
        expense_total=await total_expenses(db, house_id),
    )


@router.get(
    "/finance/items",
    response_model=list[BudgetItemResponse],
    summary="Список услуг с себестоимостью и маржой",
    responses={status.HTTP_401_UNAUTHORIZED: {"description": "Требуется авторизация"}},
)
async def list_items(
    house_id: int = Depends(resolve_house_id),
    _: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> list[BudgetItem]:
    result = await db.execute(
        select(BudgetItem).where(BudgetItem.house_id == house_id).order_by(BudgetItem.id)
    )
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
    _: User = Depends(get_current_admin),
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
    house_id: int = Depends(resolve_house_id),
    _: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> Response:
    house = await db.get(House, house_id)
    if house is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Дом не найден")
    result = await db.execute(
        select(BudgetItem).where(BudgetItem.house_id == house_id).order_by(BudgetItem.id)
    )
    items = [(item.name, item.cost_price, item.margin) for item in result.scalars().all()]
    pdf_bytes = build_finance_report(
        treasury=await treasury(db, house_id),
        monthly_fee=house.monthly_fee,
        apartments_count=house.apartments_count,
        margin_percent=house.margin_percent,
        income_total=await total_income(db, house_id),
        expense_total=await total_expenses(db, house_id),
        items=items,
    )
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="finance_report.pdf"'},
    )


@router.get(
    "/finance/export.csv",
    summary="Выгрузка финансов дома в CSV",
    response_class=Response,
    responses={status.HTTP_403_FORBIDDEN: {"description": "Недостаточно прав"}},
)
async def export_finance(
    house_id: int = Depends(resolve_house_id),
    _: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> Response:
    house = await db.get(House, house_id)
    if house is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Дом не найден")
    result = await db.execute(
        select(BudgetItem).where(BudgetItem.house_id == house_id).order_by(BudgetItem.id)
    )
    rows = [
        ["Показатель", "Значение"],
        ["Казна дома", await treasury(db, house_id)],
        ["Ежемесячный взнос", house.monthly_fee],
        ["Квартир", house.apartments_count],
        ["Маржа УК, %", house.margin_percent],
        ["Поступило платежей", await total_income(db, house_id)],
        ["Расходы по услугам", await total_expenses(db, house_id)],
        [],
        ["Услуга", "Период", "Себестоимость", "Маржа", "Итого"],
    ]
    for item in result.scalars().all():
        rows.append(
            [item.name, item.period, item.cost_price, item.margin, item.cost_price + item.margin]
        )
    return csv_response(rows, "finance.csv")


@router.get(
    "/finance/export.pdf",
    summary="Выгрузка финансов дома в PDF",
    response_class=Response,
    responses={status.HTTP_403_FORBIDDEN: {"description": "Недостаточно прав"}},
)
async def export_finance_pdf(
    house_id: int = Depends(resolve_house_id),
    _: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> Response:
    house = await db.get(House, house_id)
    if house is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Дом не найден")
    result = await db.execute(
        select(BudgetItem).where(BudgetItem.house_id == house_id).order_by(BudgetItem.id)
    )
    items = list(result.scalars().all())
    rows = [
        [item.name, item.period, item.cost_price, item.margin, item.cost_price + item.margin]
        for item in items
    ]
    rows.append(
        [
            "Итого",
            "",
            sum(item.cost_price for item in items),
            sum(item.margin for item in items),
            sum(item.cost_price + item.margin for item in items),
        ]
    )
    pdf_bytes = build_table_pdf(
        "Финансы дома",
        f"{house.address} · казна {format_money(await treasury(db, house_id))} · "
        f"взнос {format_money(house.monthly_fee)} · квартир {house.apartments_count} · "
        f"поступило {format_money(await total_income(db, house_id))} · "
        f"расходы {format_money(await total_expenses(db, house_id))}",
        ["Услуга", "Период", "Себестоимость", "Маржа", "Итого"],
        rows,
    )
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="finance.pdf"'},
    )

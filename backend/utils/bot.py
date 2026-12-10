from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database.models import BudgetItem, House, Request, User, Work
from utils.finance import (
    format_money,
    total_expenses,
    total_income,
    treasury,
)

HELP_TEXT = (
    "Я могу ответить на вопросы о работах по дому и статусе ваших заявок. Спросите, например: "
    "«Какие работы запланированы?», «Статус моих заявок»."
)

FINANCE_DENIED = (
    "Финансовые данные дома (казна, взносы, услуги и расходы) доступны только управляющей компании."
)


def _contains(text: str, *keywords: str) -> bool:
    return any(keyword in text for keyword in keywords)


async def answer_question(db: AsyncSession, user: User, house: House | None, question: str) -> str:
    text = question.lower().strip()

    if house is None:
        return "Ваш дом ещё не привязан к системе. Обратитесь в управляющую компанию."

    is_admin = user.role == "admin"

    if _contains(text, "касс", "казна", "баланс", "сколько денег", "деньги"):
        if not is_admin:
            return FINANCE_DENIED
        return f"Общая казна дома сейчас составляет {format_money(await treasury(db, house.id))}."

    if _contains(text, "марж"):
        if not is_admin:
            return FINANCE_DENIED
        return (
            f"Фиксированная маржа управляющей компании — {house.margin_percent} %. "
            f"Она включена в стоимость каждой услуги."
        )

    if _contains(text, "взнос", "к оплате", "оплатить", "долг", "платить", "сколько платить"):
        if not is_admin:
            return FINANCE_DENIED
        return (
            f"Ежемесячный взнос для каждой квартиры — {format_money(house.monthly_fee)}, "
            f"всего в доме {house.apartments_count} квартир."
        )

    if _contains(text, "услуг", "тариф", "стоимость", "расход", "себестоим", "сколько стоит"):
        if not is_admin:
            return FINANCE_DENIED
        result = await db.execute(
            select(BudgetItem).where(BudgetItem.house_id == house.id).order_by(BudgetItem.id)
        )
        items = result.scalars().all()
        if not items:
            return "Список услуг пока не заполнен."
        lines = [
            f"• {item.name}: себестоимость {format_money(item.cost_price)}, "
            f"маржа {format_money(item.margin)}, итого {format_money(item.cost_price + item.margin)}"
            for item in items
        ]
        return (
            "Услуги дома, период — ежемесячно:\n"
            + "\n".join(lines)
            + "\nИтого расходов: "
            + format_money(await total_expenses(db, house.id))
            + " в месяц."
        )

    if _contains(text, "доход", "поступил", "собрали", "платеж", "платёж"):
        if not is_admin:
            return FINANCE_DENIED
        return f"Всего поступило платежей: {format_money(await total_income(db, house.id))}."

    if _contains(text, "работ", "план", "смет"):
        result = await db.execute(
            select(Work).where(Work.house_id == house.id).order_by(Work.planned_date)
        )
        works = result.scalars().all()
        if not works:
            return "На данный момент плановые работы не назначены."
        lines = [
            f"• {work.title} — {work.planned_date.strftime('%d.%m.%Y')}, "
            f"{format_money(work.cost)}, статус: {work.status}"
            for work in works
        ]
        return "План работ по дому:\n" + "\n".join(lines)

    if _contains(text, "заявк", "проблем", "поломк", "авари", "течет", "протечк"):
        result = await db.execute(select(Request).where(Request.user_id == user.id))
        requests = result.scalars().all()
        if not requests:
            return (
                "У вас пока нет заявок. Заявку можно подать в разделе «Заявки», "
                "указав категорию (Сантехника, Электрика, Прочее) и описание проблемы."
            )
        lines = [
            f"• {request.category} — статус: {request.status}"
            f"{', исполнитель: ' + request.executor if request.executor else ''}"
            for request in requests
        ]
        return "Ваши заявки:\n" + "\n".join(lines)

    return HELP_TEXT

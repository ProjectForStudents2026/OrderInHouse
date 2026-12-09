from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database.models import BudgetItem, Request, User, Work
from utils.finance import (
    APARTMENTS_COUNT,
    MARGIN_PERCENT,
    MONTHLY_FEE,
    amount_due,
    format_money,
    total_expenses,
    total_income,
    treasury,
)

HELP_TEXT = (
    "Я могу ответить на вопросы о финансах дома и заявках. Спросите, например: "
    "«Сколько денег в казне?», «Какая сумма к оплате?», «Какие услуги и их стоимость?», "
    "«Какие работы запланированы?»."
)


def _contains(text: str, *keywords: str) -> bool:
    return any(keyword in text for keyword in keywords)


async def answer_question(db: AsyncSession, user: User, question: str) -> str:
    text = question.lower().strip()

    if _contains(text, "касс", "казна", "баланс", "сколько денег", "деньги"):
        return f"Общая казна дома сейчас составляет {format_money(await treasury(db))}."

    if _contains(text, "марж"):
        return (
            f"Фиксированная маржа управляющей компании — {MARGIN_PERCENT} %. "
            f"Она включена в стоимость каждой услуги."
        )

    if _contains(text, "взнос", "к оплате", "оплатить", "долг", "платить", "сколько платить"):
        if user.role == "admin":
            return (
                f"Ежемесячный взнос для каждой квартиры — {format_money(MONTHLY_FEE)}, "
                f"всего в доме {APARTMENTS_COUNT} квартир."
            )
        due = await amount_due(db, user.apartment_number)
        if due == 0:
            return f"За текущий месяц квартира {user.apartment_number} оплачена полностью. Спасибо!"
        return (
            f"Ежемесячный взнос — {format_money(MONTHLY_FEE)}. "
            f"Квартире {user.apartment_number} к оплате за текущий месяц: {format_money(due)}."
        )

    if _contains(text, "услуг", "тариф", "стоимость", "расход", "себестоим", "сколько стоит"):
        result = await db.execute(select(BudgetItem).order_by(BudgetItem.id))
        items = result.scalars().all()
        if not items:
            return "Список услуг пока не заполнен."
        lines = [
            f"• {item.name}: себестоимость {format_money(item.cost_price)}, "
            f"маржа {format_money(item.margin)}, итого {format_money(item.cost_price + item.margin)}"
            for item in items
        ]
        return "Услуги дома, период — ежемесячно:\n" + "\n".join(lines) + "\nИтого расходов: " + format_money(await total_expenses(db)) + " в месяц."

    if _contains(text, "доход", "поступил", "собрали", "платеж", "платёж"):
        return f"Всего поступило платежей: {format_money(await total_income(db))}."

    if _contains(text, "работ", "план", "смет"):
        result = await db.execute(select(Work).order_by(Work.planned_date))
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

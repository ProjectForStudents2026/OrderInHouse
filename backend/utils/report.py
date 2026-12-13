import io
from datetime import date
from functools import lru_cache
from pathlib import Path

from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

FONT_CANDIDATES = [
    "C:/Windows/Fonts/arial.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/usr/share/fonts/truetype/msttcorefonts/Arial.ttf",
    "/Library/Fonts/Arial.ttf",
]


@lru_cache(maxsize=1)
def _font_name() -> str:
    for path in FONT_CANDIDATES:
        if Path(path).exists():
            pdfmetrics.registerFont(TTFont("AppFont", path))
            return "AppFont"
    return "Helvetica"


def _money(value: int) -> str:
    return f"{value:,}".replace(",", " ") + " ₽"


MONTHS_RU = [
    "Январь",
    "Февраль",
    "Март",
    "Апрель",
    "Май",
    "Июнь",
    "Июль",
    "Август",
    "Сентябрь",
    "Октябрь",
    "Ноябрь",
    "Декабрь",
]


def period_label(day: date) -> str:
    return f"{MONTHS_RU[day.month - 1]} {day.year}"


def _fit(text: str, font: str, size: int, max_width: float) -> str:
    """Обрезает строку, чтобы она помещалась в колонку таблицы."""
    if pdfmetrics.stringWidth(text, font, size) <= max_width:
        return text
    ellipsis = "…"
    while text and pdfmetrics.stringWidth(text + ellipsis, font, size) > max_width:
        text = text[:-1]
    return text + ellipsis


def build_table_pdf(
    title: str,
    subtitle: str,
    headers: list[str],
    rows: list[list],
) -> bytes:
    font = _font_name()
    buffer = io.BytesIO()
    pdf = canvas.Canvas(buffer, pagesize=A4)
    width, height = A4
    margin = 50
    available = width - margin * 2
    top = height - 60
    bottom = 60

    cols = len(headers)
    weights = []
    for index in range(cols):
        longest = len(str(headers[index]))
        for row in rows:
            longest = max(longest, len(str(row[index] if index < len(row) else "")))
        weights.append(min(max(longest, 6), 40))
    total_weight = sum(weights) or 1
    widths = [available * weight / total_weight for weight in weights]

    def draw_header(y: float) -> float:
        pdf.setFont(font, 10)
        x = margin
        for index, header in enumerate(headers):
            pdf.drawString(x, y, _fit(str(header), font, 10, widths[index] - 6))
            x += widths[index]
        pdf.line(margin, y - 4, width - margin, y - 4)
        return y - 16

    y = top
    pdf.setFont(font, 15)
    pdf.drawString(margin, y, title)
    y -= 16
    pdf.setFont(font, 9)
    pdf.drawString(margin, y, subtitle)
    y -= 20

    y = draw_header(y)
    for row in rows:
        if y < bottom:
            pdf.showPage()
            y = draw_header(top)
        pdf.setFont(font, 9)
        x = margin
        for index in range(cols):
            value = str(row[index] if index < len(row) else "")
            pdf.drawString(x, y, _fit(value, font, 9, widths[index] - 6))
            x += widths[index]
        y -= 14

    pdf.showPage()
    pdf.save()
    return buffer.getvalue()


def build_finance_report(
    treasury: int,
    monthly_fee: int,
    apartments_count: int,
    margin_percent: int,
    income_total: int,
    expense_total: int,
    items: list[tuple[str, int, int]],
) -> bytes:
    font = _font_name()
    buffer = io.BytesIO()
    pdf = canvas.Canvas(buffer, pagesize=A4)
    width, height = A4
    y = height - 60

    def line(text: str, size: int = 11, step: int = 8) -> None:
        nonlocal y
        pdf.setFont(font, size)
        pdf.drawString(50, y, text)
        y -= size + step

    line("Финансовый отчёт «Ясный Дом»", size=16, step=14)
    line(f"Дата формирования: {date.today().strftime('%d.%m.%Y')}", size=10, step=14)
    line(f"Общая казна дома: {_money(treasury)}", size=12)
    line(f"Ежемесячный взнос: {_money(monthly_fee)} × {apartments_count} квартир", size=11)
    line(f"Ожидаемый месячный доход: {_money(monthly_fee * apartments_count)}", size=11)
    line(f"Поступило платежей: {_money(income_total)}", size=11)
    line(f"Расходы по услугам: {_money(expense_total)}", size=11)
    line(f"Фиксированная маржа УК: {margin_percent} %", size=11, step=18)

    line("Детализация услуг", size=13, step=10)
    for name, cost_price, margin in items:
        line(f"{name}: себестоимость {_money(cost_price)} + маржа {_money(margin)} = {_money(cost_price + margin)}", size=10, step=6)

    pdf.showPage()
    pdf.save()
    return buffer.getvalue()


def build_receipt_pdf(
    fio: str,
    house_address: str,
    apartment_number: str,
    period: str,
    monthly_fee: int,
    paid_this_month: int,
    amount_due: int,
    treasury: int,
    items: list[tuple[str, str, int]],
) -> bytes:
    font = _font_name()
    buffer = io.BytesIO()
    pdf = canvas.Canvas(buffer, pagesize=A4)
    width, height = A4
    y = height - 60

    def line(text: str, size: int = 11, step: int = 8) -> None:
        nonlocal y
        pdf.setFont(font, size)
        pdf.drawString(50, y, text)
        y -= size + step

    line("Квитанция на оплату услуг «Ясный Дом»", size=16, step=14)
    line(f"Период: {period}", size=10, step=14)
    line(f"Собственник: {fio}", size=11)
    line(f"Адрес: {house_address}", size=11)
    line(f"Квартира: {apartment_number}", size=11, step=16)

    line("Состав взноса", size=13, step=10)
    for name, item_period, total in items:
        line(f"{name} ({item_period}): {_money(total)}", size=10, step=6)
    y -= 8

    line(f"Ежемесячный взнос: {_money(monthly_fee)}", size=11)
    line(f"Оплачено за период: {_money(paid_this_month)}", size=11)
    line(f"К доплате: {_money(amount_due)}", size=12, step=16)
    line(f"Казна дома: {_money(treasury)}", size=11, step=14)
    line(f"Квитанция сформирована: {date.today().strftime('%d.%m.%Y')}", size=9)

    pdf.showPage()
    pdf.save()
    return buffer.getvalue()

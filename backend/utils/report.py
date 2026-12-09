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

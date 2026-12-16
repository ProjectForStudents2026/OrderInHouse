import io
from datetime import date
from functools import lru_cache
from pathlib import Path
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.enums import TA_RIGHT
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    Flowable,
    Image,
    LongTable,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

FONT_CANDIDATES = [
    ("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"),
    ("C:/Windows/Fonts/arial.ttf", "C:/Windows/Fonts/arialbd.ttf"),
    ("/System/Library/Fonts/Supplemental/Arial.ttf", "/System/Library/Fonts/Supplemental/Arial Bold.ttf"),
]

LOGO_CANDIDATES = [
    Path(__file__).resolve().parent.parent / "assets" / "logo.png",
    Path(__file__).resolve().parent.parent.parent / "frontend" / "src" / "assets" / "logo.png",
]

# Brand palette derived from Ясный Дом logo & UI theme
BRAND_TEAL = "#0b6b5f"
BRAND_RED = "#dc2626"
ACCENT_TEAL = "#0d9488"
ACCENT_VIOLET = "#7c3aed"
INK = "#16202c"
BODY = "#2b3542"
MUTED = "#64748b"
BORDER = "#d7e0ea"
DIVIDER = "#e7edf4"
SURFACE = "#f8fafc"
TEAL_SOFT = "#eef8f6"
TEAL_BORDER = "#b7e1da"

MARGIN_X = 36
MARGIN_TOP = 30
MARGIN_BOTTOM = 52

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


@lru_cache(maxsize=1)
def _register_fonts() -> None:
    for regular, bold in FONT_CANDIDATES:
        if Path(regular).is_file() and Path(bold).is_file():
            pdfmetrics.registerFont(TTFont("AppFont", regular))
            pdfmetrics.registerFont(TTFont("AppBold", bold))
            return
    raise RuntimeError("Для формирования PDF установите шрифты DejaVu Sans.")


@lru_cache(maxsize=1)
def _logo_path() -> str | None:
    for candidate in LOGO_CANDIDATES:
        if candidate.is_file():
            return str(candidate)
    return None


def _money(value: int) -> str:
    return f"{value:,}".replace(",", " ") + " ₽"


def period_label(day: date) -> str:
    return f"{MONTHS_RU[day.month - 1]} {day.year}"


def _text(value, size=9, bold=False, color=BODY, right=False, heading=False, leading=None):
    style = ParagraphStyle(
        "text",
        fontName="AppBold" if bold else "AppFont",
        fontSize=size,
        leading=leading if leading is not None else size * 1.38,
        textColor=colors.HexColor(color),
        alignment=TA_RIGHT if right else 0,
        keepWithNext=heading,
    )
    return Paragraph(escape(str(value)).replace("\n", "<br/>"), style)


def _section(title: str):
    return _text(title, 11.5, True, BRAND_TEAL, heading=True)


class _Rule(Flowable):
    def __init__(self, width: float, color: str = BRAND_TEAL, thickness: float = 1.2):
        super().__init__()
        self.width = width
        self.height = thickness + 2
        self.color = color
        self.thickness = thickness

    def draw(self):
        self.canv.saveState()
        self.canv.setStrokeColor(colors.HexColor(self.color))
        self.canv.setLineWidth(self.thickness)
        y = self.height / 2
        self.canv.line(0, y, self.width, y)
        self.canv.restoreState()


class _Badge(Flowable):
    def __init__(self, text: str, bg: str = TEAL_SOFT, border: str = TEAL_BORDER, fg: str = BRAND_TEAL):
        super().__init__()
        self.text = text.upper()
        self.bg = bg
        self.border = border
        self.fg = fg
        self.font_size = 7.5
        self.pad_x = 9
        self.pad_y = 4.5
        tw = pdfmetrics.stringWidth(self.text, "AppBold", self.font_size)
        self.width = tw + self.pad_x * 2
        self.height = self.font_size + self.pad_y * 2 + 1

    def draw(self):
        c = self.canv
        c.saveState()
        c.setFillColor(colors.HexColor(self.bg))
        c.setStrokeColor(colors.HexColor(self.border))
        c.setLineWidth(0.7)
        c.roundRect(0, 0, self.width, self.height, 4.5, stroke=1, fill=1)
        c.setFillColor(colors.HexColor(self.fg))
        c.setFont("AppBold", self.font_size)
        c.drawCentredString(self.width / 2, self.pad_y + 1, self.text)
        c.restoreState()


class _KpiCard(Flowable):
    """Rounded card strip displaying labeled metrics or info fields separated by subtle dividers."""

    def __init__(self, items: list[tuple[str, str, bool]], width: float, value_size: float = 13.5, weights=None):
        super().__init__()
        self.items = items
        self.width = width
        self.value_size = value_size
        self.pad_x = 12
        self.pad_y = 10
        w = weights or [1] * len(items)
        total_w = sum(w)
        self.col_widths = [width * (x / total_w) for x in w]
        self._prepared = []
        max_h = 0.0
        for (label, value, highlight), cw in zip(items, self.col_widths):
            inner_w = max(20.0, cw - self.pad_x * 2)
            val_color = highlight if isinstance(highlight, str) else (BRAND_TEAL if highlight else INK)
            p_lbl = _text(label.upper(), 7.2, True, MUTED, leading=9.5)
            p_val = _text(value, value_size, True, val_color, leading=value_size * 1.22)
            _, hl = p_lbl.wrap(inner_w, 100)
            _, hv = p_val.wrap(inner_w, 100)
            self._prepared.append((p_lbl, p_val, hl, hv))
            max_h = max(max_h, hl + 4 + hv)
        self.height = max_h + self.pad_y * 2

    def draw(self):
        c = self.canv
        c.saveState()
        c.setFillColor(colors.HexColor(SURFACE))
        c.setStrokeColor(colors.HexColor(BORDER))
        c.setLineWidth(0.75)
        c.roundRect(0, 0, self.width, self.height, 7, stroke=1, fill=1)

        x = 0.0
        for idx, ((p_lbl, p_val, hl, hv), cw) in enumerate(zip(self._prepared, self.col_widths)):
            if idx > 0:
                c.setStrokeColor(colors.HexColor(DIVIDER))
                c.setLineWidth(0.65)
                c.line(x, 8, x, self.height - 8)
            p_lbl.drawOn(c, x + self.pad_x, self.height - self.pad_y - hl)
            p_val.drawOn(c, x + self.pad_x, self.height - self.pad_y - hl - 4 - hv)
            x += cw
        c.restoreState()


class _ProgressBar(Flowable):
    def __init__(self, paid: int, total: int, width: float):
        super().__init__()
        self.ratio = max(0.0, min(1.0, paid / total)) if total > 0 else 0.0
        self.percent = round(self.ratio * 100)
        self.width = width
        self.height = 14

    def draw(self):
        c = self.canv
        c.saveState()
        label = f"{self.percent} %"
        label_w = 36
        bar_w = self.width - label_w - 8
        bar_h = 7
        y = (self.height - bar_h) / 2

        c.setFillColor(colors.HexColor("#e4ecf3"))
        c.roundRect(0, y, bar_w, bar_h, 3.5, stroke=0, fill=1)
        if self.ratio > 0:
            fill_w = max(7.0, bar_w * self.ratio)
            c.setFillColor(colors.HexColor(ACCENT_TEAL))
            c.roundRect(0, y, min(fill_w, bar_w), bar_h, 3.5, stroke=0, fill=1)

        c.setFont("AppBold", 8.5)
        c.setFillColor(colors.HexColor(BRAND_TEAL))
        c.drawRightString(self.width, y - 0.5, label)
        c.restoreState()


class _Callout(Flowable):
    def __init__(self, text: str, width: float):
        super().__init__()
        self.width = width
        self.pad_x = 11
        self.pad_y = 8
        self.para = _text(text, 8, False, MUTED, leading=11.5)
        _, ph = self.para.wrap(width - self.pad_x * 2 - 4, 200)
        self.ph = ph
        self.height = ph + self.pad_y * 2 - 2

    def draw(self):
        c = self.canv
        c.saveState()
        c.setFillColor(colors.HexColor(SURFACE))
        c.setStrokeColor(colors.HexColor(DIVIDER))
        c.setLineWidth(0.6)
        c.roundRect(0, 0, self.width, self.height, 5, stroke=1, fill=1)
        # Left teal accent strip
        c.setFillColor(colors.HexColor(ACCENT_TEAL))
        c.roundRect(0, 0, 3, self.height, 1.5, stroke=0, fill=1)
        self.para.drawOn(c, self.pad_x + 3, self.pad_y - 2)
        c.restoreState()


def _header_block(title: str, subtitle: str, badge: str, content_width: float) -> list:
    logo = _logo_path()
    brand_cells = []
    brand_widths = []
    if logo:
        img = Image(logo, width=38, height=33.7)
        brand_cells.append(img)
        brand_widths.append(46)

    brand_text = Table(
        [
            [_text("Ясный Дом", 13.5, True, INK, leading=15)],
            [_text("Цифровое управление домом", 7.8, False, MUTED, leading=10)],
        ],
        colWidths=[content_width - sum(brand_widths) - 145],
    )
    brand_text.setStyle(TableStyle([
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 1),
    ]))
    brand_cells.append(brand_text)
    brand_widths.append(content_width - sum(brand_widths) - 145)

    badge_flow = _Badge(badge)
    badge_wrap = Table([[badge_flow]], colWidths=[145])
    badge_wrap.setStyle(TableStyle([
        ("ALIGN", (0, 0), (-1, -1), "RIGHT"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
    ]))
    brand_cells.append(badge_wrap)
    brand_widths.append(145)

    brand_bar = Table([brand_cells], colWidths=brand_widths, hAlign="LEFT")
    brand_bar.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
    ]))

    return [
        brand_bar,
        Spacer(1, 10),
        _text(title, 15.5, True, INK, heading=True, leading=20),
        Spacer(1, 3),
        _text(subtitle, 8.8, False, MUTED, leading=12),
        Spacer(1, 8),
        _Rule(content_width, BRAND_TEAL, 1.3),
        Spacer(1, 10),
    ]


def _table(
    headers,
    rows,
    weights,
    *,
    numeric=(),
    total=False,
    uppercase_headers=True,
    compact=False,
    status_col=None,
):
    def header_cells():
        return [
            _text(
                str(h).upper() if uppercase_headers else str(h),
                7.4 if not compact else 7.2,
                True,
                MUTED,
                right=i in numeric,
                leading=9.8,
            )
            for i, h in enumerate(headers)
        ]

    def body_cells(row, is_total=False):
        cells = []
        for i, value in enumerate(row):
            val_str = str(value)
            color = BODY
            bold = is_total
            if is_total:
                color = BRAND_TEAL if i == len(row) - 1 else INK
            elif status_col is not None and i == status_col:
                if val_str == "Выполнено":
                    color = BRAND_TEAL
                    bold = True
                elif val_str == "Запланировано":
                    color = "#4f46e5"
            elif i == len(row) - 1 and i in numeric:
                color = INK
                bold = True
            cells.append(
                _text(
                    val_str,
                    8.3 if compact else 9,
                    bold,
                    color,
                    right=i in numeric,
                )
            )
        return cells

    data = [header_cells()]
    data += [body_cells(row, is_total=total and i == len(rows) - 1) for i, row in enumerate(rows)]
    table = LongTable(
        data,
        colWidths=[f"{w / sum(weights) * 100}%" for w in weights],
        repeatRows=1,
        splitInRow=1,
        hAlign="LEFT",
    )
    pad_v = 4.5 if compact else 6.5
    pad_h = 4 if compact else 5
    style_cmds = [
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor(SURFACE)),
        ("LINEABOVE", (0, 0), (-1, 0), 0.6, colors.HexColor(DIVIDER)),
        ("LINEBELOW", (0, 0), (-1, 0), 1.0, colors.HexColor("#cbd5e1")),
        ("LINEBELOW", (0, 1), (-1, -1), 0.45, colors.HexColor(DIVIDER)),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), pad_v),
        ("BOTTOMPADDING", (0, 0), (-1, -1), pad_v),
        ("LEFTPADDING", (0, 0), (-1, -1), pad_h),
        ("RIGHTPADDING", (0, 0), (-1, -1), pad_h),
    ]
    if total and rows:
        style_cmds.extend([
            ("BACKGROUND", (0, -1), (-1, -1), colors.HexColor(TEAL_SOFT)),
            ("LINEABOVE", (0, -1), (-1, -1), 0.9, colors.HexColor("#94a3b8")),
            ("LINEBELOW", (0, -1), (-1, -1), 1.0, colors.HexColor(BRAND_TEAL)),
        ])
    table.setStyle(TableStyle(style_cmds))
    return table


def _draw_chrome(footer_text: str):
    c_start = colors.HexColor(ACCENT_TEAL)
    c_end = colors.HexColor(ACCENT_VIOLET)

    def _on_page(canvas, doc):
        canvas.saveState()
        page_w, page_h = doc.pagesize

        # Top subtle brand gradient bar (teal -> violet, echoing the logo)
        steps = 48
        bar_h = 4
        seg_w = page_w / steps
        for i in range(steps):
            t = i / (steps - 1)
            r = c_start.red + (c_end.red - c_start.red) * t
            g = c_start.green + (c_end.green - c_start.green) * t
            b = c_start.blue + (c_end.blue - c_start.blue) * t
            canvas.setFillColorRGB(r, g, b)
            canvas.rect(i * seg_w, page_h - bar_h, seg_w + 0.5, bar_h, stroke=0, fill=1)

        # Bottom footer divider & text
        y_line = 36
        canvas.setStrokeColor(colors.HexColor(DIVIDER))
        canvas.setLineWidth(0.6)
        canvas.line(MARGIN_X, y_line, page_w - MARGIN_X, y_line)

        canvas.setFont("AppFont", 7.6)
        canvas.setFillColor(colors.HexColor("#7b8794"))
        canvas.drawString(MARGIN_X, 23, footer_text)
        canvas.drawRightString(page_w - MARGIN_X, 23, f"Стр. {canvas.getPageNumber()}")
        canvas.restoreState()

    return _on_page


def _document(
    title: str,
    subtitle: str,
    content: list,
    *,
    badge: str = "Документ",
    footer: str = "Система «Ясный Дом» — финансовая прозрачность управления домом. Документ сформирован автоматически.",
    wide: bool = False,
) -> bytes:
    buffer = io.BytesIO()
    pagesize = landscape(A4) if wide else A4
    content_width = pagesize[0] - MARGIN_X * 2
    doc = SimpleDocTemplate(
        buffer,
        pagesize=pagesize,
        title=title,
        author="Ясный Дом",
        leftMargin=MARGIN_X,
        rightMargin=MARGIN_X,
        topMargin=MARGIN_TOP,
        bottomMargin=MARGIN_BOTTOM,
    )
    story = _header_block(title, subtitle, badge, content_width)
    for block in content:
        story.extend([block, Spacer(1, 8)])
    chrome = _draw_chrome(footer)
    doc.build(story, onFirstPage=chrome, onLaterPages=chrome)
    return buffer.getvalue()


def build_table_pdf(
    title: str,
    subtitle: str,
    headers: list[str],
    rows: list[list],
) -> bytes:
    _register_fonts()
    wide = len(headers) > 6
    weights = [
        min(38, max([len(h) + 2, 6] + [len(str(r[i])) for r in rows]))
        for i, h in enumerate(headers)
    ]
    return _document(
        title,
        subtitle,
        [_table(headers, rows, weights, uppercase_headers=False, compact=wide)],
        badge="Выгрузка данных",
        wide=wide,
    )


def build_finance_report(
    house_address: str,
    day: date,
    treasury: int,
    apartments_count: int,
    margin_percent: int,
    income_total: int,
    items: list[tuple[str, int, int]],
    paid_apartments: int,
    works: list,
) -> bytes:
    _register_fonts()
    content_width = A4[0] - MARGIN_X * 2
    cost = sum(c for _, c, _ in items)
    extra = sum(m for _, _, m in items)
    expenses = cost + extra
    fee = (income_total * margin_percent + 50) // 100
    unpaid = max(0, apartments_count - paid_apartments)

    services = [(name, _money(c), _money(m), _money(c + m)) for name, c, m in items]
    services.append(("Итого", _money(cost), _money(extra), _money(expenses)))

    work_rows = [
        (
            name,
            d.strftime("%d.%m.%Y"),
            _money(c),
            "Выполнено" if s == "completed" else "Запланировано",
        )
        for name, d, c, s in works
    ] or [("Нет работ за период", "", "", "")]

    return _document(
        f"Отчёт о расходах дома {house_address} за {period_label(day).lower()}",
        f"Период: {period_label(day).lower()} · сформирован {day:%d.%m.%Y}",
        [
            _section("Ключевые показатели"),
            _KpiCard(
                [
                    (
                        "Казна дома (дефицит)" if treasury < 0 else "Казна дома",
                        _money(treasury),
                        BRAND_RED if treasury < 0 else BRAND_TEAL,
                    ),
                    ("Поступления за месяц", _money(income_total), False),
                    ("Расходы за месяц", _money(expenses), False),
                    ("Плата за управление", _money(fee), False),
                ],
                content_width,
            ),
            Spacer(1, 2),
            _section("Структура расходов по услугам (за месяц)"),
            _table(
                ["Услуга", "Себестоимость", "Наценка подрядчика", "Итого"],
                services,
                [38, 21, 23, 18],
                numeric=(1, 2, 3),
                total=True,
            ),
            _text(
                f"Плата за управление: {_money(fee)} ({margin_percent} % от поступлений). Скрытые комиссии отсутствуют.",
                8.4,
                False,
                MUTED,
            ),
            Spacer(1, 2),
            _section("Оплата взносов"),
            _text(
                f"Оплачено {paid_apartments} из {apartments_count} квартир. Не оплачено квартир: {unpaid}.",
                9,
                False,
                BODY,
            ),
            _ProgressBar(paid_apartments, apartments_count, content_width),
            Spacer(1, 2),
            _section("Планируемые и выполненные работы"),
            _table(
                ["Работа", "Дата", "Стоимость", "Статус"],
                work_rows,
                [42, 18, 18, 22],
                numeric=(2,),
                status_col=3,
            ),
            Spacer(1, 4),
            _Callout(
                "Персональные данные жильцов не раскрываются: по требованиям конфиденциальности "
                "приводится только обезличенная статистика оплаты.",
                content_width,
            ),
        ],
        badge="Финансовый отчёт",
        footer="Система «Ясный Дом» — финансовая прозрачность управления домом. Отчёт сформирован автоматически.",
    )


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
    _register_fonts()
    content_width = A4[0] - MARGIN_X * 2
    return _document(
        "Квитанция на оплату услуг",
        f"Расчётный период: {period} · сформирована {date.today():%d.%m.%Y}",
        [
            _KpiCard(
                [
                    ("Собственник", fio, False),
                    ("Адрес дома", house_address, False),
                    ("Квартира", f"№ {apartment_number}", True),
                ],
                content_width,
                value_size=10.5,
                weights=[36, 46, 18],
            ),
            Spacer(1, 2),
            _section("Услуги по дому"),
            _table(
                ["Услуга", "Периодичность", "Стоимость по дому"],
                [(n, p, _money(t)) for n, p, t in items] or [("Нет услуг", "", "")],
                [48, 25, 27],
                numeric=(2,),
            ),
            Spacer(1, 2),
            _section("Расчёт по квартире"),
            _table(
                ["Начисление", "Сумма"],
                [
                    ("Ежемесячный взнос", _money(monthly_fee)),
                    ("Оплачено за период", _money(paid_this_month)),
                    ("К доплате", _money(amount_due)),
                ],
                [70, 30],
                numeric=(1,),
                total=True,
            ),
            Spacer(1, 4),
            _KpiCard(
                [
                    (
                        "Казна дома (дефицит)" if treasury < 0 else "Казна дома",
                        _money(treasury),
                        BRAND_RED if treasury < 0 else BRAND_TEAL,
                    ),
                    ("Расчётный период", period, False),
                    ("Статус оплаты", "Оплачено полностью" if amount_due == 0 else f"К доплате {_money(amount_due)}", amount_due == 0),
                ],
                content_width,
                value_size=11,
                weights=[32, 32, 36],
            ),
        ],
        badge="Квитанция",
        footer="Система «Ясный Дом» — финансовая прозрачность управления домом. Квитанция сформирована автоматически.",
    )

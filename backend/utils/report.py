import io
import math
from datetime import date
from functools import lru_cache
from pathlib import Path
from xml.sax.saxutils import escape

from config import msk_today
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


CHART_PALETTE = [
    "#0d9488",
    "#7c3aed",
    "#2563eb",
    "#14b8a6",
    "#f59e0b",
    "#ec4899",
    "#6366f1",
]


def _draw_donut(canvas, cx, cy, outer_r, inner_r, segments, center_top="", center_bot=""):
    total = sum(v for _, v in segments if v > 0)
    if total <= 0:
        canvas.setFillColor(colors.HexColor("#e2e8f0"))
        canvas.circle(cx, cy, outer_r, stroke=0, fill=1)
        canvas.setFillColor(colors.white)
        canvas.circle(cx, cy, inner_r, stroke=0, fill=1)
        return

    start_deg = 90.0
    for idx, (_, val) in enumerate(segments):
        if val <= 0:
            continue
        sweep = 360.0 * (val / total)
        end_deg = start_deg - sweep
        color_hex = CHART_PALETTE[idx % len(CHART_PALETTE)]
        canvas.setFillColor(colors.HexColor(color_hex))

        steps = max(12, int(abs(sweep) / 4))
        p = canvas.beginPath()
        for s in range(steps + 1):
            ang = math.radians(start_deg - sweep * (s / steps))
            x = cx + outer_r * math.cos(ang)
            y = cy + outer_r * math.sin(ang)
            if s == 0:
                p.moveTo(x, y)
            else:
                p.lineTo(x, y)
        for s in range(steps, -1, -1):
            ang = math.radians(start_deg - sweep * (s / steps))
            x = cx + inner_r * math.cos(ang)
            y = cy + inner_r * math.sin(ang)
            p.lineTo(x, y)
        p.close()
        canvas.drawPath(p, stroke=0, fill=1)

        # Crisp white separator between slices
        if len(segments) > 1:
            ang = math.radians(start_deg)
            canvas.setStrokeColor(colors.white)
            canvas.setLineWidth(1.2)
            canvas.line(
                cx + inner_r * math.cos(ang),
                cy + inner_r * math.sin(ang),
                cx + outer_r * math.cos(ang),
                cy + outer_r * math.sin(ang),
            )
        start_deg = end_deg

    if center_top:
        canvas.setFont("AppBold", 8.8)
        canvas.setFillColor(colors.HexColor(INK))
        canvas.drawCentredString(cx, cy + 1.5, center_top)
    if center_bot:
        canvas.setFont("AppFont", 6.8)
        canvas.setFillColor(colors.HexColor(MUTED))
        canvas.drawCentredString(cx, cy - 8.5, center_bot)


class _AnalyticsRow(Flowable):
    """Side-by-side vector Donut Chart (left) + Horizontal Bar Chart (right)."""

    def __init__(self, donut_title, donut_segments, donut_center, bars_title, bars, width):
        super().__init__()
        self.donut_title = donut_title
        self.donut_segments = [(n, v) for n, v in donut_segments if v > 0]
        self.donut_center = donut_center
        self.bars_title = bars_title
        self.bars = bars
        self.width = width
        self.height = 148

    def draw(self):
        c = self.canv
        c.saveState()
        gap = 10
        card_w = (self.width - gap) / 2
        card_h = self.height

        # Left card: Donut Chart
        c.setFillColor(colors.HexColor(SURFACE))
        c.setStrokeColor(colors.HexColor(BORDER))
        c.setLineWidth(0.75)
        c.roundRect(0, 0, card_w, card_h, 7, stroke=1, fill=1)

        c.setFont("AppBold", 7.6)
        c.setFillColor(colors.HexColor(MUTED))
        c.drawString(12, card_h - 17, self.donut_title.upper())

        cx = 60
        cy = (card_h - 22) / 2 + 2
        _draw_donut(c, cx, cy, 44, 27, self.donut_segments, self.donut_center, "итого")

        # Legend on right side of left card
        total = sum(v for _, v in self.donut_segments) or 1
        lx = 116
        ly = card_h - 38
        for idx, (name, val) in enumerate(self.donut_segments[:5]):
            color_hex = CHART_PALETTE[idx % len(CHART_PALETTE)]
            pct = round(val / total * 100)
            c.setFillColor(colors.HexColor(color_hex))
            c.roundRect(lx, ly - 1, 7, 7, 1.5, stroke=0, fill=1)
            short = name if len(name) <= 18 else name[:17] + "…"
            c.setFont("AppFont", 7.6)
            c.setFillColor(colors.HexColor(BODY))
            c.drawString(lx + 11, ly, short)
            c.setFont("AppBold", 7.6)
            c.setFillColor(colors.HexColor(INK))
            c.drawRightString(card_w - 10, ly, f"{pct}%")
            ly -= 19

        # Right card: Horizontal Bar Chart
        rx = card_w + gap
        c.setFillColor(colors.HexColor(SURFACE))
        c.setStrokeColor(colors.HexColor(BORDER))
        c.setLineWidth(0.75)
        c.roundRect(rx, 0, card_w, card_h, 7, stroke=1, fill=1)

        c.setFont("AppBold", 7.6)
        c.setFillColor(colors.HexColor(MUTED))
        c.drawString(rx + 12, card_h - 17, self.bars_title.upper())

        max_val = max((v for _, v, _ in self.bars), default=1) or 1
        by = card_h - 37
        bar_max_w = card_w - 24
        for label, val, col in self.bars[:4]:
            c.setFont("AppFont", 7.6)
            c.setFillColor(colors.HexColor(BODY))
            c.drawString(rx + 12, by, label)
            c.setFont("AppBold", 7.6)
            c.setFillColor(colors.HexColor(INK))
            c.drawRightString(rx + card_w - 12, by, _money(val))

            track_y = by - 9
            c.setFillColor(colors.HexColor("#e4ecf3"))
            c.roundRect(rx + 12, track_y, bar_max_w, 5.5, 2.75, stroke=0, fill=1)
            if val > 0:
                fw = max(6.0, bar_max_w * (val / max_val))
                c.setFillColor(colors.HexColor(col))
                c.roundRect(rx + 12, track_y, min(fw, bar_max_w), 5.5, 2.75, stroke=0, fill=1)
            by -= 26

        c.restoreState()


class _ServicesVisualCard(Flowable):
    """Single full-width visual card with Donut Chart + breakdown bars for receipts."""

    def __init__(self, title, segments, total_label, width):
        super().__init__()
        self.title = title
        self.segments = [(n, v) for n, v in segments if v > 0]
        self.total_label = total_label
        self.width = width
        self.height = 132

    def draw(self):
        c = self.canv
        c.saveState()
        c.setFillColor(colors.HexColor(SURFACE))
        c.setStrokeColor(colors.HexColor(BORDER))
        c.setLineWidth(0.75)
        c.roundRect(0, 0, self.width, self.height, 7, stroke=1, fill=1)

        c.setFont("AppBold", 7.6)
        c.setFillColor(colors.HexColor(MUTED))
        c.drawString(14, self.height - 17, self.title.upper())

        cx = 72
        cy = (self.height - 20) / 2 + 2
        _draw_donut(c, cx, cy, 42, 26, self.segments, self.total_label, "по дому")

        total = sum(v for _, v in self.segments) or 1
        lx = 138
        bar_w = self.width - lx - 16
        ly = self.height - 36
        for idx, (name, val) in enumerate(self.segments[:4]):
            col = CHART_PALETTE[idx % len(CHART_PALETTE)]
            pct = round(val / total * 100)
            c.setFillColor(colors.HexColor(col))
            c.roundRect(lx, ly, 7, 7, 1.5, stroke=0, fill=1)
            c.setFont("AppFont", 8)
            c.setFillColor(colors.HexColor(BODY))
            c.drawString(lx + 11, ly + 0.5, name)
            c.setFont("AppBold", 8)
            c.setFillColor(colors.HexColor(INK))
            c.drawRightString(self.width - 16, ly + 0.5, f"{_money(val)} ({pct}%)")

            c.setFillColor(colors.HexColor("#e4ecf3"))
            c.roundRect(lx, ly - 8, bar_w, 4.5, 2.25, stroke=0, fill=1)
            c.setFillColor(colors.HexColor(col))
            c.roundRect(lx, ly - 8, max(5.0, bar_w * (val / total)), 4.5, 2.25, stroke=0, fill=1)
            ly -= 23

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
    net_month = max(0, income_total - expenses - fee)
    unpaid = max(0, apartments_count - paid_apartments)

    services = [(name, _money(c), _money(m), _money(c + m)) for name, c, m in items]
    services.append(("Итого", _money(cost), _money(extra), _money(expenses)))

    donut_segments = [(name, c + m) for name, c, m in items]
    if fee > 0:
        donut_segments.append(("Управление УК", fee))
    balance_bars = [
        ("Поступления за месяц", income_total, ACCENT_TEAL),
        ("Расходы по услугам", expenses, ACCENT_VIOLET),
        ("Плата за управление", fee, "#2563eb"),
        ("Остаток месяца в баланс", net_month, BRAND_TEAL),
    ]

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
                    ("Баланс дома", _money(max(0, treasury)), BRAND_TEAL),
                    ("Поступления за месяц", _money(income_total), False),
                    ("Расходы за месяц", _money(expenses), False),
                    ("Плата за управление", _money(fee), False),
                ],
                content_width,
            ),
            _AnalyticsRow(
                "Структура затрат",
                donut_segments,
                _money(expenses + fee),
                "Движение средств за месяц",
                balance_bars,
                content_width,
            ),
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
            _section("Оплата взносов"),
            _text(
                f"Оплачено {paid_apartments} из {apartments_count} квартир. Не оплачено квартир: {unpaid}.",
                9,
                False,
                BODY,
            ),
            _ProgressBar(paid_apartments, apartments_count, content_width),
            _section("Планируемые и выполненные работы"),
            _table(
                ["Работа", "Дата", "Стоимость", "Статус"],
                work_rows,
                [42, 18, 18, 22],
                numeric=(2,),
                status_col=3,
            ),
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
    services_total = sum(t for _, _, t in items)
    blocks = [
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
        _section("Услуги по дому"),
        _table(
            ["Услуга", "Периодичность", "Стоимость по дому"],
            [(n, p, _money(t)) for n, p, t in items] or [("Нет услуг", "", "")],
            [48, 25, 27],
            numeric=(2,),
        ),
    ]
    if items and services_total > 0:
        blocks.append(
            _ServicesVisualCard(
                "Распределение расходов по услугам дома",
                [(n, t) for n, _, t in items],
                _money(services_total),
                content_width,
            )
        )
    blocks.extend([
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
        _ProgressBar(min(paid_this_month, monthly_fee), monthly_fee, content_width),
        _KpiCard(
            [
                ("Баланс дома", _money(max(0, treasury)), BRAND_TEAL),
                ("Расчётный период", period, False),
                ("Статус оплаты", "Оплачено полностью" if amount_due == 0 else f"К доплате {_money(amount_due)}", amount_due == 0),
            ],
            content_width,
            value_size=11,
            weights=[32, 32, 36],
        ),
        _Callout(
            "Квитанция сформирована автоматически в системе «Ясный Дом». Все поступления зачисляются "
            "на единый баланс дома и расходуются прозрачно в соответствии со сметой услуг и планом работ.",
            content_width,
        ),
    ])
    return _document(
        "Квитанция на оплату услуг",
        f"Расчётный период: {period} · сформирована {msk_today():%d.%m.%Y}",
        blocks,
        badge="Квитанция",
        footer="Система «Ясный Дом» — финансовая прозрачность управления домом. Квитанция сформирована автоматически.",
    )

"""PDF and Excel generation using ReportLab and openpyxl."""
from __future__ import annotations

import io
from typing import Any, Dict, List

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle,
)

NAVY = colors.HexColor("#0B1F3A")
TEAL = colors.HexColor("#0F9D8F")
LIGHT = colors.HexColor("#EAF4F3")


def _fmt(value: Any) -> str:
    if value is None:
        return "—"
    if isinstance(value, float):
        return f"{value:,.2f}"
    return str(value)


def _styles():
    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle(name="MCWPTitle", parent=styles["Title"], textColor=NAVY, fontSize=20, spaceAfter=6))
    styles.add(ParagraphStyle(name="MCWPSub", parent=styles["Normal"], textColor=TEAL, fontSize=10, spaceAfter=12))
    styles.add(ParagraphStyle(name="MCWPBody", parent=styles["Normal"], fontSize=9, leading=13, alignment=TA_LEFT))
    styles.add(ParagraphStyle(name="MCWPHead", parent=styles["Normal"], fontSize=11, textColor=NAVY, spaceBefore=10, spaceAfter=4))
    styles.add(ParagraphStyle(name="MCWPSmall", parent=styles["Normal"], fontSize=7.5, leading=10))
    return styles


def _table(data: List[List[Any]], widths: List[float], small=False) -> Table:
    body = [[Paragraph(str(c), _styles()["MCWPSmall" if small else "MCWPBody"]) for c in row] for row in data]
    table = Table(body, colWidths=widths, repeatRows=1)
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), NAVY),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, LIGHT]),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#B8C6D1")),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ("TOPPADDING", (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
    ]))
    return table


def generate_pdf(report: Dict[str, Any]) -> bytes:
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer, pagesize=A4, leftMargin=16 * mm, rightMargin=16 * mm,
        topMargin=16 * mm, bottomMargin=16 * mm,
        title="MCWP Experiment Budget Report", author="MolecularLab Cost & Workflow Planner",
    )
    styles = _styles()
    story = []
    story.append(Paragraph("MolecularLab Cost &amp; Workflow Planner", styles["MCWPTitle"]))
    story.append(Paragraph(report.get("title", "Experiment Planning Report"), styles["MCWPSub"]))

    for label, value in report.get("metadata", []):
        story.append(Paragraph(f"<b>{label}:</b> {_fmt(value)}", styles["MCWPBody"]))
    story.append(Spacer(1, 6))

    overview = report.get("overview")
    if overview:
        story.append(Paragraph("1. Experiment Overview", styles["MCWPHead"]))
        story.append(Paragraph(str(overview), styles["MCWPBody"]))

    items = report.get("items") or []
    if items:
        story.append(Paragraph("2. Reagents, Kits and Consumables", styles["MCWPHead"]))
        rows = [["Item", "Manufacturer", "Cat. No.", "Qty", "Pack", "USD", "TZS"]]
        for item in items:
            rows.append([
                item.get("name", "—"), item.get("manufacturer") or "—",
                item.get("catalogue_number") or "—", _fmt(item.get("quantity_required") or item.get("required")),
                _fmt(item.get("packs_required") or item.get("pack_size")),
                _fmt(item.get("line_cost_usd") or item.get("estimated_cost_usd")),
                _fmt(item.get("line_cost_tzs")),
            ])
        story.append(_table(rows, [58 * mm, 27 * mm, 22 * mm, 16 * mm, 16 * mm, 18 * mm, 21 * mm], small=True))

    costs = report.get("costs") or {}
    if costs:
        story.append(Paragraph("3. Financial Summary", styles["MCWPHead"]))
        rows = [["Description", "USD", "TZS"]]
        for label in ("subtotal", "shipping", "other", "total"):
            if label in costs:
                tzs_key = f"{label}_tzs"
                rows.append([label.capitalize(), _fmt(costs.get(label)), _fmt(costs.get(tzs_key))])
        rows.append(["Cost per sample", _fmt(costs.get("cost_per_sample_usd")), _fmt(costs.get("cost_per_sample_tzs"))])
        story.append(_table(rows, [80 * mm, 40 * mm, 46 * mm]))
        story.append(Paragraph(
            f"Exchange rate: 1 USD = {_fmt(costs.get('exchange_rate'))} TZS "
            f"(date: {_fmt(costs.get('exchange_rate_date'))}). "
            "Original purchase currencies are retained; saved budgets are not altered when rates change.",
            styles["MCWPBody"],
        ))

    warnings = report.get("warnings") or []
    if warnings:
        story.append(Paragraph("4. Verification Notes and Warnings", styles["MCWPHead"]))
        for warning in warnings:
            message = warning.get("message") if isinstance(warning, dict) else str(warning)
            story.append(Paragraph(f"• {message}", styles["MCWPBody"]))

    story.append(Spacer(1, 10))
    story.append(Paragraph(
        "Generated by MCWP. Prices are manually entered estimates and are not verified supplier quotations. "
        "Confirm all specifications and quotations beforeprocurement.",
        styles["MCWPSmall"],
    ))
    doc.build(story)
    return buffer.getvalue()


def generate_excel(report: Dict[str, Any]) -> bytes:
    workbook = Workbook()
    header_fill = PatternFill("solid", fgColor="0B1F3A")
    header_font = Font(color="FFFFFF", bold=True)

    def style_header(ws, row=1):
        for cell in ws[row]:
            cell.fill = header_fill
            cell.font = header_font
            cell.alignment = Alignment(wrap_text=True, vertical="top")

    def autosize(ws):
        for column_cells in ws.columns:
            max_length = max((len(str(c.value or "")) for c in column_cells), default=8)
            ws.column_dimensions[get_column_letter(column_cells[0].column)].width = min(max(max_length + 2, 10), 55)

    summary = workbook.active
    summary.title = "Summary"
    summary.append(["MCWP Report", report.get("title", "Experiment Report")])
    summary.append([])
    for label, value in report.get("metadata", []):
        summary.append([label, value])
    summary.append([])
    summary.append(["Overview", report.get("overview", "")])
    costs = report.get("costs") or {}
    if costs:
        summary.append([])
        summary.append(["Financial summary", "USD", "TZS"])
        for key in ("subtotal", "shipping", "other", "total"):
            if key in costs:
                summary.append([key.capitalize(), costs.get(key), costs.get(f"{key}_tzs")])
        summary.append(["Cost per sample", costs.get("cost_per_sample_usd"), costs.get("cost_per_sample_tzs")])
        summary.append(["Exchange rate", costs.get("exchange_rate"), f"date {costs.get('exchange_rate_date')}"])

    materials = workbook.create_sheet("Materials")
    materials.append(["Item", "Manufacturer", "Catalogue No.", "Quantity", "Pack size", "Packs",
                      "Unit cost USD", "Line cost USD", "Line cost TZS", "Source"])
    for item in report.get("items") or []:
        materials.append([
            item.get("name"), item.get("manufacturer"), item.get("catalogue_number"),
            item.get("quantity_required") or item.get("required"), item.get("pack_size"),
            item.get("packs_required"), item.get("unit_cost_usd"),
            item.get("line_cost_usd") or item.get("estimated_cost_usd"),
            item.get("line_cost_tzs"), item.get("source"),
        ])

    warnings_ws = workbook.create_sheet("Verification Notes")
    warnings_ws.append(["Severity", "Field", "Message"])
    for warning in report.get("warnings") or []:
        if isinstance(warning, dict):
            warnings_ws.append([warning.get("severity"), warning.get("field"), warning.get("message")])
        else:
            warnings_ws.append(["info", "", str(warning)])

    for ws in workbook.worksheets:
        style_header(ws)
        autosize(ws)
        ws.freeze_panes = "A2"

    buffer = io.BytesIO()
    workbook.save(buffer)
    return buffer.getvalue()

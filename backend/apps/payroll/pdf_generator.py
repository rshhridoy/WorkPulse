import calendar
from pathlib import Path
from django.conf import settings
from reportlab.lib import colors
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.units import inch
from reportlab.pdfgen import canvas


def generate_payslip_pdf(payslip) -> str:
    """
    Generates a clean, executive PDF payslip using ReportLab and returns the file path.
    """
    payslip_dir = Path(settings.PAYSLIP_DIR)
    payslip_dir.mkdir(parents=True, exist_ok=True)

    filename = f"payslip_{payslip.employee_id}_{payslip.year}_{payslip.month:02d}.pdf"
    file_path = payslip_dir / filename

    c = canvas.Canvas(str(file_path), pagesize=LETTER)
    width, height = LETTER

    # Header bar
    c.setFillColor(colors.HexColor("#0F172A"))
    c.rect(0, height - 1.15 * inch, width, 1.15 * inch, stroke=0, fill=1)

    c.setFillColor(colors.white)
    c.setFont("Helvetica-Bold", 20)
    c.drawString(0.75 * inch, height - 0.65 * inch, "WorkPulse")
    c.setFont("Helvetica", 10)
    c.setFillColor(colors.HexColor("#94A3B8"))
    c.drawString(0.75 * inch, height - 0.88 * inch, "HR, Leave & Payroll Statement")

    month_label = f"{calendar.month_name[payslip.month]} {payslip.year}"
    c.setFillColor(colors.white)
    c.setFont("Helvetica-Bold", 12)
    c.drawRightString(width - 0.75 * inch, height - 0.62 * inch, f"PAYSLIP — {month_label.upper()}")
    c.setFont("Helvetica", 9)
    c.setFillColor(colors.HexColor("#CBD5E1"))
    c.drawRightString(width - 0.75 * inch, height - 0.85 * inch, f"Status: {payslip.status}")

    # Employee Details section
    y = height - 1.7 * inch
    c.setFillColor(colors.HexColor("#0F172A"))
    c.setFont("Helvetica-Bold", 11)
    c.drawString(0.75 * inch, y, "Employee Information")
    c.setStrokeColor(colors.HexColor("#E2E8F0"))
    c.line(0.75 * inch, y - 6, width - 0.75 * inch, y - 6)

    y -= 26
    emp = payslip.employee
    dept_name = emp.department.name if emp.department else "Unassigned"
    details_left = [
        ("Full Name", emp.full_name),
        ("Email", emp.email),
        ("Role", emp.role.title()),
    ]
    details_right = [
        ("Department", dept_name),
        ("Pay Period", month_label),
        ("Employee ID", str(emp.id)[:8].upper()),
    ]

    for (k1, v1), (k2, v2) in zip(details_left, details_right):
        c.setFont("Helvetica", 9)
        c.setFillColor(colors.HexColor("#64748B"))
        c.drawString(0.75 * inch, y, f"{k1}:")
        c.drawString(4.35 * inch, y, f"{k2}:")

        c.setFont("Helvetica-Bold", 9.5)
        c.setFillColor(colors.HexColor("#0F172A"))
        c.drawString(1.75 * inch, y, str(v1))
        c.drawString(5.35 * inch, y, str(v2))
        y -= 20

    # Compensation Breakdown table
    y -= 22
    c.setFont("Helvetica-Bold", 11)
    c.setFillColor(colors.HexColor("#0F172A"))
    c.drawString(0.75 * inch, y, "Earnings & Deductions")
    y -= 14

    # Table Header
    c.setFillColor(colors.HexColor("#F8FAFC"))
    c.rect(0.75 * inch, y - 22, width - 1.5 * inch, 24, stroke=1, fill=1)
    c.setFillColor(colors.HexColor("#475569"))
    c.setFont("Helvetica-Bold", 9.5)
    c.drawString(0.95 * inch, y - 14, "Component")
    c.drawString(4.2 * inch, y - 14, "Type")
    c.drawRightString(width - 0.95 * inch, y - 14, "Amount (BDT)")
    y -= 22

    rows = [
        ("Base Monthly Salary", "Earning", f"BDT {payslip.base_salary:,.2f}", "#0F172A"),
        ("Allowances (Housing & Transport)", "Earning", f"BDT {payslip.allowances:,.2f}", "#059669"),
        (
            "Unpaid Leave / Absence Deduction",
            "Deduction",
            f"-BDT {payslip.unpaid_leave_deduction:,.2f}",
            "#DC2626",
        ),
    ]

    for label, kind, amount, color_hex in rows:
        y -= 28
        c.setStrokeColor(colors.HexColor("#E2E8F0"))
        c.line(0.75 * inch, y, width - 0.75 * inch, y)
        c.setFont("Helvetica", 10)
        c.setFillColor(colors.HexColor("#1E293B"))
        c.drawString(0.95 * inch, y + 9, label)
        c.setFillColor(colors.HexColor("#64748B"))
        c.drawString(4.2 * inch, y + 9, kind)
        c.setFont("Helvetica-Bold", 10)
        c.setFillColor(colors.HexColor(color_hex))
        c.drawRightString(width - 0.95 * inch, y + 9, amount)

    # Net Salary summary card
    y -= 58
    c.setFillColor(colors.HexColor("#EEF2FF"))
    c.setStrokeColor(colors.HexColor("#C7D2FE"))
    c.roundRect(0.75 * inch, y, width - 1.5 * inch, 48, 6, stroke=1, fill=1)
    c.setFillColor(colors.HexColor("#312E81"))
    c.setFont("Helvetica-Bold", 12)
    c.drawString(0.95 * inch, y + 18, "NET PAYABLE SALARY")
    c.setFont("Helvetica-Bold", 16)
    c.drawRightString(width - 0.95 * inch, y + 16, f"BDT {payslip.net_salary:,.2f}")

    # Footer
    generated_str = (
        payslip.generated_at.strftime("%Y-%m-%d %H:%M UTC")
        if payslip.generated_at
        else "Pending"
    )
    c.setFont("Helvetica", 8.5)
    c.setFillColor(colors.HexColor("#94A3B8"))
    c.drawString(
        0.75 * inch,
        0.75 * inch,
        f"Generated electronically by WorkPulse Payroll Engine on {generated_str}.",
    )
    c.drawRightString(width - 0.75 * inch, 0.75 * inch, f"Ref: {payslip.id}")

    c.showPage()
    c.save()

    return str(file_path)

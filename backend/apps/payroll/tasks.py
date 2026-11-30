import calendar
from datetime import date
from decimal import Decimal, ROUND_HALF_UP
from celery import shared_task
from django.utils import timezone

from apps.accounts.models import User
from apps.attendance.models import AttendanceLog
from apps.leaves.models import LeaveRequest
from apps.notifications.services import push_notification
from apps.payroll.models import Payslip
from apps.payroll.pdf_generator import generate_payslip_pdf


def _count_weekdays_in_month(year: int, month: int) -> int:
    _, num_days = calendar.monthrange(year, month)
    return sum(1 for d in range(1, num_days + 1) if date(year, month, d).weekday() < 5)


def _count_unpaid_leave_days(employee: User, year: int, month: int) -> Decimal:
    _, num_days = calendar.monthrange(year, month)
    month_start = date(year, month, 1)
    month_end = date(year, month, num_days)

    unpaid_leaves = LeaveRequest.objects.filter(
        employee=employee,
        leave_type=LeaveRequest.LeaveType.UNPAID,
        status=LeaveRequest.Status.APPROVED,
        start_date__lte=month_end,
        end_date__gte=month_start,
    )

    total_days = Decimal("0.0")
    for lr in unpaid_leaves:
        overlap_start = max(lr.start_date, month_start)
        overlap_end = min(lr.end_date, month_end)
        if overlap_end >= overlap_start:
            total_days += Decimal((overlap_end - overlap_start).days + 1)

    # Also account for HALF_DAY logs as 0.5 day adjustment if applicable
    half_days = AttendanceLog.objects.filter(
        employee=employee,
        date__year=year,
        date__month=month,
        status=AttendanceLog.Status.HALF_DAY,
    ).count()
    total_days += Decimal(half_days) * Decimal("0.5")

    return total_days


@shared_task(bind=True)
def generate_monthly_payroll_task(
    self,
    month: int,
    year: int,
    triggered_by_id: str | None = None,
    allowance_rate: str = "0.10",
) -> dict:
    """
    Async Celery batch job:
    Loops through all active employees, computes allowances & unpaid leave deductions,
    creates/updates Payslip rows, generates ReportLab PDF files, and pushes WebSocket events.
    """
    working_days = max(1, _count_weekdays_in_month(year, month))
    rate = Decimal(str(allowance_rate))
    active_employees = User.objects.filter(is_active=True).select_related("department")

    generated_count = 0
    total_payout = Decimal("0.00")
    month_name = calendar.month_name[month]

    for employee in active_employees:
        base_salary = employee.base_salary or Decimal("0.00")
        allowances = (base_salary * rate).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

        unpaid_days = _count_unpaid_leave_days(employee, year, month)
        daily_rate = base_salary / Decimal(working_days)
        deduction = (daily_rate * unpaid_days).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        net_salary = max(Decimal("0.00"), (base_salary + allowances - deduction).quantize(Decimal("0.01")))

        payslip, _ = Payslip.objects.update_or_create(
            employee=employee,
            month=month,
            year=year,
            defaults={
                "base_salary": base_salary,
                "allowances": allowances,
                "unpaid_leave_deduction": deduction,
                "net_salary": net_salary,
                "status": Payslip.Status.GENERATED,
                "generated_at": timezone.now(),
            },
        )

        pdf_path = generate_payslip_pdf(payslip)
        payslip.pdf_file_path = pdf_path
        payslip.save(update_fields=["pdf_file_path"])

        generated_count += 1
        total_payout += net_salary

        # Notify employee that their payslip is ready (skip duplicate for triggering admin below)
        if str(employee.id) != str(triggered_by_id):
            push_notification(
                recipient=employee,
                title="Payslip Ready",
                message=f"Your {month_name} {year} payslip (BDT {net_salary:,.2f} net) is ready to download.",
                event_type="payslip.ready",
                payload={
                    "payslip_id": str(payslip.id),
                    "month": month,
                    "year": year,
                    "net_salary": str(net_salary),
                },
            )

    # Notify triggering Admin that batch completed (triggers PayrollBatchModal SVG checkmark)
    if triggered_by_id:
        admin_user = User.objects.filter(id=triggered_by_id).first()
        if admin_user:
            push_notification(
                recipient=admin_user,
                title="Payroll Batch Completed",
                message=(
                    f"Generated {generated_count} payslip(s) for {month_name} {year} "
                    f"totalling BDT {total_payout:,.2f}."
                ),
                event_type="payroll.completed",
                payload={
                    "task_id": str(self.request.id or ""),
                    "month": month,
                    "year": year,
                    "generated_count": generated_count,
                    "total_payout": str(total_payout),
                },
            )

    return {
        "month": month,
        "year": year,
        "generated_count": generated_count,
        "total_payout": str(total_payout),
    }

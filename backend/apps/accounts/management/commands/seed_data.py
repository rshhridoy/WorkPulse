from datetime import date, datetime, time, timedelta
from decimal import Decimal
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from apps.accounts.models import Department, User
from apps.attendance.models import AttendanceLog
from apps.leaves.models import LeaveBalance, LeaveRequest
from apps.notifications.models import Notification
from apps.payroll.models import Payslip
from apps.payroll.pdf_generator import generate_payslip_pdf


def _get_or_create_user(email: str, password: str, is_superuser: bool = False, **fields) -> User:
    existing = User.objects.filter(email=email).first()
    if existing:
        return existing
    if is_superuser:
        return User.objects.create_superuser(email=email, password=password, **fields)
    return User.objects.create_user(email=email, password=password, **fields)


class Command(BaseCommand):
    help = "Seeds WorkPulse with realistic demo departments, users, attendance, leaves, and payslips."

    @transaction.atomic
    def handle(self, *args, **options):
        if User.objects.filter(email="admin@workpulse.io").exists() and Payslip.objects.exists():
            self.stdout.write(self.style.SUCCESS("Seed data already present. Skipping."))
            return

        # Departments
        eng, _ = Department.objects.get_or_create(name="Engineering")
        product, _ = Department.objects.get_or_create(name="Product & Design")
        people, _ = Department.objects.get_or_create(name="People & Finance")

        # Users
        admin = _get_or_create_user(
            email="admin@workpulse.io",
            password="password123",
            is_superuser=True,
            full_name="Elena Rostova",
            role=User.Role.ADMIN,
            department=people,
            base_salary=Decimal("12500.00"),
            joined_at=date(2023, 1, 15),
        )
        eng_mgr = _get_or_create_user(
            email="manager@workpulse.io",
            password="password123",
            full_name="Marcus Vance",
            role=User.Role.MANAGER,
            department=eng,
            manager=admin,
            base_salary=Decimal("10800.00"),
            joined_at=date(2023, 4, 1),
        )
        prod_mgr = _get_or_create_user(
            email="claire@workpulse.io",
            password="password123",
            full_name="Claire Bennett",
            role=User.Role.MANAGER,
            department=product,
            manager=admin,
            base_salary=Decimal("10200.00"),
            joined_at=date(2023, 6, 12),
        )

        emp1 = _get_or_create_user(
            email="employee@workpulse.io",
            password="password123",
            full_name="Alex Rivera",
            role=User.Role.EMPLOYEE,
            department=eng,
            manager=eng_mgr,
            base_salary=Decimal("8200.00"),
            joined_at=date(2024, 2, 10),
        )
        emp2 = _get_or_create_user(
            email="priya@workpulse.io",
            password="password123",
            full_name="Priya Nair",
            role=User.Role.EMPLOYEE,
            department=eng,
            manager=eng_mgr,
            base_salary=Decimal("8600.00"),
            joined_at=date(2024, 5, 18),
        )
        emp3 = _get_or_create_user(
            email="david@workpulse.io",
            password="password123",
            full_name="David Kim",
            role=User.Role.EMPLOYEE,
            department=product,
            manager=prod_mgr,
            base_salary=Decimal("7800.00"),
            joined_at=date(2024, 8, 5),
        )

        people.head = admin
        people.save(update_fields=["head"])
        eng.head = eng_mgr
        eng.save(update_fields=["head"])
        product.head = prod_mgr
        product.save(update_fields=["head"])

        all_users = [admin, eng_mgr, prod_mgr, emp1, emp2, emp3]
        today = timezone.localdate()
        current_year = today.year
        tz = timezone.get_current_timezone()

        # Leave Balances
        for idx, user in enumerate(all_users):
            LeaveBalance.objects.get_or_create(
                employee=user,
                year=current_year,
                defaults={
                    "annual_remaining": 18 - (idx % 4),
                    "sick_remaining": 10 - (idx % 2),
                    "casual_remaining": 7 - (idx % 3),
                },
            )

        # Past weekdays of Attendance Logs (excluding today so demo users can test Check-In live!)
        for offset in range(1, 20):
            day = today - timedelta(days=offset)
            if day.weekday() >= 5:
                continue
            for idx, user in enumerate(all_users):
                is_late = (offset + idx) % 6 == 0
                is_half = (offset + idx) % 13 == 0
                ci_time = time(9, 48) if is_late else time(8, 45 + (idx * 2))
                co_time = time(12, 30) if is_half else time(17, 30 + (idx * 4))
                ci_dt = timezone.make_aware(datetime.combine(day, ci_time), tz)
                co_dt = timezone.make_aware(datetime.combine(day, co_time), tz)
                total_mins = int((co_dt - ci_dt).total_seconds() // 60)
                status = (
                    AttendanceLog.Status.HALF_DAY
                    if is_half
                    else (AttendanceLog.Status.LATE if is_late else AttendanceLog.Status.PRESENT)
                )
                AttendanceLog.objects.get_or_create(
                    employee=user,
                    date=day,
                    defaults={
                        "check_in": ci_dt,
                        "check_out": co_dt,
                        "status": status,
                        "total_minutes": total_mins,
                    },
                )

        # Sample Leave Requests
        LeaveRequest.objects.get_or_create(
            employee=emp1,
            leave_type=LeaveRequest.LeaveType.ANNUAL,
            start_date=today + timedelta(days=5),
            end_date=today + timedelta(days=7),
            defaults={
                "days_count": 3,
                "reason": "Family winter getaway — handing off sprint tasks to Priya.",
                "status": LeaveRequest.Status.PENDING,
            },
        )
        LeaveRequest.objects.get_or_create(
            employee=emp2,
            leave_type=LeaveRequest.LeaveType.SICK,
            start_date=today + timedelta(days=2),
            end_date=today + timedelta(days=3),
            defaults={
                "days_count": 2,
                "reason": "Scheduled dental surgery and recovery day.",
                "status": LeaveRequest.Status.PENDING,
            },
        )
        LeaveRequest.objects.get_or_create(
            employee=emp3,
            leave_type=LeaveRequest.LeaveType.CASUAL,
            start_date=today - timedelta(days=10),
            end_date=today - timedelta(days=9),
            defaults={
                "days_count": 2,
                "reason": "Personal errands and home relocation.",
                "status": LeaveRequest.Status.APPROVED,
                "reviewed_by": prod_mgr,
                "review_note": "Approved. Enjoy the move!",
            },
        )

        # Previous month Payslips (GENERATED / PAID)
        prev_month = today.month - 1 if today.month > 1 else 12
        prev_year = current_year if today.month > 1 else current_year - 1
        for user in all_users:
            allowances = (user.base_salary * Decimal("0.10")).quantize(Decimal("0.01"))
            net = user.base_salary + allowances
            ps, _ = Payslip.objects.get_or_create(
                employee=user,
                month=prev_month,
                year=prev_year,
                defaults={
                    "base_salary": user.base_salary,
                    "allowances": allowances,
                    "unpaid_leave_deduction": Decimal("0.00"),
                    "net_salary": net,
                    "status": Payslip.Status.PAID,
                    "generated_at": timezone.now() - timedelta(days=20),
                },
            )
            if not ps.pdf_file_path:
                ps.pdf_file_path = generate_payslip_pdf(ps)
                ps.save(update_fields=["pdf_file_path"])

        # Seed Notifications
        Notification.objects.get_or_create(
            recipient=eng_mgr,
            title="New Leave Request",
            defaults={"message": "Alex Rivera requested 3 day(s) of Annual leave."},
        )
        Notification.objects.get_or_create(
            recipient=emp1,
            title="Payslip Ready",
            defaults={"message": "Your previous month payslip is ready to download."},
        )
        Notification.objects.get_or_create(
            recipient=admin,
            title="Welcome to WorkPulse",
            defaults={
                "message": "All departments, employee records, and previous payroll cycles are synced."
            },
        )

        self.stdout.write(
            self.style.SUCCESS(
                "Seeded WorkPulse demo data! Accounts (password: password123): "
                "admin@workpulse.io, manager@workpulse.io, employee@workpulse.io"
            )
        )

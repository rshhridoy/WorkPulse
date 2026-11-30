from datetime import date
from decimal import Decimal
import pytest

from apps.leaves.models import LeaveRequest
from apps.payroll.models import Payslip


@pytest.mark.django_db
class TestPayrollAndPDF:
    def test_admin_batch_payroll_deducts_unpaid_leave_and_generates_secure_pdf(
        self, admin_client, employee_client, other_employee_client, employee_user
    ):
        # Approved 2-day unpaid leave in November 2026
        LeaveRequest.objects.create(
            employee=employee_user,
            leave_type=LeaveRequest.LeaveType.UNPAID,
            start_date=date(2026, 11, 10),
            end_date=date(2026, 11, 11),
            days_count=2,
            reason="Unpaid personal trip",
            status=LeaveRequest.Status.APPROVED,
        )

        resp = admin_client.post(
            "/api/payroll/generate/",
            {"month": 11, "year": 2026},
            format="json",
        )
        assert resp.status_code == 202
        assert resp.data["status"] == "QUEUED"

        payslip = Payslip.objects.get(employee=employee_user, month=11, year=2026)
        assert payslip.status == Payslip.Status.GENERATED
        assert payslip.unpaid_leave_deduction > Decimal("0.00")
        assert payslip.net_salary == (
            payslip.base_salary + payslip.allowances - payslip.unpaid_leave_deduction
        )

        # Owner can download PDF
        owner_dl = employee_client.get(f"/api/payroll/{payslip.id}/download/")
        assert owner_dl.status_code == 200
        assert owner_dl["Content-Type"] == "application/pdf"
        content = b"".join(owner_dl.streaming_content)
        assert content.startswith(b"%PDF")

        # Admin can download PDF
        admin_dl = admin_client.get(f"/api/payroll/{payslip.id}/download/")
        assert admin_dl.status_code == 200

        # Another employee cannot download someone else's payslip
        other_dl = other_employee_client.get(f"/api/payroll/{payslip.id}/download/")
        assert other_dl.status_code == 403

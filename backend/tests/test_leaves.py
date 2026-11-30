from datetime import date
import pytest
from apps.leaves.models import LeaveBalance, LeaveRequest
from apps.notifications.models import Notification


@pytest.mark.django_db
class TestLeavesWorkflow:
    def test_submit_leave_notifies_manager_and_manager_approval_deducts_balance(
        self, employee_client, manager_client, employee_user, manager_user
    ):
        resp = employee_client.post(
            "/api/leaves/",
            {
                "leave_type": "ANNUAL",
                "start_date": "2026-12-01",
                "end_date": "2026-12-03",
                "reason": "Winter vacation",
            },
            format="json",
        )
        assert resp.status_code == 201
        assert resp.data["days_count"] == 3
        leave_id = resp.data["id"]

        # Manager receives live notification
        assert Notification.objects.filter(recipient=manager_user, title="New Leave Request").exists()

        # Overlapping request is rejected
        overlap_resp = employee_client.post(
            "/api/leaves/",
            {
                "leave_type": "CASUAL",
                "start_date": "2026-12-02",
                "end_date": "2026-12-04",
                "reason": "Overlap test",
            },
            format="json",
        )
        assert overlap_resp.status_code == 400

        # Employee cannot approve their own leave
        self_review = employee_client.patch(
            f"/api/leaves/{leave_id}/review/",
            {"status": "APPROVED"},
            format="json",
        )
        assert self_review.status_code == 403

        # Manager approves direct report leave
        approve_resp = manager_client.patch(
            f"/api/leaves/{leave_id}/review/",
            {"status": "APPROVED", "review_note": "Have a great break"},
            format="json",
        )
        assert approve_resp.status_code == 200
        assert approve_resp.data["status"] == "APPROVED"

        balance = LeaveBalance.objects.get(employee=employee_user, year=2026)
        assert balance.annual_remaining == 15  # 18 - 3

        # Re-reviewing an already approved request fails
        second_review = manager_client.patch(
            f"/api/leaves/{leave_id}/review/",
            {"status": "REJECTED"},
            format="json",
        )
        assert second_review.status_code == 400

    def test_manager_cannot_approve_own_leave_or_other_team_leave(
        self, manager_client, manager_user, other_employee
    ):
        own_leave = LeaveRequest.objects.create(
            employee=manager_user,
            leave_type=LeaveRequest.LeaveType.ANNUAL,
            start_date=date(2026, 12, 8),
            end_date=date(2026, 12, 9),
            days_count=2,
            reason="Manager self-approval attempt",
        )
        other_team_leave = LeaveRequest.objects.create(
            employee=other_employee,
            leave_type=LeaveRequest.LeaveType.SICK,
            start_date=date(2026, 12, 10),
            end_date=date(2026, 12, 10),
            days_count=1,
            reason="Not a direct report",
        )
        # Manager cannot approve own leave
        self_resp = manager_client.patch(
            f"/api/leaves/{own_leave.id}/review/",
            {"status": "APPROVED"},
            format="json",
        )
        assert self_resp.status_code == 403

        # Manager cannot review non-direct-report
        other_resp = manager_client.patch(
            f"/api/leaves/{other_team_leave.id}/review/",
            {"status": "APPROVED"},
            format="json",
        )
        assert other_resp.status_code == 403

    def test_insufficient_balance_rejected(self, employee_client, employee_user):
        LeaveBalance.objects.create(
            employee=employee_user,
            year=2026,
            annual_remaining=1,
            sick_remaining=10,
            casual_remaining=7,
        )
        resp = employee_client.post(
            "/api/leaves/",
            {
                "leave_type": "ANNUAL",
                "start_date": "2026-12-15",
                "end_date": "2026-12-18",
                "reason": "Too many days",
            },
            format="json",
        )
        assert resp.status_code == 400

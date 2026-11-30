from datetime import datetime, timezone as dt_timezone
from unittest.mock import patch
import pytest


@pytest.mark.django_db
class TestAttendance:
    def test_check_in_before_cutoff_is_present_and_checkout_computes_minutes(self, employee_client):
        morning = datetime(2026, 11, 18, 9, 10, 0, tzinfo=dt_timezone.utc)
        evening = datetime(2026, 11, 18, 17, 40, 0, tzinfo=dt_timezone.utc)

        with patch("apps.attendance.views.timezone.now", return_value=morning):
            ci_resp = employee_client.post("/api/attendance/check-in/")
        assert ci_resp.status_code == 201
        assert ci_resp.data["status"] == "PRESENT"

        # Duplicate check-in same day fails
        with patch("apps.attendance.views.timezone.now", return_value=morning):
            dup_resp = employee_client.post("/api/attendance/check-in/")
        assert dup_resp.status_code == 400

        with patch("apps.attendance.views.timezone.now", return_value=evening):
            co_resp = employee_client.post("/api/attendance/check-out/")
        assert co_resp.status_code == 200
        assert co_resp.data["total_minutes"] == 510
        assert co_resp.data["status"] == "PRESENT"

    def test_check_in_after_930_is_flagged_late(self, employee_client):
        late_time = datetime(2026, 11, 19, 9, 45, 0, tzinfo=dt_timezone.utc)
        with patch("apps.attendance.views.timezone.now", return_value=late_time):
            resp = employee_client.post("/api/attendance/check-in/")
        assert resp.status_code == 201
        assert resp.data["status"] == "LATE"

    def test_short_shift_marks_half_day(self, employee_client):
        morning = datetime(2026, 11, 20, 9, 0, 0, tzinfo=dt_timezone.utc)
        midday = datetime(2026, 11, 20, 11, 30, 0, tzinfo=dt_timezone.utc)

        with patch("apps.attendance.views.timezone.now", return_value=morning):
            employee_client.post("/api/attendance/check-in/")
        with patch("apps.attendance.views.timezone.now", return_value=midday):
            resp = employee_client.post("/api/attendance/check-out/")

        assert resp.status_code == 200
        assert resp.data["total_minutes"] == 150
        assert resp.data["status"] == "HALF_DAY"

    def test_monthly_summary_returns_calendar_heatmap(self, employee_client):
        morning = datetime(2026, 11, 10, 9, 5, 0, tzinfo=dt_timezone.utc)
        with patch("apps.attendance.views.timezone.now", return_value=morning):
            employee_client.post("/api/attendance/check-in/")

        resp = employee_client.get("/api/attendance/summary/?month=11&year=2026")
        assert resp.status_code == 200
        assert resp.data["month"] == 11
        assert resp.data["year"] == 2026
        assert len(resp.data["days"]) == 30
        assert resp.data["stats"]["present_days"] == 1

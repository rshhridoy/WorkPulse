import pytest
from rest_framework.test import APIClient


@pytest.mark.django_db
class TestAuthAndRBAC:
    def test_login_and_refresh_tokens(self, employee_user):
        client = APIClient()
        resp = client.post(
            "/api/auth/login/",
            {"email": employee_user.email, "password": "password123"},
            format="json",
        )
        assert resp.status_code == 200
        assert "access" in resp.data
        assert "refresh" in resp.data
        assert resp.data["user"]["role"] == "EMPLOYEE"

        refresh_resp = client.post(
            "/api/auth/refresh/",
            {"refresh": resp.data["refresh"]},
            format="json",
        )
        assert refresh_resp.status_code == 200
        assert "access" in refresh_resp.data

    def test_employee_cannot_trigger_payroll_generate_or_run(self, employee_client):
        r1 = employee_client.post(
            "/api/payroll/generate/", {"month": 11, "year": 2026}, format="json"
        )
        r2 = employee_client.post(
            "/api/payroll/run/", {"month": 11, "year": 2026}, format="json"
        )
        assert r1.status_code == 403
        assert r2.status_code == 403

    def test_manager_cannot_trigger_payroll(self, manager_client):
        resp = manager_client.post(
            "/api/payroll/generate/", {"month": 11, "year": 2026}, format="json"
        )
        assert resp.status_code == 403

    def test_only_admin_can_create_directory_employees(self, employee_client, admin_client):
        payload = {
            "email": "newbie@test.io",
            "full_name": "New Hire",
            "role": "EMPLOYEE",
            "base_salary": "5000.00",
        }
        assert employee_client.post("/api/directory/employees/", payload, format="json").status_code == 403
        assert admin_client.post("/api/directory/employees/", payload, format="json").status_code == 201

    def test_register_new_user_returns_tokens_and_rejects_duplicate_email(self):
        client = APIClient()
        payload = {
            "full_name": "Jordan Lee",
            "email": "jordan@workpulse.io",
            "password": "securepassword123",
            "role": "EMPLOYEE",
        }
        resp = client.post("/api/auth/register/", payload, format="json")
        assert resp.status_code == 201
        assert "access" in resp.data
        assert "refresh" in resp.data
        assert resp.data["user"]["email"] == "jordan@workpulse.io"

        dup = client.post("/api/auth/register/", payload, format="json")
        assert dup.status_code == 400

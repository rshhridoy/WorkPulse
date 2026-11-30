from decimal import Decimal
import pytest
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from apps.accounts.models import Department, User


@pytest.fixture(autouse=True)
def test_settings(settings, tmp_path):
    settings.CELERY_TASK_ALWAYS_EAGER = True
    settings.CELERY_TASK_EAGER_PROPAGATES = True
    settings.CHANNEL_LAYERS = {
        "default": {"BACKEND": "channels.layers.InMemoryChannelLayer"}
    }
    settings.PAYSLIP_DIR = tmp_path / "payslips"
    return settings


@pytest.fixture
def department(db):
    return Department.objects.create(name="Engineering")


@pytest.fixture
def admin_user(db, department):
    return User.objects.create_superuser(
        email="admin@test.io",
        password="password123",
        full_name="Admin User",
        role=User.Role.ADMIN,
        department=department,
        base_salary=Decimal("12000.00"),
    )


@pytest.fixture
def manager_user(db, department, admin_user):
    return User.objects.create_user(
        email="manager@test.io",
        password="password123",
        full_name="Manager User",
        role=User.Role.MANAGER,
        department=department,
        manager=admin_user,
        base_salary=Decimal("9500.00"),
    )


@pytest.fixture
def employee_user(db, department, manager_user):
    return User.objects.create_user(
        email="employee@test.io",
        password="password123",
        full_name="Employee One",
        role=User.Role.EMPLOYEE,
        department=department,
        manager=manager_user,
        base_salary=Decimal("6000.00"),
    )


@pytest.fixture
def other_employee(db, department, admin_user):
    return User.objects.create_user(
        email="other@test.io",
        password="password123",
        full_name="Employee Two",
        role=User.Role.EMPLOYEE,
        department=department,
        manager=admin_user,
        base_salary=Decimal("5500.00"),
    )


def auth_client_for(user: User) -> APIClient:
    client = APIClient()
    refresh = RefreshToken.for_user(user)
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {refresh.access_token}")
    return client


@pytest.fixture
def admin_client(admin_user):
    return auth_client_for(admin_user)


@pytest.fixture
def manager_client(manager_user):
    return auth_client_for(manager_user)


@pytest.fixture
def employee_client(employee_user):
    return auth_client_for(employee_user)


@pytest.fixture
def other_employee_client(other_employee):
    return auth_client_for(other_employee)

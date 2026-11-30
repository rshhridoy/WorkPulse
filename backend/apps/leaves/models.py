import uuid
from django.conf import settings
from django.db import models


class LeaveBalance(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    employee = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="leave_balances",
    )
    year = models.PositiveIntegerField()
    annual_remaining = models.PositiveIntegerField(default=18)
    sick_remaining = models.PositiveIntegerField(default=10)
    casual_remaining = models.PositiveIntegerField(default=7)

    class Meta:
        db_table = "leave_balances"
        ordering = ["-year"]
        constraints = [
            models.UniqueConstraint(
                fields=["employee", "year"],
                name="unique_employee_leave_balance_year",
            )
        ]

    def __str__(self) -> str:
        return f"{self.employee.full_name} ({self.year})"

    @staticmethod
    def field_for_type(leave_type: str) -> str | None:
        mapping = {
            LeaveRequest.LeaveType.ANNUAL: "annual_remaining",
            LeaveRequest.LeaveType.SICK: "sick_remaining",
            LeaveRequest.LeaveType.CASUAL: "casual_remaining",
        }
        return mapping.get(leave_type)


class LeaveRequest(models.Model):
    class LeaveType(models.TextChoices):
        ANNUAL = "ANNUAL", "Annual"
        SICK = "SICK", "Sick"
        CASUAL = "CASUAL", "Casual"
        UNPAID = "UNPAID", "Unpaid"

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        APPROVED = "APPROVED", "Approved"
        REJECTED = "REJECTED", "Rejected"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    employee = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="leave_requests",
    )
    leave_type = models.CharField(max_length=20, choices=LeaveType.choices)
    start_date = models.DateField()
    end_date = models.DateField()
    days_count = models.PositiveIntegerField()
    reason = models.TextField()
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
        db_index=True,
    )
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="reviewed_leaves",
    )
    review_note = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "leave_requests"
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.employee.full_name} - {self.leave_type} ({self.status})"

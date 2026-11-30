import uuid
from decimal import Decimal
from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class Payslip(models.Model):
    class Status(models.TextChoices):
        DRAFT = "DRAFT", "Draft"
        GENERATED = "GENERATED", "Generated"
        PAID = "PAID", "Paid"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    employee = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="payslips",
    )
    month = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(12)]
    )
    year = models.PositiveIntegerField()
    base_salary = models.DecimalField(max_digits=12, decimal_places=2)
    allowances = models.DecimalField(
        max_digits=12, decimal_places=2, default=Decimal("0.00")
    )
    unpaid_leave_deduction = models.DecimalField(
        max_digits=12, decimal_places=2, default=Decimal("0.00")
    )
    net_salary = models.DecimalField(max_digits=12, decimal_places=2)
    pdf_file_path = models.CharField(max_length=500, blank=True, default="")
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.DRAFT,
        db_index=True,
    )
    generated_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "payslips"
        ordering = ["-year", "-month", "employee__full_name"]
        constraints = [
            models.UniqueConstraint(
                fields=["employee", "month", "year"],
                name="unique_employee_payslip_month_year",
            )
        ]

    def __str__(self) -> str:
        return f"{self.employee.full_name} - {self.year}/{self.month:02d} ({self.status})"

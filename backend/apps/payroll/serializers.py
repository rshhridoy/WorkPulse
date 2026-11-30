from rest_framework import serializers
from apps.payroll.models import Payslip


class PayslipSerializer(serializers.ModelSerializer):
    employee_name = serializers.CharField(source="employee.full_name", read_only=True)
    employee_email = serializers.EmailField(source="employee.email", read_only=True)
    department_name = serializers.CharField(
        source="employee.department.name", read_only=True, default=None
    )

    class Meta:
        model = Payslip
        fields = [
            "id",
            "employee",
            "employee_name",
            "employee_email",
            "department_name",
            "month",
            "year",
            "base_salary",
            "allowances",
            "unpaid_leave_deduction",
            "net_salary",
            "pdf_file_path",
            "status",
            "generated_at",
        ]
        read_only_fields = fields


class PayrollGenerateSerializer(serializers.Serializer):
    month = serializers.IntegerField(min_value=1, max_value=12)
    year = serializers.IntegerField(min_value=2020, max_value=2100)
    allowance_rate = serializers.DecimalField(
        max_digits=4, decimal_places=2, required=False, default="0.10"
    )

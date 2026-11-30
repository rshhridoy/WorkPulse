from rest_framework import serializers
from apps.attendance.models import AttendanceLog


class AttendanceLogSerializer(serializers.ModelSerializer):
    employee_name = serializers.CharField(source="employee.full_name", read_only=True)
    employee_email = serializers.EmailField(source="employee.email", read_only=True)
    department_name = serializers.CharField(
        source="employee.department.name", read_only=True, default=None
    )

    class Meta:
        model = AttendanceLog
        fields = [
            "id",
            "employee",
            "employee_name",
            "employee_email",
            "department_name",
            "date",
            "check_in",
            "check_out",
            "status",
            "total_minutes",
        ]
        read_only_fields = fields

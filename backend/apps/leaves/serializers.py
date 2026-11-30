from rest_framework import serializers
from apps.leaves.models import LeaveBalance, LeaveRequest


class LeaveBalanceSerializer(serializers.ModelSerializer):
    employee_name = serializers.CharField(source="employee.full_name", read_only=True)

    class Meta:
        model = LeaveBalance
        fields = [
            "id",
            "employee",
            "employee_name",
            "year",
            "annual_remaining",
            "sick_remaining",
            "casual_remaining",
        ]
        read_only_fields = fields


class LeaveRequestSerializer(serializers.ModelSerializer):
    employee_name = serializers.CharField(source="employee.full_name", read_only=True)
    employee_email = serializers.EmailField(source="employee.email", read_only=True)
    department_name = serializers.CharField(
        source="employee.department.name", read_only=True, default=None
    )
    reviewed_by_name = serializers.CharField(
        source="reviewed_by.full_name", read_only=True, default=None
    )

    class Meta:
        model = LeaveRequest
        fields = [
            "id",
            "employee",
            "employee_name",
            "employee_email",
            "department_name",
            "leave_type",
            "start_date",
            "end_date",
            "days_count",
            "reason",
            "status",
            "reviewed_by",
            "reviewed_by_name",
            "review_note",
            "created_at",
        ]
        read_only_fields = [
            "id",
            "employee",
            "days_count",
            "status",
            "reviewed_by",
            "review_note",
            "created_at",
        ]

    def validate(self, attrs):
        start_date = attrs["start_date"]
        end_date = attrs["end_date"]
        leave_type = attrs["leave_type"]
        user = self.context["request"].user

        if end_date < start_date:
            raise serializers.ValidationError(
                {"end_date": "End date cannot be earlier than start date."}
            )

        days_count = (end_date - start_date).days + 1
        if days_count > 60:
            raise serializers.ValidationError(
                {"end_date": "A single leave request cannot exceed 60 days."}
            )

        # Check overlapping PENDING or APPROVED leaves for this employee
        overlapping = LeaveRequest.objects.filter(
            employee=user,
            status__in=[LeaveRequest.Status.PENDING, LeaveRequest.Status.APPROVED],
            start_date__lte=end_date,
            end_date__gte=start_date,
        ).exists()
        if overlapping:
            raise serializers.ValidationError(
                {"start_date": "This leave request overlaps with an existing pending or approved leave."}
            )

        # Check remaining balance for paid leave types
        balance_field = LeaveBalance.field_for_type(leave_type)
        if balance_field:
            balance, _ = LeaveBalance.objects.get_or_create(
                employee=user,
                year=start_date.year,
                defaults={"annual_remaining": 18, "sick_remaining": 10, "casual_remaining": 7},
            )
            available = getattr(balance, balance_field)
            if days_count > available:
                raise serializers.ValidationError(
                    {
                        "leave_type": (
                            f"Insufficient {leave_type.lower()} leave balance. "
                            f"Requested {days_count} day(s), remaining {available} day(s)."
                        )
                    }
                )

        attrs["days_count"] = days_count
        return attrs


class LeaveReviewSerializer(serializers.Serializer):
    status = serializers.ChoiceField(
        choices=[LeaveRequest.Status.APPROVED, LeaveRequest.Status.REJECTED]
    )
    review_note = serializers.CharField(required=False, allow_blank=True, default="")

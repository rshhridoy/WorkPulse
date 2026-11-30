from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import User
from apps.accounts.permissions import IsManagerOrAdmin
from apps.leaves.models import LeaveBalance, LeaveRequest
from apps.leaves.serializers import (
    LeaveBalanceSerializer,
    LeaveRequestSerializer,
    LeaveReviewSerializer,
)
from apps.notifications.services import push_notification


class LeaveListCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user: User = request.user
        qs = LeaveRequest.objects.select_related(
            "employee", "employee__department", "reviewed_by"
        )

        scope = request.query_params.get("scope", "all")
        if user.role == User.Role.ADMIN:
            if scope == "mine":
                qs = qs.filter(employee=user)
        elif user.role == User.Role.MANAGER:
            if scope == "mine":
                qs = qs.filter(employee=user)
            elif scope == "team":
                qs = qs.filter(employee__manager=user)
            else:
                qs = qs.filter(Q(employee=user) | Q(employee__manager=user))
        else:
            qs = qs.filter(employee=user)

        status_filter = request.query_params.get("status")
        if status_filter:
            qs = qs.filter(status=status_filter)

        leave_type = request.query_params.get("leave_type")
        if leave_type:
            qs = qs.filter(leave_type=leave_type)

        serializer = LeaveRequestSerializer(qs, many=True)
        return Response(serializer.data)

    def post(self, request):
        serializer = LeaveRequestSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        leave = serializer.save(employee=request.user)

        # Notify employee's manager (or active admins if no manager assigned)
        recipients = []
        if request.user.manager and request.user.manager.is_active:
            recipients = [request.user.manager]
        else:
            recipients = list(
                User.objects.filter(role=User.Role.ADMIN, is_active=True).exclude(id=request.user.id)
            )

        for recipient in recipients:
            push_notification(
                recipient=recipient,
                title="New Leave Request",
                message=(
                    f"{request.user.full_name} requested {leave.days_count} day(s) of "
                    f"{leave.leave_type.title()} leave ({leave.start_date} to {leave.end_date})."
                ),
                event_type="leave.submitted",
                payload={
                    "leave_id": str(leave.id),
                    "employee_name": request.user.full_name,
                    "leave_type": leave.leave_type,
                    "status": leave.status,
                },
            )

        return Response(LeaveRequestSerializer(leave).data, status=status.HTTP_201_CREATED)


class LeaveBalanceView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        year = int(request.query_params.get("year", timezone.localdate().year))
        target_user = request.user
        employee_id = request.query_params.get("employee_id")

        if employee_id and str(request.user.id) != employee_id:
            if request.user.role == User.Role.ADMIN:
                target_user = get_object_or_404(User, id=employee_id)
            elif request.user.role == User.Role.MANAGER:
                target_user = get_object_or_404(User, id=employee_id, manager=request.user)
            else:
                return Response(
                    {"detail": "You can only view your own leave balance."},
                    status=status.HTTP_403_FORBIDDEN,
                )

        balance, _ = LeaveBalance.objects.get_or_create(
            employee=target_user,
            year=year,
            defaults={"annual_remaining": 18, "sick_remaining": 10, "casual_remaining": 7},
        )
        return Response(LeaveBalanceSerializer(balance).data)


class LeaveReviewView(APIView):
    permission_classes = [IsManagerOrAdmin]

    def patch(self, request, pk):
        serializer = LeaveReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        new_status = serializer.validated_data["status"]
        review_note = serializer.validated_data.get("review_note", "")

        with transaction.atomic():
            leave = get_object_or_404(
                LeaveRequest.objects.select_for_update().select_related("employee"),
                pk=pk,
            )

            # Prevent self-approval under any role
            if leave.employee_id == request.user.id:
                return Response(
                    {"detail": "You cannot review or approve your own leave request."},
                    status=status.HTTP_403_FORBIDDEN,
                )

            # Managers may only review direct reports
            if (
                request.user.role == User.Role.MANAGER
                and leave.employee.manager_id != request.user.id
            ):
                return Response(
                    {"detail": "Managers can only review leave requests from their direct reports."},
                    status=status.HTTP_403_FORBIDDEN,
                )

            if leave.status != LeaveRequest.Status.PENDING:
                return Response(
                    {"detail": f"Leave request is already {leave.status}."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if new_status == LeaveRequest.Status.APPROVED:
                balance_field = LeaveBalance.field_for_type(leave.leave_type)
                if balance_field:
                    balance, _ = LeaveBalance.objects.select_for_update().get_or_create(
                        employee=leave.employee,
                        year=leave.start_date.year,
                        defaults={
                            "annual_remaining": 18,
                            "sick_remaining": 10,
                            "casual_remaining": 7,
                        },
                    )
                    remaining = getattr(balance, balance_field)
                    if remaining < leave.days_count:
                        return Response(
                            {
                                "detail": (
                                    f"Insufficient {leave.leave_type.lower()} balance "
                                    f"({remaining} remaining, {leave.days_count} required)."
                                )
                            },
                            status=status.HTTP_400_BAD_REQUEST,
                        )
                    setattr(balance, balance_field, remaining - leave.days_count)
                    balance.save(update_fields=[balance_field])

            leave.status = new_status
            leave.reviewed_by = request.user
            leave.review_note = review_note
            leave.save(update_fields=["status", "reviewed_by", "review_note"])

            employee = leave.employee
            leave_id = str(leave.id)
            leave_type = leave.leave_type
            start_date = leave.start_date
            end_date = leave.end_date
            reviewer_name = request.user.full_name

            def _notify_employee():
                push_notification(
                    recipient=employee,
                    title=f"Leave Request {new_status.title()}",
                    message=(
                        f"Your {leave_type.title()} leave ({start_date} to {end_date}) "
                        f"was {new_status.lower()} by {reviewer_name}."
                    ),
                    event_type="leave.reviewed",
                    payload={
                        "leave_id": leave_id,
                        "status": new_status,
                        "reviewed_by": reviewer_name,
                        "review_note": review_note,
                    },
                )

            transaction.on_commit(_notify_employee)

        leave.refresh_from_db()
        return Response(LeaveRequestSerializer(leave).data, status=status.HTTP_200_OK)

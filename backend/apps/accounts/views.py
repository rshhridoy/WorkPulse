from datetime import timedelta
from decimal import Decimal
from django.db.models import Sum
from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from apps.accounts.models import Department, User
from apps.accounts.permissions import IsAdmin
from apps.accounts.serializers import (
    CustomTokenObtainPairSerializer,
    DepartmentSerializer,
    RegisterSerializer,
    UserAdminWriteSerializer,
    UserSerializer,
)
from apps.attendance.models import AttendanceLog
from apps.leaves.models import LeaveBalance, LeaveRequest
from apps.payroll.models import Payslip


class LoginView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        refresh = CustomTokenObtainPairSerializer.get_token(user)
        return Response(
            {
                "refresh": str(refresh),
                "access": str(refresh.access_token),
                "user": UserSerializer(user).data,
            },
            status=status.HTTP_201_CREATED,
        )


class RefreshView(TokenRefreshView):
    pass


class MeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        serializer = UserSerializer(request.user, context={"request": request})
        return Response(serializer.data)


class DashboardSummaryView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user: User = request.user
        today = timezone.localdate()
        current_year = today.year
        current_month = today.month

        active_users = User.objects.filter(is_active=True)
        if user.role == User.Role.ADMIN:
            scoped_users = active_users
            pending_leaves_qs = LeaveRequest.objects.filter(status=LeaveRequest.Status.PENDING)
            attendance_today_qs = AttendanceLog.objects.filter(date=today)
            payroll_qs = Payslip.objects.filter(year=current_year, month=current_month)
        elif user.role == User.Role.MANAGER:
            scoped_users = active_users.filter(manager=user)
            pending_leaves_qs = LeaveRequest.objects.filter(
                employee__manager=user, status=LeaveRequest.Status.PENDING
            )
            attendance_today_qs = AttendanceLog.objects.filter(
                employee__manager=user, date=today
            )
            payroll_qs = Payslip.objects.filter(employee=user, year=current_year)
        else:
            scoped_users = active_users.filter(id=user.id)
            pending_leaves_qs = LeaveRequest.objects.filter(
                employee=user, status=LeaveRequest.Status.PENDING
            )
            attendance_today_qs = AttendanceLog.objects.filter(employee=user, date=today)
            payroll_qs = Payslip.objects.filter(employee=user, year=current_year)

        balance, _ = LeaveBalance.objects.get_or_create(
            employee=user,
            year=current_year,
            defaults={"annual_remaining": 18, "sick_remaining": 10, "casual_remaining": 7},
        )
        today_log = AttendanceLog.objects.filter(employee=user, date=today).first()
        monthly_payroll_total = payroll_qs.aggregate(total=Sum("net_salary"))["total"] or Decimal("0.00")

        # Attendance trend for last 7 days
        trend = []
        for offset in range(6, -1, -1):
            day = today - timedelta(days=offset)
            day_logs = AttendanceLog.objects.filter(date=day)
            if user.role == User.Role.MANAGER:
                day_logs = day_logs.filter(employee__manager=user)
            elif user.role == User.Role.EMPLOYEE:
                day_logs = day_logs.filter(employee=user)
            trend.append(
                {
                    "date": day.isoformat(),
                    "label": day.strftime("%a"),
                    "present": day_logs.filter(status=AttendanceLog.Status.PRESENT).count(),
                    "late": day_logs.filter(status=AttendanceLog.Status.LATE).count(),
                    "half_day": day_logs.filter(status=AttendanceLog.Status.HALF_DAY).count(),
                }
            )

        return Response(
            {
                "role": user.role,
                "kpis": {
                    "headcount": scoped_users.count(),
                    "present_today": attendance_today_qs.count(),
                    "late_today": attendance_today_qs.filter(status=AttendanceLog.Status.LATE).count(),
                    "pending_leaves": pending_leaves_qs.count(),
                    "monthly_payroll_total": float(monthly_payroll_total),
                    "annual_leave_remaining": balance.annual_remaining,
                    "sick_leave_remaining": balance.sick_remaining,
                    "casual_leave_remaining": balance.casual_remaining,
                },
                "today_attendance": (
                    {
                        "id": str(today_log.id),
                        "check_in": today_log.check_in.isoformat(),
                        "check_out": today_log.check_out.isoformat() if today_log.check_out else None,
                        "status": today_log.status,
                        "total_minutes": today_log.total_minutes,
                    }
                    if today_log
                    else None
                ),
                "attendance_trend": trend,
            },
            status=status.HTTP_200_OK,
        )


class EmployeeViewSet(viewsets.ModelViewSet):
    queryset = User.objects.select_related("department", "manager").all()
    search_fields = ["full_name", "email", "department__name", "role"]
    filterset_fields = ["role", "department", "is_active"]
    ordering_fields = ["full_name", "joined_at", "role"]

    def get_permissions(self):
        if self.action in ("create", "update", "partial_update", "destroy"):
            return [IsAdmin()]
        return [permissions.IsAuthenticated()]

    def get_serializer_class(self):
        if self.action in ("create", "update", "partial_update"):
            return UserAdminWriteSerializer
        return UserSerializer


class DepartmentViewSet(viewsets.ModelViewSet):
    queryset = Department.objects.select_related("head").all()
    serializer_class = DepartmentSerializer
    search_fields = ["name"]

    def get_permissions(self):
        if self.action in ("create", "update", "partial_update", "destroy"):
            return [IsAdmin()]
        return [permissions.IsAuthenticated()]

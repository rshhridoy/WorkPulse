import calendar
from datetime import date, time
from django.conf import settings
from django.db.models import Q
from django.utils import timezone
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import User
from apps.attendance.models import AttendanceLog
from apps.attendance.serializers import AttendanceLogSerializer


class AttendanceListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user: User = request.user
        qs = AttendanceLog.objects.select_related("employee", "employee__department")

        if user.role == User.Role.ADMIN:
            pass
        elif user.role == User.Role.MANAGER:
            qs = qs.filter(Q(employee=user) | Q(employee__manager=user))
        else:
            qs = qs.filter(employee=user)

        month = request.query_params.get("month")
        year = request.query_params.get("year")
        employee_id = request.query_params.get("employee")
        status_filter = request.query_params.get("status")

        if year:
            qs = qs.filter(date__year=int(year))
        if month:
            qs = qs.filter(date__month=int(month))
        if employee_id:
            qs = qs.filter(employee_id=employee_id)
        if status_filter:
            qs = qs.filter(status=status_filter)

        serializer = AttendanceLogSerializer(qs[:100], many=True)
        return Response(serializer.data)


class CheckInView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        now = timezone.localtime(timezone.now())
        today = now.date()

        if AttendanceLog.objects.filter(employee=request.user, date=today).exists():
            return Response(
                {"detail": "You have already checked in today."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        late_cutoff = time(
            getattr(settings, "ATTENDANCE_LATE_HOUR", 9),
            getattr(settings, "ATTENDANCE_LATE_MINUTE", 30),
        )
        log_status = (
            AttendanceLog.Status.LATE
            if now.time() > late_cutoff
            else AttendanceLog.Status.PRESENT
        )

        log = AttendanceLog.objects.create(
            employee=request.user,
            date=today,
            check_in=now,
            status=log_status,
            total_minutes=0,
        )
        return Response(AttendanceLogSerializer(log).data, status=status.HTTP_201_CREATED)


class CheckOutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        now = timezone.localtime(timezone.now())
        today = now.date()

        log = AttendanceLog.objects.filter(employee=request.user, date=today).first()
        if not log:
            return Response(
                {"detail": "No check-in record found for today."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if log.check_out is not None:
            return Response(
                {"detail": "You have already checked out today."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        elapsed_seconds = max(0, (now - log.check_in).total_seconds())
        total_minutes = int(elapsed_seconds // 60)

        half_day_threshold = getattr(settings, "ATTENDANCE_HALF_DAY_MINUTES", 240)
        if total_minutes < half_day_threshold and log.status == AttendanceLog.Status.PRESENT:
            log.status = AttendanceLog.Status.HALF_DAY

        log.check_out = now
        log.total_minutes = total_minutes
        log.save(update_fields=["check_out", "total_minutes", "status"])

        return Response(AttendanceLogSerializer(log).data, status=status.HTTP_200_OK)


class AttendanceSummaryView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        today = timezone.localdate()
        try:
            month = int(request.query_params.get("month", today.month))
            year = int(request.query_params.get("year", today.year))
            if not (1 <= month <= 12):
                raise ValueError("Invalid month")
        except ValueError:
            return Response(
                {"detail": "Invalid month or year query parameter."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        target_user = request.user
        requested_emp_id = request.query_params.get("employee_id")
        if requested_emp_id and str(request.user.id) != requested_emp_id:
            if request.user.role == User.Role.ADMIN:
                target_user = User.objects.filter(id=requested_emp_id).first() or request.user
            elif request.user.role == User.Role.MANAGER:
                candidate = User.objects.filter(id=requested_emp_id, manager=request.user).first()
                if not candidate:
                    return Response(
                        {"detail": "You can only view attendance summaries for your direct reports."},
                        status=status.HTTP_403_FORBIDDEN,
                    )
                target_user = candidate
            else:
                return Response(
                    {"detail": "Employees can only view their own attendance summary."},
                    status=status.HTTP_403_FORBIDDEN,
                )

        logs = AttendanceLog.objects.filter(
            employee=target_user, date__year=year, date__month=month
        )
        log_by_day = {log.date.day: log for log in logs}

        _, num_days = calendar.monthrange(year, month)
        days_data = []
        present_days = 0
        late_days = 0
        half_days = 0
        total_minutes_sum = 0

        for day_num in range(1, num_days + 1):
            current_date = date(year, month, day_num)
            is_weekend = current_date.weekday() >= 5
            log = log_by_day.get(day_num)
            if log:
                if log.status == AttendanceLog.Status.PRESENT:
                    present_days += 1
                elif log.status == AttendanceLog.Status.LATE:
                    late_days += 1
                elif log.status == AttendanceLog.Status.HALF_DAY:
                    half_days += 1
                total_minutes_sum += log.total_minutes

            days_data.append(
                {
                    "date": current_date.isoformat(),
                    "day": day_num,
                    "weekday": current_date.weekday(),
                    "is_weekend": is_weekend,
                    "status": log.status if log else ("WEEKEND" if is_weekend else "ABSENT"),
                    "check_in": log.check_in.isoformat() if log else None,
                    "check_out": log.check_out.isoformat() if (log and log.check_out) else None,
                    "total_minutes": log.total_minutes if log else 0,
                }
            )

        today_log = AttendanceLog.objects.filter(employee=request.user, date=today).first()
        logged_count = present_days + late_days + half_days

        return Response(
            {
                "employee_id": str(target_user.id),
                "employee_name": target_user.full_name,
                "month": month,
                "year": year,
                "stats": {
                    "present_days": present_days,
                    "late_days": late_days,
                    "half_days": half_days,
                    "logged_days": logged_count,
                    "total_minutes": total_minutes_sum,
                    "total_hours": round(total_minutes_sum / 60, 1),
                    "average_minutes": round(total_minutes_sum / logged_count) if logged_count else 0,
                },
                "today": AttendanceLogSerializer(today_log).data if today_log else None,
                "days": days_data,
            }
        )

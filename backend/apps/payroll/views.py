import calendar
from pathlib import Path
from django.conf import settings
from django.http import FileResponse
from django.shortcuts import get_object_or_404
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import User
from apps.accounts.permissions import IsAdmin, IsOwnerOrAdmin
from apps.notifications.services import push_notification
from apps.payroll.models import Payslip
from apps.payroll.pdf_generator import generate_payslip_pdf
from apps.payroll.serializers import PayrollGenerateSerializer, PayslipSerializer
from apps.payroll.tasks import generate_monthly_payroll_task


class PayslipListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user: User = request.user
        qs = Payslip.objects.select_related("employee", "employee__department")

        if user.role != User.Role.ADMIN:
            qs = qs.filter(employee=user)

        month = request.query_params.get("month")
        year = request.query_params.get("year")
        status_filter = request.query_params.get("status")

        if month:
            qs = qs.filter(month=int(month))
        if year:
            qs = qs.filter(year=int(year))
        if status_filter:
            qs = qs.filter(status=status_filter)

        return Response(PayslipSerializer(qs, many=True).data)


class PayrollGenerateView(APIView):
    permission_classes = [IsAdmin]

    def post(self, request):
        serializer = PayrollGenerateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        month = serializer.validated_data["month"]
        year = serializer.validated_data["year"]
        allowance_rate = str(serializer.validated_data.get("allowance_rate", "0.10"))

        task = generate_monthly_payroll_task.delay(
            month=month,
            year=year,
            triggered_by_id=str(request.user.id),
            allowance_rate=allowance_rate,
        )

        is_eager = getattr(settings, "CELERY_TASK_ALWAYS_EAGER", False)
        eager_summary = None
        if is_eager and task.successful():
            result = task.result or {}
            eager_summary = (
                f"Generated {result.get('generated_count', 0)} payslip(s) for "
                f"{calendar.month_name[month]} {year} totalling BDT {result.get('total_payout', '0.00')}."
            )

        return Response(
            {
                "task_id": str(task.id),
                "month": month,
                "year": year,
                "status": "QUEUED",
                "completed": is_eager,
                "summary": eager_summary,
                "message": f"Payroll generation queued for {calendar.month_name[month]} {year}.",
            },
            status=status.HTTP_202_ACCEPTED,
        )


class PayslipDownloadView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsOwnerOrAdmin]

    def get(self, request, pk):
        payslip = get_object_or_404(
            Payslip.objects.select_related("employee", "employee__department"),
            pk=pk,
        )
        self.check_object_permissions(request, payslip)

        pdf_path = Path(payslip.pdf_file_path) if payslip.pdf_file_path else None
        if not pdf_path or not pdf_path.exists():
            generated_path = generate_payslip_pdf(payslip)
            payslip.pdf_file_path = generated_path
            payslip.save(update_fields=["pdf_file_path"])
            pdf_path = Path(generated_path)

        filename = f"WorkPulse_Payslip_{payslip.year}_{payslip.month:02d}_{payslip.employee.full_name.replace(' ', '_')}.pdf"
        return FileResponse(
            open(pdf_path, "rb"),
            content_type="application/pdf",
            as_attachment=True,
            filename=filename,
        )


class PayslipMarkPaidView(APIView):
    permission_classes = [IsAdmin]

    def patch(self, request, pk):
        payslip = get_object_or_404(Payslip.objects.select_related("employee"), pk=pk)
        payslip.status = Payslip.Status.PAID
        payslip.save(update_fields=["status"])

        push_notification(
            recipient=payslip.employee,
            title="Salary Disbursed",
            message=(
                f"Your {calendar.month_name[payslip.month]} {payslip.year} salary "
                f"(BDT {payslip.net_salary:,.2f}) has been marked as Paid."
            ),
            event_type="payslip.paid",
            payload={"payslip_id": str(payslip.id), "status": payslip.status},
        )
        return Response(PayslipSerializer(payslip).data, status=status.HTTP_200_OK)

from django.urls import path
from apps.payroll.views import (
    PayrollGenerateView,
    PayslipDownloadView,
    PayslipListView,
    PayslipMarkPaidView,
)

urlpatterns = [
    path("", PayslipListView.as_view(), name="payroll-list"),
    path("generate/", PayrollGenerateView.as_view(), name="payroll-generate"),
    path("run/", PayrollGenerateView.as_view(), name="payroll-run"),
    path("<uuid:pk>/download/", PayslipDownloadView.as_view(), name="payroll-download"),
    path("<uuid:pk>/mark-paid/", PayslipMarkPaidView.as_view(), name="payroll-mark-paid"),
]

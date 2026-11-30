from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path


def health_check(request):
    return JsonResponse({"status": "ok", "service": "workpulse-backend"})


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", health_check, name="health-check"),
    path("api/auth/", include("apps.accounts.auth_urls")),
    path("api/directory/", include("apps.accounts.directory_urls")),
    path("api/attendance/", include("apps.attendance.urls")),
    path("api/leaves/", include("apps.leaves.urls")),
    path("api/payroll/", include("apps.payroll.urls")),
    path("api/notifications/", include("apps.notifications.urls")),
]

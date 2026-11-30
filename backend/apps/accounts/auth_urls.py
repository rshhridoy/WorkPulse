from django.urls import path
from apps.accounts.views import DashboardSummaryView, LoginView, MeView, RefreshView

urlpatterns = [
    path("login/", LoginView.as_view(), name="auth-login"),
    path("refresh/", RefreshView.as_view(), name="auth-refresh"),
    path("me/", MeView.as_view(), name="auth-me"),
    path("dashboard/", DashboardSummaryView.as_view(), name="auth-dashboard"),
]

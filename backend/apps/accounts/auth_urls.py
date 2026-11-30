from django.urls import path
from apps.accounts.views import DashboardSummaryView, LoginView, MeView, RefreshView, RegisterView

urlpatterns = [
    path("login/", LoginView.as_view(), name="auth-login"),
    path("register/", RegisterView.as_view(), name="auth-register"),
    path("refresh/", RefreshView.as_view(), name="auth-refresh"),
    path("me/", MeView.as_view(), name="auth-me"),
    path("dashboard/", DashboardSummaryView.as_view(), name="auth-dashboard"),
]

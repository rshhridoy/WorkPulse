from django.urls import path
from apps.leaves.views import LeaveBalanceView, LeaveListCreateView, LeaveReviewView

urlpatterns = [
    path("", LeaveListCreateView.as_view(), name="leave-list-create"),
    path("balances/", LeaveBalanceView.as_view(), name="leave-balances"),
    path("<uuid:pk>/review/", LeaveReviewView.as_view(), name="leave-review"),
]

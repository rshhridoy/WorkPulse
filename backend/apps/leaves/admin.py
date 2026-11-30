from django.contrib import admin
from apps.leaves.models import LeaveBalance, LeaveRequest

admin.site.register(LeaveBalance)
admin.site.register(LeaveRequest)

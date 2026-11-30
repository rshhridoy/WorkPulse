from django.contrib import admin
from apps.accounts.models import Department, User

admin.site.register(Department)
admin.site.register(User)

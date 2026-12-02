from django.contrib import admin
from .models import Department


@admin.register(Department)
class DepartmentAdmin(admin.ModelAdmin):
    list_display = ('department_code', 'department_name', 'hod_name', 'email', 'is_active')
    search_fields = ('department_name', 'department_code', 'hod_name')
    list_filter = ('is_active',)

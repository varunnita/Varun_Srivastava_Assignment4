from django.urls import path
from . import views

urlpatterns = [
    path('', views.dashboard, name='dashboard'),
    path('departments/', views.department_list, name='department-list'),
    path('departments/add/', views.department_add, name='department-add'),
    path('departments/<int:dept_id>/edit/', views.department_edit, name='department-edit'),
    path('students/', views.student_list, name='student-list'),
    path('students/register/', views.student_register, name='student-register'),
    path('students/<int:student_id>/', views.student_detail_edit, name='student-detail-edit'),
]

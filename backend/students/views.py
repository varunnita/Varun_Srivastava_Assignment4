from django.db.models import Count, Q, Value
from django.db.models.functions import Concat
from rest_framework import status, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView

from departments.models import Department
from .models import Student
from .serializers import StudentSerializer


class StudentViewSet(viewsets.ModelViewSet):
    """REST API ViewSet for Student CRUD, search, and department/status filtering."""

    serializer_class = StudentSerializer

    def get_queryset(self):
        queryset = Student.objects.select_related('department').order_by('roll_number')

        search = self.request.query_params.get('search', '').strip()
        if search:
            queryset = queryset.annotate(
                search_full_name=Concat('first_name', Value(' '), 'last_name')
            ).filter(
                Q(roll_number__icontains=search)
                | Q(first_name__icontains=search)
                | Q(last_name__icontains=search)
                | Q(search_full_name__icontains=search)
            )

        department_id = self.request.query_params.get('department', '').strip()
        if department_id:
            if department_id.isdigit():
                queryset = queryset.filter(department_id=int(department_id))
            else:
                return queryset.none()

        student_status = (
            self.request.query_params.get('status', '')
            or self.request.query_params.get('student_status', '')
        ).strip()
        if student_status:
            queryset = queryset.filter(student_status__iexact=student_status)

        return queryset


class DashboardSummaryView(APIView):
    """GET /api/dashboard/summary/ — dynamic KPI totals and department-wise counts."""

    def get(self, request):
        total_departments = Department.objects.count()
        active_departments = Department.objects.filter(is_active=True).count()
        inactive_departments = total_departments - active_departments

        total_students = Student.objects.count()
        active_students = Student.objects.filter(student_status=Student.STATUS_ACTIVE).count()
        inactive_students = Student.objects.filter(
            student_status=Student.STATUS_INACTIVE
        ).count()
        graduated_students = Student.objects.filter(
            student_status=Student.STATUS_GRADUATED
        ).count()

        departments = Department.objects.annotate(
            student_count=Count('students'),
            active_count=Count(
                'students',
                filter=Q(students__student_status=Student.STATUS_ACTIVE),
            ),
            inactive_count=Count(
                'students',
                filter=Q(students__student_status=Student.STATUS_INACTIVE),
            ),
            graduated_count=Count(
                'students',
                filter=Q(students__student_status=Student.STATUS_GRADUATED),
            ),
        ).order_by('department_name')

        department_breakdown = [
            {
                'id': dept.id,
                'department_name': dept.department_name,
                'department_code': dept.department_code,
                'is_active': dept.is_active,
                'student_count': dept.student_count,
                'active_count': dept.active_count,
                'inactive_count': dept.inactive_count,
                'graduated_count': dept.graduated_count,
            }
            for dept in departments
        ]

        return Response(
            {
                'total_departments': total_departments,
                'active_departments': active_departments,
                'inactive_departments': inactive_departments,
                'total_students': total_students,
                'active_students': active_students,
                'inactive_students': inactive_students,
                'graduated_students': graduated_students,
                'department_breakdown': department_breakdown,
            },
            status=status.HTTP_200_OK,
        )

from django.db.models import Count, Q, Value
from django.db.models.functions import Concat
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from students.serializers import StudentSerializer
from .models import Department
from .serializers import DepartmentSerializer


class DepartmentViewSet(viewsets.ModelViewSet):
    """REST API ViewSet for Department CRUD, search, active filtering, and student listing."""

    serializer_class = DepartmentSerializer

    def get_queryset(self):
        queryset = Department.objects.annotate(student_count=Count('students')).order_by(
            'department_name'
        )

        search = self.request.query_params.get('search', '').strip()
        if search:
            queryset = queryset.filter(
                Q(department_name__icontains=search) | Q(department_code__icontains=search)
            )

        is_active = self.request.query_params.get('is_active', '').strip().lower()
        if is_active in ('true', '1', 'yes'):
            queryset = queryset.filter(is_active=True)
        elif is_active in ('false', '0', 'no'):
            queryset = queryset.filter(is_active=False)

        return queryset

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        linked_count = instance.students.count()
        if linked_count > 0:
            return Response(
                {
                    'detail': (
                        f"Cannot delete department '{instance.department_name}' because "
                        f'{linked_count} student(s) are currently assigned to it. '
                        'Please transfer or remove linked students first.'
                    ),
                    'student_count': linked_count,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        self.perform_destroy(instance)
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=['get'], url_path='students')
    def students(self, request, pk=None):
        """GET /api/departments/{id}/students/ — list students in a department."""
        department = self.get_object()
        students_qs = department.students.select_related('department').order_by('roll_number')

        search = request.query_params.get('search', '').strip()
        if search:
            students_qs = students_qs.annotate(
                search_full_name=Concat('first_name', Value(' '), 'last_name')
            ).filter(
                Q(roll_number__icontains=search)
                | Q(first_name__icontains=search)
                | Q(last_name__icontains=search)
                | Q(search_full_name__icontains=search)
            )

        student_status = request.query_params.get('status', '').strip()
        if student_status:
            students_qs = students_qs.filter(student_status__iexact=student_status)

        serializer = StudentSerializer(students_qs, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

from django.contrib import admin
from django.urls import include, path
from rest_framework.decorators import api_view
from rest_framework.response import Response


@api_view(['GET'])
def api_root(request):
    """JSON API index exposing available backend REST endpoints."""
    return Response(
        {
            'service': 'StudentManagementProject REST API',
            'endpoints': {
                'departments': request.build_absolute_uri('/api/departments/'),
                'students': request.build_absolute_uri('/api/students/'),
                'dashboard_summary': request.build_absolute_uri('/api/dashboard/summary/'),
            },
        }
    )


urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', api_root, name='api-root'),
    path('api/', include('departments.urls')),
    path('api/', include('students.urls')),
]

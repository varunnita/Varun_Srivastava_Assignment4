"""ASGI config for StudentManagementClient."""
import os
from django.core.asgi import get_asgi_application

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'StudentManagementClient.settings')
application = get_asgi_application()

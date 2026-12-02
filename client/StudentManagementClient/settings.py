"""
Django settings for StudentManagementClient (Separate UI Client).

Serves HTML templates and static CSS/JS only.
Contains NO application models and NO direct MySQL/SQLite database connection.
All data is consumed over HTTP via JavaScript Fetch API from StudentManagementProject.
"""

import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent

load_dotenv(BASE_DIR / '.env')

SECRET_KEY = os.environ.get(
    'DJANGO_SECRET_KEY',
    'django-insecure-dev-only-change-in-production-student-mgmt-client',
)

DEBUG = os.environ.get('DJANGO_DEBUG', 'True').lower() in ('true', '1', 'yes')

ALLOWED_HOSTS = [
    h.strip()
    for h in os.environ.get('DJANGO_ALLOWED_HOSTS', '127.0.0.1,localhost').split(',')
    if h.strip()
]

INSTALLED_APPS = [
    'django.contrib.staticfiles',
    'portal',
]

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'StudentManagementClient.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.request',
                'portal.context_processors.api_settings',
            ],
        },
    },
]

WSGI_APPLICATION = 'StudentManagementClient.wsgi.application'
ASGI_APPLICATION = 'StudentManagementClient.asgi.application'

# Client project must not connect to MySQL or any application database
DATABASES = {}

LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'Asia/Kolkata'
USE_I18N = True
USE_TZ = True

STATIC_URL = 'static/'

# Configurable backend REST API base URL
API_BASE_URL = os.environ.get('API_BASE_URL', 'http://127.0.0.1:8000/api').rstrip('/')

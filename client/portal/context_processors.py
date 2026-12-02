from django.conf import settings


def api_settings(request):
    """Expose configurable API_BASE_URL to templates."""
    return {
        'API_BASE_URL': settings.API_BASE_URL,
    }

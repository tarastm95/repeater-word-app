from .base import *
import os

DEBUG = True

# Development-specific settings
if DEBUG:
    INSTALLED_APPS += ['django_extensions'] if 'django_extensions' in INSTALLED_APPS else []

# Allow all origins in development
CORS_ALLOW_ALL_ORIGINS = True

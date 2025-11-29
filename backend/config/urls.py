"""
URL configuration for learn_english project.
"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/v1/auth/', include('apps.users.urls')),
    path('api/v1/words/', include('apps.lexicon.urls')),
    path('api/v1/playlists/', include('apps.playlists.urls')),
    path('api/v1/study/', include('apps.study.urls')),
]

# Serve media files in development
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)


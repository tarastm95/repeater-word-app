from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import AudioAssetViewSet, TTSJobViewSet

router = DefaultRouter()
router.register(r'assets', AudioAssetViewSet, basename='audio-asset')
router.register(r'jobs', TTSJobViewSet, basename='tts-job')

urlpatterns = [
    path('', include(router.urls)),
]


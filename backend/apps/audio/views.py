from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from .models import AudioAsset, TTSJob
from .serializers import AudioAssetSerializer, TTSJobSerializer


class AudioAssetViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = AudioAssetSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return AudioAsset.objects.filter(word__owner=self.request.user)


class TTSJobViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = TTSJobSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return TTSJob.objects.filter(word__owner=self.request.user)


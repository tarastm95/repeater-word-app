from rest_framework import serializers
from .models import AudioAsset, TTSJob


class AudioAssetSerializer(serializers.ModelSerializer):
    file_url = serializers.SerializerMethodField()

    class Meta:
        model = AudioAsset
        fields = (
            'id', 'kind', 'voice', 'model', 'format',
            'file_url', 'duration_ms', 'size_bytes', 'created_at'
        )
        read_only_fields = ('id', 'created_at')

    def get_file_url(self, obj):
        if obj.file:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.file.url)
            return obj.file.url
        return None


class TTSJobSerializer(serializers.ModelSerializer):
    class Meta:
        model = TTSJob
        fields = (
            'id', 'word', 'status', 'error',
            'created_at', 'started_at', 'finished_at'
        )
        read_only_fields = ('id', 'created_at', 'started_at', 'finished_at')


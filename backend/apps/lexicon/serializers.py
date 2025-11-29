from rest_framework import serializers
from .models import Word


class WordSerializer(serializers.ModelSerializer):
    audio_assets = serializers.SerializerMethodField()

    class Meta:
        model = Word
        fields = (
            'id', 'en_text', 'uk_text', 'status', 'notes',
            'created_at', 'updated_at', 'audio_assets'
        )
        read_only_fields = ('id', 'status', 'created_at', 'updated_at', 'audio_assets')

    def get_audio_assets(self, obj):
        from apps.audio.serializers import AudioAssetSerializer
        request = self.context.get('request')
        return AudioAssetSerializer(
            obj.audio_assets.all(),
            many=True,
            context={'request': request}
        ).data

    def validate_en_text(self, value):
        if not value or not value.strip():
            raise serializers.ValidationError("English text cannot be empty")
        return value.strip()


class WordCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Word
        fields = ('en_text', 'uk_text', 'notes')

    def validate_en_text(self, value):
        if not value or not value.strip():
            raise serializers.ValidationError("English text cannot be empty")
        return value.strip()


class BulkWordCreateSerializer(serializers.Serializer):
    words = serializers.ListField(
        child=serializers.CharField(max_length=200),
        min_length=1,
        max_length=1000
    )


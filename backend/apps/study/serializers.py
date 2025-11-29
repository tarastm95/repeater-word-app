from rest_framework import serializers
from .models import StudySession, StudySessionItem, StudyMode
from apps.lexicon.serializers import WordSerializer


class StudySessionItemSerializer(serializers.ModelSerializer):
    word = WordSerializer(read_only=True)

    class Meta:
        model = StudySessionItem
        fields = ('id', 'word', 'played_at', 'repeat_count')
        read_only_fields = ('id', 'played_at')


class StudySessionSerializer(serializers.ModelSerializer):
    items = StudySessionItemSerializer(many=True, read_only=True)
    items_count = serializers.SerializerMethodField()

    class Meta:
        model = StudySession
        fields = (
            'id', 'playlist', 'mode', 'total_items',
            'items', 'items_count', 'created_at'
        )
        read_only_fields = ('id', 'created_at')

    def get_items_count(self, obj):
        return obj.items.count()


class StudySessionCreateSerializer(serializers.Serializer):
    playlist_id = serializers.IntegerField(required=False, allow_null=True)
    mode = serializers.ChoiceField(choices=StudyMode.choices)
    limit = serializers.IntegerField(required=False, default=100, min_value=1, max_value=1000)


class StudyEventSerializer(serializers.Serializer):
    word_id = serializers.IntegerField()
    event_type = serializers.ChoiceField(choices=['played', 'repeated'])


from rest_framework import serializers
from .models import Playlist, PlaylistItem
from apps.lexicon.serializers import WordSerializer


class PlaylistItemSerializer(serializers.ModelSerializer):
    word = WordSerializer(read_only=True)
    word_id = serializers.IntegerField(write_only=True)

    class Meta:
        model = PlaylistItem
        fields = ('id', 'word', 'word_id', 'position', 'added_at')
        read_only_fields = ('id', 'added_at')


class PlaylistSerializer(serializers.ModelSerializer):
    items = PlaylistItemSerializer(many=True, read_only=True)
    items_count = serializers.SerializerMethodField()

    class Meta:
        model = Playlist
        fields = ('id', 'name', 'description', 'items', 'items_count', 'created_at', 'updated_at')
        read_only_fields = ('id', 'created_at', 'updated_at')

    def get_items_count(self, obj):
        return obj.items.count()


class PlaylistQueueItemSerializer(serializers.Serializer):
    """Serializer for queue endpoint response"""
    word = serializers.DictField()
    audio = serializers.DictField()


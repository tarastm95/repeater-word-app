from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db import transaction, models
from django.db.models import Max
from django.utils import timezone
import random
from .models import Playlist, PlaylistItem
from .serializers import (
    PlaylistSerializer, PlaylistItemSerializer, PlaylistQueueItemSerializer
)
from common.permissions import IsOwnerOrReadOnly
from apps.lexicon.models import Word
from apps.audio.models import AudioKind


class PlaylistViewSet(viewsets.ModelViewSet):
    serializer_class = PlaylistSerializer
    permission_classes = [IsAuthenticated, IsOwnerOrReadOnly]

    def get_queryset(self):
        return Playlist.objects.filter(owner=self.request.user)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    @action(detail=True, methods=['get', 'post'])
    def items(self, request, pk=None):
        """Get or add items to playlist"""
        playlist = self.get_object()
        
        if request.method == 'GET':
            items = playlist.items.all()
            serializer = PlaylistItemSerializer(items, many=True)
            return Response(serializer.data)
        
        elif request.method == 'POST':
            # Підтримуємо як один word_id, так і список word_ids
            word_id = request.data.get('word_id')
            word_ids = request.data.get('word_ids', [])
            
            # Якщо передано word_id, конвертуємо в список
            if word_id and not word_ids:
                word_ids = [word_id]
            
            if not word_ids:
                return Response(
                    {'error': 'word_id or word_ids is required'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            if not isinstance(word_ids, list):
                return Response(
                    {'error': 'word_ids must be a list'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Get next position
            max_position = playlist.items.aggregate(
                max_pos=Max('position')
            )['max_pos'] or 0
            
            added_items = []
            skipped_items = []
            
            with transaction.atomic():
                for word_id in word_ids:
                    try:
                        word = Word.objects.get(id=word_id, owner=request.user)
                    except Word.DoesNotExist:
                        skipped_items.append(word_id)
                        continue
                    
                    item, created = PlaylistItem.objects.get_or_create(
                        playlist=playlist,
                        word=word,
                        defaults={'position': max_position + 1}
                    )
                    
                    if created:
                        added_items.append(item)
                        max_position += 1
                    else:
                        skipped_items.append(word_id)
            
            if not added_items:
                return Response(
                    {'error': 'No new words were added. They might already be in the playlist.'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            serializer = PlaylistItemSerializer(added_items, many=True)
            response_data = {
                'added': len(added_items),
                'skipped': len(skipped_items),
                'items': serializer.data
            }
            
            return Response(response_data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['patch'])
    def items_reorder(self, request, pk=None):
        """Reorder items in playlist"""
        playlist = self.get_object()
        item_id = request.data.get('item_id')
        new_position = request.data.get('position')
        
        if not item_id or new_position is None:
            return Response(
                {'error': 'item_id and position are required'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            item = PlaylistItem.objects.get(id=item_id, playlist=playlist)
        except PlaylistItem.DoesNotExist:
            return Response(
                {'error': 'Item not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Update positions
        with transaction.atomic():
            if item.position < new_position:
                # Moving down
                PlaylistItem.objects.filter(
                    playlist=playlist,
                    position__gt=item.position,
                    position__lte=new_position
                ).update(position=models.F('position') - 1)
            else:
                # Moving up
                PlaylistItem.objects.filter(
                    playlist=playlist,
                    position__gte=new_position,
                    position__lt=item.position
                ).update(position=models.F('position') + 1)
            
            item.position = new_position
            item.save()
        
        return Response(PlaylistItemSerializer(item).data)

    @action(detail=True, methods=['delete'])
    def items_remove(self, request, pk=None):
        """Remove item from playlist"""
        playlist = self.get_object()
        item_id = request.data.get('item_id')
        
        if not item_id:
            return Response(
                {'error': 'item_id is required'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            item = PlaylistItem.objects.get(id=item_id, playlist=playlist)
            position = item.position
            item.delete()
            
            # Update positions
            PlaylistItem.objects.filter(
                playlist=playlist,
                position__gt=position
            ).update(position=models.F('position') - 1)
            
            return Response({'message': 'Item removed'})
        except PlaylistItem.DoesNotExist:
            return Response(
                {'error': 'Item not found'},
                status=status.HTTP_404_NOT_FOUND
            )

    @action(detail=True, methods=['get'])
    def queue(self, request, pk=None):
        """
        Get queue for playback
        Returns list of words with audio URLs
        """
        playlist = self.get_object()
        limit = int(request.query_params.get('limit', 100))
        shuffle = request.query_params.get('shuffle', 'false').lower() == 'true'
        
        items = playlist.items.select_related('word').prefetch_related(
            'word__audio_assets'
        ).all()[:limit]
        
        if shuffle:
            items = list(items)
            random.shuffle(items)
        
        queue_data = []
        for item in items:
            word = item.word
            audio_assets = word.audio_assets.all()
            
            en_audio = audio_assets.filter(kind=AudioKind.EN).first()
            uk_audio = audio_assets.filter(kind=AudioKind.UK).first()
            
            en_url = request.build_absolute_uri(en_audio.file.url) if en_audio and en_audio.file else None
            uk_url = request.build_absolute_uri(uk_audio.file.url) if uk_audio and uk_audio.file else None
            
            queue_data.append({
                'word': {
                    'id': word.id,
                    'en': word.en_text,
                    'uk': word.uk_text,
                },
                'audio': {
                    'en_url': en_url,
                    'uk_url': uk_url,
                }
            })
        
        return Response(queue_data)


class PlaylistItemViewSet(viewsets.ModelViewSet):
    serializer_class = PlaylistItemSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        playlist_id = self.kwargs.get('playlist_pk')
        return PlaylistItem.objects.filter(
            playlist_id=playlist_id,
            playlist__owner=self.request.user
        )

    def perform_create(self, serializer):
        playlist_id = self.kwargs.get('playlist_pk')
        playlist = Playlist.objects.get(id=playlist_id, owner=self.request.user)
        
        max_position = playlist.items.aggregate(
            max_pos=Max('position')
        )['max_pos'] or 0
        
        serializer.save(playlist=playlist, position=max_position + 1)


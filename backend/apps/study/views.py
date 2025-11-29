from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.utils import timezone
import random
from .models import StudySession, StudySessionItem, StudyMode
from .serializers import (
    StudySessionSerializer, StudySessionCreateSerializer, StudyEventSerializer
)
from apps.playlists.models import Playlist
from apps.lexicon.models import Word


class StudySessionViewSet(viewsets.ModelViewSet):
    serializer_class = StudySessionSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return StudySession.objects.filter(owner=self.request.user)

    @action(detail=False, methods=['post'])
    def start(self, request):
        """Start a new study session"""
        serializer = StudySessionCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        data = serializer.validated_data
        mode = data['mode']
        playlist_id = data.get('playlist_id')
        limit = data.get('limit', 100)
        
        # Get words based on mode
        if mode == StudyMode.PLAYLIST:
            if not playlist_id:
                return Response(
                    {'error': 'playlist_id is required for PLAYLIST mode'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            try:
                playlist = Playlist.objects.get(id=playlist_id, owner=request.user)
                words = [item.word for item in playlist.items.all()[:limit]]
            except Playlist.DoesNotExist:
                return Response(
                    {'error': 'Playlist not found'},
                    status=status.HTTP_404_NOT_FOUND
                )
        elif mode == StudyMode.ALL_WORDS:
            words = list(Word.objects.filter(owner=request.user, status='READY')[:limit])
        elif mode == StudyMode.RANDOM_100:
            all_words = list(Word.objects.filter(owner=request.user, status='READY'))
            words = random.sample(all_words, min(limit, len(all_words)))
        else:
            return Response(
                {'error': 'Invalid mode'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Create session
        session = StudySession.objects.create(
            owner=request.user,
            playlist_id=playlist_id,
            mode=mode,
            total_items=len(words)
        )
        
        # Create session items
        for word in words:
            StudySessionItem.objects.create(session=session, word=word)
        
        return Response(
            StudySessionSerializer(session).data,
            status=status.HTTP_201_CREATED
        )

    @action(detail=True, methods=['post'])
    def events(self, request, pk=None):
        """Log study events (played, repeated)"""
        session = self.get_object()
        serializer = StudyEventSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        data = serializer.validated_data
        word_id = data['word_id']
        event_type = data['event_type']
        
        try:
            item = StudySessionItem.objects.get(
                session=session,
                word_id=word_id
            )
            
            if event_type == 'repeated':
                item.repeat_count += 1
                item.save()
            
            return Response({
                'message': 'Event logged',
                'repeat_count': item.repeat_count
            })
        except StudySessionItem.DoesNotExist:
            return Response(
                {'error': 'Word not found in session'},
                status=status.HTTP_404_NOT_FOUND
            )


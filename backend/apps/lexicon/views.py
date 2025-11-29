from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Q
from .models import Word, WordStatus
from .serializers import WordSerializer, WordCreateSerializer, BulkWordCreateSerializer
from common.permissions import IsOwnerOrReadOnly
from apps.audio.tasks import generate_word_audio_task


class WordViewSet(viewsets.ModelViewSet):
    serializer_class = WordSerializer
    permission_classes = [IsAuthenticated, IsOwnerOrReadOnly]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['en_text', 'uk_text', 'en_norm']
    ordering_fields = ['created_at', 'en_text']
    ordering = ['-created_at']

    def get_queryset(self):
        queryset = Word.objects.filter(owner=self.request.user).prefetch_related('audio_assets')
        
        # Filter by status
        status_filter = self.request.query_params.get('status', None)
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        
        return queryset

    def get_serializer_class(self):
        if self.action == 'create':
            return WordCreateSerializer
        elif self.action == 'bulk_create':
            return BulkWordCreateSerializer
        return WordSerializer

    def perform_create(self, serializer):
        word = serializer.save(owner=self.request.user)
        # Start async task to generate audio
        generate_word_audio_task.delay(word.id)

    @action(detail=False, methods=['post'])
    def bulk_create(self, request):
        """Create multiple words at once"""
        serializer = BulkWordCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        words_data = serializer.validated_data['words']
        created_words = []
        
        for en_text in words_data:
            en_text = en_text.strip()
            if not en_text:
                continue
                
            en_norm = Word._meta.get_field('en_norm').to_python(en_text.lower().strip())
            
            # Check if word already exists
            word, created = Word.objects.get_or_create(
                owner=request.user,
                en_norm=en_norm,
                defaults={'en_text': en_text, 'status': WordStatus.PENDING}
            )
            
            if created:
                created_words.append(word)
                # Start async task
                generate_word_audio_task.delay(word.id)
        
        return Response({
            'created': len(created_words),
            'words': WordSerializer(created_words, many=True).data
        }, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def generate_audio(self, request, pk=None):
        """Regenerate audio for a word"""
        word = self.get_object()
        generate_word_audio_task.delay(word.id)
        return Response({
            'message': 'Audio generation started',
            'word_id': word.id
        })

    @action(detail=True, methods=['post'])
    def regenerate_translation(self, request, pk=None):
        """Regenerate translation for a word"""
        import logging
        logger = logging.getLogger(__name__)
        
        word = self.get_object()
        logger.info(f'🔄 Regenerating translation for word: {word.id} ({word.en_text})')
        logger.info(f'   Current status: {word.status}, translation: {word.uk_text}')
        
        # Clear existing translation to force regeneration
        from apps.lexicon.models import WordStatus
        word.uk_text = ""
        word.status = WordStatus.PENDING
        word.save()
        logger.info(f'   Updated status to: {word.status}, cleared translation')
        
        # Delete existing audio assets to force regeneration
        from apps.audio.models import AudioAsset
        audio_assets = word.audio_assets.all()
        deleted_count = 0
        for asset in audio_assets:
            if asset.file:
                try:
                    asset.file.delete()
                    logger.info(f'   Deleted audio file: {asset.file.name}')
                except Exception as e:
                    logger.warning(f'   Error deleting file {asset.file.name}: {e}')
            asset.delete()
            deleted_count += 1
        logger.info(f'   Deleted {deleted_count} audio assets')
        
        # Start async task to regenerate translation and audio
        logger.info(f'   Starting Celery task for word {word.id}')
        task_result = generate_word_audio_task.delay(word.id)
        logger.info(f'   Celery task ID: {task_result.id}')
        
        return Response({
            'message': 'Translation regeneration started',
            'word_id': word.id,
            'task_id': task_result.id
        })

    @action(detail=True, methods=['get'])
    def audio(self, request, pk=None):
        """Get audio assets for a word"""
        word = self.get_object()
        audio_assets = word.audio_assets.all()
        from apps.audio.serializers import AudioAssetSerializer
        return Response(AudioAssetSerializer(audio_assets, many=True).data)


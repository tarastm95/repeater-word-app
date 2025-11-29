from django.db import models
from apps.lexicon.models import Word


class AudioKind(models.TextChoices):
    EN = 'EN', 'English'
    UK = 'UK', 'Ukrainian'


class AudioAsset(models.Model):
    word = models.ForeignKey(Word, on_delete=models.CASCADE, related_name='audio_assets')
    kind = models.CharField(max_length=2, choices=AudioKind.choices)
    voice = models.CharField(max_length=50, default='alloy')
    model = models.CharField(max_length=50, default='tts-1')
    format = models.CharField(max_length=10, default='mp3')
    file = models.FileField(upload_to='audio/%Y/%m/%d/')
    duration_ms = models.IntegerField(null=True, blank=True)
    size_bytes = models.IntegerField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = [['word', 'kind']]
        indexes = [
            models.Index(fields=['word', 'kind']),
        ]

    def __str__(self):
        return f"{self.word.en_text} - {self.get_kind_display()}"


class TTSJobStatus(models.TextChoices):
    QUEUED = 'QUEUED', 'Queued'
    RUNNING = 'RUNNING', 'Running'
    DONE = 'DONE', 'Done'
    FAILED = 'FAILED', 'Failed'


class TTSJob(models.Model):
    word = models.ForeignKey(Word, on_delete=models.CASCADE, related_name='tts_jobs')
    status = models.CharField(
        max_length=10,
        choices=TTSJobStatus.choices,
        default=TTSJobStatus.QUEUED
    )
    error = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    started_at = models.DateTimeField(null=True, blank=True)
    finished_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['word', 'status']),
        ]

    def __str__(self):
        return f"TTSJob for {self.word.en_text} - {self.status}"


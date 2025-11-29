from django.db import models
from apps.users.models import User
from apps.playlists.models import Playlist
from apps.lexicon.models import Word


class StudyMode(models.TextChoices):
    PLAYLIST = 'PLAYLIST', 'Playlist'
    ALL_WORDS = 'ALL_WORDS', 'All Words'
    RANDOM_100 = 'RANDOM_100', 'Random 100'


class StudySession(models.Model):
    owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name='study_sessions')
    playlist = models.ForeignKey(Playlist, on_delete=models.SET_NULL, null=True, blank=True)
    mode = models.CharField(max_length=20, choices=StudyMode.choices)
    total_items = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['owner', 'created_at']),
        ]

    def __str__(self):
        return f"StudySession {self.id} - {self.get_mode_display()} ({self.owner.username})"


class StudySessionItem(models.Model):
    session = models.ForeignKey(StudySession, on_delete=models.CASCADE, related_name='items')
    word = models.ForeignKey(Word, on_delete=models.CASCADE, related_name='study_items')
    played_at = models.DateTimeField(auto_now_add=True)
    repeat_count = models.IntegerField(default=0)

    class Meta:
        ordering = ['played_at']
        indexes = [
            models.Index(fields=['session', 'played_at']),
        ]

    def __str__(self):
        return f"StudyItem {self.id} - {self.word.en_text} (repeats: {self.repeat_count})"


from django.db import models
from django.core.validators import MinLengthValidator
from apps.users.models import User
from common.utils import normalize_text


class WordStatus(models.TextChoices):
    PENDING = 'PENDING', 'Pending'
    READY = 'READY', 'Ready'
    FAILED = 'FAILED', 'Failed'


class Word(models.Model):
    owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name='words')
    en_text = models.CharField(max_length=200, validators=[MinLengthValidator(1)])
    en_norm = models.CharField(max_length=200, db_index=True)
    uk_text = models.CharField(max_length=200, blank=True)
    status = models.CharField(
        max_length=10,
        choices=WordStatus.choices,
        default=WordStatus.PENDING
    )
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['owner', 'en_norm'],
                name='unique_word_per_owner'
            )
        ]
        indexes = [
            models.Index(fields=['owner', 'created_at']),
            models.Index(fields=['en_norm']),
        ]
        ordering = ['-created_at']

    def save(self, *args, **kwargs):
        if not self.en_norm:
            self.en_norm = normalize_text(self.en_text)
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.en_text} ({self.owner.username})"


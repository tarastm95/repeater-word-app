from django.contrib import admin
from .models import AudioAsset, TTSJob


@admin.register(AudioAsset)
class AudioAssetAdmin(admin.ModelAdmin):
    list_display = ('word', 'kind', 'voice', 'format', 'created_at')
    list_filter = ('kind', 'voice', 'format', 'created_at')
    search_fields = ('word__en_text', 'word__uk_text')


@admin.register(TTSJob)
class TTSJobAdmin(admin.ModelAdmin):
    list_display = ('word', 'status', 'created_at', 'finished_at')
    list_filter = ('status', 'created_at')
    search_fields = ('word__en_text', 'error')
    readonly_fields = ('created_at', 'started_at', 'finished_at')


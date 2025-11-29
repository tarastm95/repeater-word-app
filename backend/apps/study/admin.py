from django.contrib import admin
from .models import StudySession, StudySessionItem


@admin.register(StudySession)
class StudySessionAdmin(admin.ModelAdmin):
    list_display = ('id', 'owner', 'mode', 'playlist', 'total_items', 'created_at')
    list_filter = ('mode', 'created_at')
    search_fields = ('owner__username',)
    readonly_fields = ('created_at',)


@admin.register(StudySessionItem)
class StudySessionItemAdmin(admin.ModelAdmin):
    list_display = ('session', 'word', 'played_at', 'repeat_count')
    list_filter = ('played_at',)
    search_fields = ('word__en_text',)


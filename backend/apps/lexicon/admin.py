from django.contrib import admin
from .models import Word


@admin.register(Word)
class WordAdmin(admin.ModelAdmin):
    list_display = ('en_text', 'uk_text', 'owner', 'status', 'created_at')
    list_filter = ('status', 'created_at')
    search_fields = ('en_text', 'uk_text', 'owner__username')
    readonly_fields = ('created_at', 'updated_at')


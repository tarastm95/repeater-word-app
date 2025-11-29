#!/usr/bin/env python
"""
Скрипт для регенерації перекладів для існуючих слів
Використання:
    python manage.py shell < scripts/regenerate_translations.py
    або
    docker compose exec web python manage.py shell < scripts/regenerate_translations.py
"""
import os
import django

# Налаштування Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings.dev')
django.setup()

from apps.lexicon.models import Word
from apps.audio.tasks import generate_word_audio_task

def regenerate_all_translations():
    """Регенерувати переклади для всіх слів"""
    words = Word.objects.all()
    print(f"Знайдено {words.count()} слів")
    
    for word in words:
        print(f"Регенерую переклад для: {word.en_text}")
        word.uk_text = None
        word.status = Word.WordStatus.PENDING
        word.save()
        generate_word_audio_task.delay(word.id)
    
    print(f"\n✅ Запущено регенерацію для {words.count()} слів")
    print("Перевірте статус через деякий час")

def regenerate_specific_words(word_ids):
    """Регенерувати переклади для конкретних слів"""
    words = Word.objects.filter(id__in=word_ids)
    print(f"Знайдено {words.count()} слів")
    
    for word in words:
        print(f"Регенерую переклад для: {word.en_text} (ID: {word.id})")
        word.uk_text = None
        word.status = Word.WordStatus.PENDING
        word.save()
        generate_word_audio_task.delay(word.id)
    
    print(f"\n✅ Запущено регенерацію для {words.count()} слів")

def regenerate_words_without_translation():
    """Регенерувати переклади для слів без перекладу"""
    words = Word.objects.filter(uk_text__isnull=True) | Word.objects.filter(uk_text='')
    print(f"Знайдено {words.count()} слів без перекладу")
    
    for word in words:
        print(f"Регенерую переклад для: {word.en_text} (ID: {word.id})")
        word.status = Word.WordStatus.PENDING
        word.save()
        generate_word_audio_task.delay(word.id)
    
    print(f"\n✅ Запущено регенерацію для {words.count()} слів")

if __name__ == '__main__':
    import sys
    
    if len(sys.argv) > 1:
        if sys.argv[1] == '--all':
            regenerate_all_translations()
        elif sys.argv[1] == '--missing':
            regenerate_words_without_translation()
        elif sys.argv[1] == '--ids':
            word_ids = [int(x) for x in sys.argv[2:]]
            regenerate_specific_words(word_ids)
        else:
            print("Використання:")
            print("  python scripts/regenerate_translations.py --all")
            print("  python scripts/regenerate_translations.py --missing")
            print("  python scripts/regenerate_translations.py --ids 1 2 3")
    else:
        print("Використання:")
        print("  python scripts/regenerate_translations.py --all")
        print("  python scripts/regenerate_translations.py --missing")
        print("  python scripts/regenerate_translations.py --ids 1 2 3")


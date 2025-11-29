# Як перегенерувати переклади для існуючих слів

## 🔄 Варіанти регенерації:

### 1. Через API (рекомендовано):

Для одного слова:
```bash
POST /api/v1/words/{word_id}/regenerate_translation/
```

Для всіх слів (через shell):
```python
from apps.lexicon.models import Word
from apps.audio.tasks import generate_word_audio_task

# Очистити переклади та перегенерувати
words = Word.objects.all()
for word in words:
    word.uk_text = None
    word.status = 'PENDING'
    word.save()
    generate_word_audio_task.delay(word.id)
```

### 2. Через Django Shell:

```bash
cd backend
docker compose exec web python manage.py shell
```

```python
from apps.lexicon.models import Word
from apps.audio.tasks import generate_word_audio_task

# Для конкретного слова
word = Word.objects.get(id=1)
word.uk_text = None
word.status = Word.WordStatus.PENDING
word.save()
generate_word_audio_task.delay(word.id)

# Для всіх слів
words = Word.objects.all()
for word in words:
    word.uk_text = None
    word.status = Word.WordStatus.PENDING
    word.save()
    generate_word_audio_task.delay(word.id)
```

### 3. Тільки для слів з проблемами:

```python
from apps.lexicon.models import Word
from apps.audio.tasks import generate_word_audio_task

# Слова без перекладу
words_no_translation = Word.objects.filter(uk_text__isnull=True) | Word.objects.filter(uk_text='')
for word in words_no_translation:
    word.status = Word.WordStatus.PENDING
    word.save()
    generate_word_audio_task.delay(word.id)

# Слова з невірним перекладом (якщо знаєте які)
problem_words = Word.objects.filter(en_text__in=['word1', 'word2', 'word3'])
for word in problem_words:
    word.uk_text = None
    word.status = Word.WordStatus.PENDING
    word.save()
    generate_word_audio_task.delay(word.id)
```

## ✅ Після регенерації:

Перевірте статус:
```python
from apps.lexicon.models import Word

# Перевірити статус
words = Word.objects.all()
for word in words:
    print(f"{word.en_text} -> {word.uk_text} ({word.status})")
```

## 📝 Що змінилося:

1. **Покращений промпт** - більш детальні інструкції для GPT
2. **Модель gpt-4o** - замість gpt-4o-mini для кращої якості
3. **Температура 0.1** - більш точні переклади
4. **Валідація** - перевірка на порожній переклад
5. **Повторні спроби** - до 3 спроб для надійності


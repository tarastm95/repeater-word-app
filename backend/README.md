# Learn English Backend

Django REST Framework backend для додатку вивчення англійських слів.

## Встановлення

1. Створіть віртуальне середовище:
```bash
python -m venv venv
source venv/bin/activate  # Linux/Mac
# або
venv\Scripts\activate  # Windows
```

2. Встановіть залежності:
```bash
pip install -r requirements.txt
```

3. Створіть файл `.env` на основі `.env.example`:
```bash
cp .env.example .env
```

4. Відредагуйте `.env` та додайте ваш OpenAI API ключ:
```
OPENAI_API_KEY=your-api-key-here
```

5. Виконайте міграції:
```bash
python manage.py makemigrations
python manage.py migrate
```

6. Створіть суперкористувача:
```bash
python manage.py createsuperuser
```

## Запуск

### Django сервер:
```bash
python manage.py runserver
```

### Celery worker (для генерації аудіо):
```bash
celery -A config worker -l info
```

### Redis (якщо не запущений):
```bash
redis-server
```

## API Endpoints

### Автентифікація
- `POST /api/v1/auth/login/` - Вхід
- `POST /api/v1/auth/logout/` - Вихід
- `GET /api/v1/auth/me/` - Поточний користувач

### Слова
- `GET /api/v1/words/` - Список слів
- `POST /api/v1/words/` - Додати слово
- `GET /api/v1/words/{id}/` - Деталі слова
- `PATCH /api/v1/words/{id}/` - Оновити слово
- `DELETE /api/v1/words/{id}/` - Видалити слово
- `POST /api/v1/words/bulk/` - Масове додавання
- `POST /api/v1/words/{id}/generate-audio/` - Перегенерувати аудіо
- `GET /api/v1/words/{id}/audio/` - Список аудіо асетів

### Плейлисти
- `GET /api/v1/playlists/` - Список плейлистів
- `POST /api/v1/playlists/` - Створити плейлист
- `GET /api/v1/playlists/{id}/` - Деталі плейлиста
- `PATCH /api/v1/playlists/{id}/` - Оновити плейлист
- `DELETE /api/v1/playlists/{id}/` - Видалити плейлист
- `GET /api/v1/playlists/{id}/items/` - Елементи плейлиста
- `POST /api/v1/playlists/{id}/items/` - Додати слово
- `GET /api/v1/playlists/{id}/queue/` - Черга для відтворення

### Навчання
- `POST /api/v1/study/sessions/start/` - Почати сесію
- `GET /api/v1/study/sessions/` - Список сесій
- `POST /api/v1/study/sessions/{id}/events/` - Лог подій

## Структура проекту

```
backend/
├── apps/
│   ├── users/          # Користувачі
│   ├── lexicon/        # Слова
│   ├── audio/         # Аудіо та TTS
│   ├── playlists/     # Плейлисти
│   └── study/         # Сесії навчання
├── config/            # Налаштування Django
└── common/            # Спільні утиліти
```


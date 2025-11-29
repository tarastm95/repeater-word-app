# Інструкція з налаштування

## Крок 1: Встановлення залежностей

```bash
cd backend
python -m venv venv
source venv/bin/activate  # Linux/Mac
# або venv\Scripts\activate для Windows

pip install -r requirements.txt
```

## Крок 2: Налаштування змінних оточення

Створіть файл `.env` в директорії `backend/`:

```bash
cp .env.example .env
```

Відредагуйте `.env` та додайте ваш OpenAI API ключ:

```
SECRET_KEY=your-secret-key-here
DEBUG=True
OPENAI_API_KEY=your-openai-api-key-here
CELERY_BROKER_URL=redis://localhost:6379/0
CELERY_RESULT_BACKEND=redis://localhost:6379/0
```

## Крок 3: Налаштування бази даних

```bash
python manage.py makemigrations
python manage.py migrate
```

## Крок 4: Створення суперкористувача

```bash
python manage.py createsuperuser
```

## Крок 5: Запуск Redis (для Celery)

### Linux/Mac:
```bash
redis-server
```

### Windows:
Завантажте Redis з https://redis.io/download або використайте WSL

## Крок 6: Запуск серверів

### Термінал 1 - Django сервер:
```bash
python manage.py runserver
```

### Термінал 2 - Celery worker:
```bash
celery -A config worker -l info
```

## Крок 7: Тестування API

Відкрийте браузер:
- Django Admin: http://localhost:8000/admin/
- API Root: http://localhost:8000/api/v1/

## Мобільний додаток

### Встановлення:
```bash
cd mobile
npm install
```

### Налаштування API URL:

Відредагуйте `mobile/src/services/api.js`:
```javascript
const API_BASE_URL = 'http://YOUR_IP:8000/api/v1';
// Для емулятора Android: 'http://10.0.2.2:8000/api/v1'
// Для емулятора iOS: 'http://localhost:8000/api/v1'
```

### Запуск:
```bash
npm start
```

## Використання

1. Створіть користувача через Django Admin або API
2. Додайте слова через API або мобільний додаток
3. Аудіо буде згенеровано автоматично через Celery
4. Створюйте плейлисти та відтворюйте слова


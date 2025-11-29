# Learn English - Додаток для вивчення англійських слів

Повнофункціональний додаток для вивчення англійських слів з автоматичним перекладом та озвучуванням через OpenAI API.

## Структура проекту

```
Learn English2/
├── backend/          # Django REST Framework API
└── mobile/          # React Native мобільний додаток
```

## Швидкий старт

### Варіант 1: З Docker (рекомендовано) 🐳

1. Перейдіть в директорію backend:
```bash
cd backend
```

2. Створіть `.env` файл:
```bash
cp .env.example .env
```

3. Додайте ваш OpenAI API ключ в `.env`:
```
OPENAI_API_KEY=your-openai-api-key-here
```

4. Запустіть проект (потрібен Docker та Docker Compose):
```bash
# Використовуючи Makefile
make setup

# Або вручну:
docker-compose build
docker-compose up -d
docker-compose exec web python manage.py migrate
docker-compose exec web python manage.py createsuperuser
```

5. Доступ до сервісів:
- Django Admin: http://localhost:8000/admin/
- API: http://localhost:8000/api/v1/

Детальніше в [DOCKER.md](backend/DOCKER.md)

### Варіант 2: Без Docker (локально)

1. Перейдіть в директорію backend:
```bash
cd backend
```

2. Встановіть залежності:
```bash
python -m venv venv
source venv/bin/activate  # Linux/Mac
pip install -r requirements.txt
```

3. Створіть `.env` файл та налаштуйте (див. вище)

4. Запустіть міграції:
```bash
python manage.py makemigrations
python manage.py migrate
python manage.py createsuperuser
```

5. Запустіть Redis (для Celery):
```bash
redis-server
```

6. Запустіть сервери:
```bash
# Термінал 1 - Django
python manage.py runserver

# Термінал 2 - Celery
celery -A config worker -l info
```

### Mobile (React Native)

1. Перейдіть в директорію mobile:
```bash
cd mobile
```

2. Встановіть залежності:
```bash
npm install
```

3. Налаштуйте API URL в `src/services/api.js`

4. Запустіть:
```bash
npm start
```

## Функціонал

### Backend API

- ✅ Автентифікація користувачів
- ✅ Додавання слів (одиночно або масово)
- ✅ Автоматичний переклад через OpenAI GPT
- ✅ Генерація аудіо (TTS) для англійської та української мов
- ✅ Створення та управління плейлистами
- ✅ Відтворення слів з плейлистів
- ✅ Сесії навчання зі статистикою

### Mobile App

- ✅ Список слів з пошуком
- ✅ Додавання нових слів
- ✅ Створення та управління плейлистами
- ✅ Відтворення слів (англійська + українська)
- ✅ Навігація між екранами

## API Endpoints

Детальна документація в `backend/README.md`

## Технології

- **Backend**: Django 5.0, Django REST Framework, Celery, Redis
- **AI**: OpenAI GPT-4o-mini (переклад), OpenAI TTS (озвучування)
- **Mobile**: React Native, Expo, React Navigation, React Native Paper

## Ліцензія

MIT


# Docker інструкції

## Швидкий старт з Docker

### 1. Підготовка

Створіть файл `.env` в директорії `backend/`:

```bash
cp .env.example .env
```

Відредагуйте `.env` та додайте ваш OpenAI API ключ:

```
SECRET_KEY=your-secret-key-here-change-in-production
DEBUG=True
OPENAI_API_KEY=your-openai-api-key-here
```

### 2. Запуск проекту

#### Варіант A: Використовуючи Makefile (рекомендовано)

```bash
# Повне налаштування та запуск
make setup

# Або окремо:
make build    # Збудувати образи
make up       # Запустити сервіси
make migrate  # Запустити міграції
make createsuperuser  # Створити адміністратора
```

#### Варіант B: Використовуючи docker-compose напряму

```bash
# Збудувати образи
docker-compose build

# Запустити всі сервіси
docker-compose up -d

# Запустити міграції
docker-compose exec web python manage.py makemigrations
docker-compose exec web python manage.py migrate

# Створити суперкористувача
docker-compose exec web python manage.py createsuperuser
```

### 3. Доступ до сервісів

- **Django Admin**: http://localhost:8000/admin/
- **API**: http://localhost:8000/api/v1/
- **PostgreSQL**: localhost:5432
- **Redis**: localhost:6379

### 4. Корисні команди

```bash
# Переглянути логи
make logs
# або
docker-compose logs -f

# Логи конкретного сервісу
make logs-web
make logs-celery

# Відкрити shell в контейнері
make shell
# або
docker-compose exec web bash

# Зупинити сервіси
make down
# або
docker-compose down

# Перезапустити
make restart
```

### 5. Структура Docker Compose

Проект містить наступні сервіси:

- **web**: Django сервер (порт 8000)
- **celery**: Celery worker для фонових задач
- **db**: PostgreSQL база даних (порт 5432)
- **redis**: Redis для Celery (порт 6379)

### 6. Розробка

Під час розробки код монтується як volume, тому зміни в коді відображаються одразу (окрім змін в requirements.txt - потрібен rebuild).

### 7. Production

Для production:

1. Змініть `DEBUG=False` в `.env`
2. Налаштуйте `ALLOWED_HOSTS`
3. Використовуйте production settings:
   ```bash
   docker-compose -f docker-compose.yml -f docker-compose.prod.yml up
   ```

### 8. Troubleshooting

**Проблема**: Помилка підключення до бази даних
**Рішення**: Перевірте, чи запущений контейнер `db`:
```bash
docker-compose ps
```

**Проблема**: Celery не працює
**Рішення**: Перевірте логи:
```bash
docker-compose logs celery
```

**Проблема**: Помилки міграцій
**Рішення**: Виконайте міграції вручну:
```bash
docker-compose exec web python manage.py migrate
```


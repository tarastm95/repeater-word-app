# Швидкий старт з Docker

## ✅ Проект успішно налаштовано!

### Статус сервісів:
- ✅ PostgreSQL база даних
- ✅ Redis для Celery
- ✅ Django веб-сервер (порт 8000)
- ✅ Celery worker для фонових задач
- ✅ Міграції виконано

### Доступ до сервісів:

1. **Django Admin**: http://localhost:8000/admin/
2. **API**: http://localhost:8000/api/v1/

### Наступні кроки:

1. **Створити суперкористувача**:
```bash
docker compose exec web python manage.py createsuperuser
```

2. **Перевірити логи** (якщо потрібно):
```bash
docker compose logs -f web
docker compose logs -f celery
```

3. **Зупинити сервіси**:
```bash
docker compose down
```

4. **Перезапустити**:
```bash
docker compose up -d
```

### Корисні команди:

```bash
# Переглянути статус
docker compose ps

# Логи веб-сервера
docker compose logs -f web

# Логи Celery
docker compose logs -f celery

# Відкрити shell в контейнері
docker compose exec web bash

# Виконати команду Django
docker compose exec web python manage.py <команда>
```

### Тестування API:

Після створення користувача, ви можете тестувати API:

```bash
# Логін
curl -X POST http://localhost:8000/api/v1/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{"username": "your_username", "password": "your_password"}' \
  -c cookies.txt

# Додати слово
curl -X POST http://localhost:8000/api/v1/words/ \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{"en_text": "hello"}'
```

### Мобільний додаток:

Налаштуйте API URL в `mobile/src/services/api.js`:
```javascript
const API_BASE_URL = 'http://localhost:8000/api/v1';
// Або IP адреса вашого комп'ютера для тестування на телефоні
```


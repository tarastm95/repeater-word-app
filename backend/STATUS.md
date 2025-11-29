# Статус проекту

## ✅ Проект успішно запущено!

### Сервіси:
- ✅ **PostgreSQL** - база даних працює
- ✅ **Redis** - працює на порту 6379
- ✅ **Django Web Server** - працює на http://localhost:8000
- ✅ **Celery Worker** - працює для фонових задач

### Доступ:
- **Django Admin**: http://localhost:8000/admin/
  - Логін: `admin`
  - Пароль: `admin123` (змініть після першого входу!)

- **API Endpoints**: http://localhost:8000/api/v1/
  - `/api/v1/auth/` - автентифікація
  - `/api/v1/words/` - слова
  - `/api/v1/playlists/` - плейлисти
  - `/api/v1/study/` - навчання

### Тестування:

#### 1. Логін через API:
```bash
curl -X POST http://localhost:8000/api/v1/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{"username": "admin", "password": "admin123"}' \
  -c cookies.txt -v
```

#### 2. Додати слово:
```bash
curl -X POST http://localhost:8000/api/v1/words/ \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{"en_text": "hello", "uk_text": "привіт"}'
```

#### 3. Отримати список слів:
```bash
curl -X GET http://localhost:8000/api/v1/words/ \
  -H "Content-Type: application/json" \
  -b cookies.txt
```

### Наступні кроки:

1. **Змінити пароль адміністратора** (через Django Admin або команду)
2. **Додати слова** через API або адмін-панель
3. **Налаштувати мобільний додаток** - вказати правильний API URL
4. **Протестувати генерацію аудіо** - додати слово та перевірити, чи Celery згенерує аудіо

### Керування:

```bash
# Переглянути статус
docker compose ps

# Логи веб-сервера
docker compose logs -f web

# Логи Celery
docker compose logs -f celery

# Зупинити всі сервіси
docker compose down

# Запустити знову
docker compose up -d
```

### Важливо:

⚠️ **Змініть пароль адміністратора** перед використанням в production!
⚠️ **Не комітьте `.env` файл** в git - він містить секретні ключі
⚠️ **Налаштуйте `ALLOWED_HOSTS`** для production


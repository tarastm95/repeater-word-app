# Тестування API

## Автентифікація

### 1. Логін
```bash
curl -X POST http://localhost:8000/api/v1/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{"username": "admin", "password": "admin123"}' \
  -c cookies.txt -v
```

### 2. Перевірка поточного користувача
```bash
curl -X GET http://localhost:8000/api/v1/auth/me/ \
  -H "Content-Type: application/json" \
  -b cookies.txt
```

## Слова

### 1. Додати слово
```bash
curl -X POST http://localhost:8000/api/v1/words/ \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{"en_text": "hello", "uk_text": "привіт"}'
```

### 2. Отримати список слів
```bash
curl -X GET http://localhost:8000/api/v1/words/ \
  -H "Content-Type: application/json" \
  -b cookies.txt
```

### 3. Масове додавання слів
```bash
curl -X POST http://localhost:8000/api/v1/words/bulk/ \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{"words": ["apple", "banana", "orange"]}'
```

### 4. Отримати деталі слова
```bash
curl -X GET http://localhost:8000/api/v1/words/1/ \
  -H "Content-Type: application/json" \
  -b cookies.txt
```

### 5. Перегенерувати аудіо
```bash
curl -X POST http://localhost:8000/api/v1/words/1/generate-audio/ \
  -H "Content-Type: application/json" \
  -b cookies.txt
```

## Плейлисти

### 1. Створити плейлист
```bash
curl -X POST http://localhost:8000/api/v1/playlists/ \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{"name": "Мій плейлист", "description": "Опис"}'
```

### 2. Отримати список плейлистів
```bash
curl -X GET http://localhost:8000/api/v1/playlists/ \
  -H "Content-Type: application/json" \
  -b cookies.txt
```

### 3. Додати слово до плейлиста
```bash
curl -X POST http://localhost:8000/api/v1/playlists/1/items/ \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{"word_id": 1}'
```

### 4. Отримати чергу для відтворення
```bash
curl -X GET "http://localhost:8000/api/v1/playlists/1/queue/?limit=10&shuffle=true" \
  -H "Content-Type: application/json" \
  -b cookies.txt
```

## Навчання

### 1. Почати сесію навчання
```bash
curl -X POST http://localhost:8000/api/v1/study/sessions/start/ \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{"mode": "PLAYLIST", "playlist_id": 1, "limit": 100}'
```

### 2. Отримати список сесій
```bash
curl -X GET http://localhost:8000/api/v1/study/sessions/ \
  -H "Content-Type: application/json" \
  -b cookies.txt
```

## Примітки

- Замініть `cookies.txt` на ваш файл з cookies після логіну
- Замініть `1` на реальні ID об'єктів
- Для тестування можна використовувати Postman або інші інструменти


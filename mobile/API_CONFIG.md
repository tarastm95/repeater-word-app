# Налаштування API URL

## Важливо для мобільного додатку

Для роботи мобільного додатку з Docker backend потрібно налаштувати правильний API URL.

### Варіанти:

1. **Емулятор Android**: `http://10.0.2.2:8000/api/v1`
2. **Емулятор iOS**: `http://localhost:8000/api/v1`
3. **Реальний пристрій**: `http://YOUR_COMPUTER_IP:8000/api/v1`

### Як знайти IP адресу комп'ютера:

**Linux/Mac:**
```bash
ip addr show | grep "inet " | grep -v 127.0.0.1
# або
ifconfig | grep "inet " | grep -v 127.0.0.1
```

**Windows:**
```bash
ipconfig
# Шукайте IPv4 адресу
```

### Налаштування:

Відредагуйте файл `src/services/api.js`:

```javascript
const API_BASE_URL = 'http://YOUR_IP:8000/api/v1';
```

### Перевірка:

Переконайтеся, що:
1. Backend працює на `http://localhost:8000`
2. Комп'ютер та мобільний пристрій в одній мережі
3. Firewall дозволяє з'єднання на порт 8000


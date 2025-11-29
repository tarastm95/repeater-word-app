# Інструкція по запуску додатку на телефоні

## Варіант 1: Expo Go (найпростіший, але з обмеженнями)

**⚠️ Увага:** Оскільки додаток використовує фонове відтворення аудіо, Expo Go може не підтримувати всі функції. Краще використати Development Build.

### Кроки:

1. **Встановіть Expo Go на телефон:**
   - iOS: [App Store](https://apps.apple.com/app/expo-go/id982107779)
   - Android: [Google Play](https://play.google.com/store/apps/details?id=host.exp.exponent)

2. **Запустіть сервер розробки:**
   ```bash
   cd mobile
   npm start
   # або
   npx expo start
   ```

3. **Підключіть телефон:**
   - Відскануйте QR код з терміналу або браузера
   - Або натисніть `a` для Android або `i` для iOS (якщо телефон підключений через USB)

---

## Варіант 2: Development Build (рекомендовано)

Це створить кастомний build з усіма нативними модулями.

### Кроки:

1. **Встановіть EAS CLI:**
   ```bash
   npm install -g eas-cli
   ```

2. **Увійдіть в Expo:**
   ```bash
   eas login
   ```

3. **Налаштуйте проєкт:**
   ```bash
   cd mobile
   eas build:configure
   ```

4. **Створіть Development Build:**

   **Для Android:**
   ```bash
   eas build --profile development --platform android
   ```

   **Для iOS (потрібен Apple Developer аккаунт):**
   ```bash
   eas build --profile development --platform ios
   ```

5. **Встановіть build на телефон:**
   - EAS надасть посилання для завантаження
   - Для Android: завантажте APK файл
   - Для iOS: встановіть через TestFlight або прямо на пристрій

6. **Запустіть сервер розробки:**
   ```bash
   npx expo start --dev-client
   ```

7. **Підключіть телефон:**
   - Відкрийте додаток на телефоні
   - Відскануйте QR код або введіть URL вручну

---

## Варіант 3: Production Build (для фінального випуску)

### Кроки:

1. **Створіть Production Build:**

   **Для Android:**
   ```bash
   eas build --profile production --platform android
   ```

   **Для iOS:**
   ```bash
   eas build --profile production --platform ios
   ```

2. **Завантажте build:**
   - Android: APK або AAB файл для Google Play
   - iOS: IPA файл для App Store

3. **Розподіліть додаток:**
   - Android: завантажте в Google Play Console
   - iOS: завантажте через App Store Connect

---

## Варіант 4: Локальна збірка (для Android)

### Кроки:

1. **Підготуйте нативний проєкт:**
   ```bash
   cd mobile
   npx expo prebuild
   ```

2. **Встановіть залежності:**
   ```bash
   npm install
   ```

3. **Запустіть на Android:**
   ```bash
   npx expo run:android
   ```
   (Потрібен Android Studio та емулятор/пристрій)

---

## Налаштування для фонового відтворення

Після створення build, переконайтеся що:

1. **Android:**
   - Дозволи `WAKE_LOCK` та `FOREGROUND_SERVICE` додані в `app.json` ✅
   - Додаток має доступ до інтернету для завантаження аудіо

2. **iOS:**
   - `UIBackgroundModes: ["audio"]` додано в `app.json` ✅
   - Потрібен Apple Developer аккаунт для тестування на реальному пристрої

---

## Перевірка налаштувань backend

Перед запуском на телефоні, переконайтеся що backend доступний:

1. **Backend вже налаштований на `0.0.0.0:8000`** в docker-compose.yml ✅

2. **Додайте IP адресу в ALLOWED_HOSTS** (якщо потрібно):
   ```bash
   # В backend/.env додайте:
   ALLOWED_HOSTS=localhost,127.0.0.1,192.168.0.109
   # (замініть 192.168.0.109 на ваш IP)
   ```

3. **Перезапустіть backend:**
   ```bash
   cd backend
   docker compose restart web
   ```

4. **Перевірте доступність:**
   ```bash
   # З телефону відкрийте браузер:
   http://192.168.0.109:8000/admin/
   ```

---

## Швидкий старт (Development Build)

```bash
# 1. Встановіть EAS CLI
npm install -g eas-cli

# 2. Увійдіть
eas login

# 3. Налаштуйте проєкт
cd mobile
eas build:configure

# 4. Створіть build для Android
eas build --profile development --platform android

# 5. Після завершення, завантажте APK на телефон

# 6. Запустіть сервер розробки
npx expo start --dev-client

# 7. Відкрийте додаток на телефоні та відскануйте QR код
```

---

## Примітки

- **Development Build** дозволяє використовувати всі нативні модулі, включаючи фонове відтворення
- **Expo Go** має обмеження і може не підтримувати фонове відтворення
- Для iOS потрібен платний Apple Developer аккаунт ($99/рік)
- Для Android можна використовувати безкоштовно

---

## Налаштування API URL для реального пристрою

**⚠️ Важливо:** Коли запускаєте додаток на реальному телефоні, потрібно змінити URL API.

### Кроки:

1. **Дізнайтеся IP адресу вашого комп'ютера:**
   ```bash
   # Linux/Mac:
   ip addr show | grep "inet " | grep -v 127.0.0.1
   # або
   ifconfig | grep "inet " | grep -v 127.0.0.1
   
   # Windows:
   ipconfig
   # Шукайте "IPv4 Address" (наприклад, 192.168.1.100)
   ```

2. **Змініть URL в `mobile/src/services/api.js`:**
   ```javascript
   return __DEV__ 
     ? 'http://192.168.1.100:8000/api/v1'  // Замініть 192.168.1.100 на ваш IP
     : 'https://your-production-server.com/api/v1';
   ```

3. **Або використовуйте змінну середовища:**
   ```bash
   # Створіть файл .env в папці mobile:
   EXPO_PUBLIC_API_URL=http://192.168.1.100:8000/api/v1
   ```

4. **Переконайтеся що backend доступний:**
   - Backend має слухати на `0.0.0.0:8000` (не тільки localhost)
   - Перевірте firewall - порт 8000 має бути відкритий
   - Телефон і комп'ютер мають бути в одній мережі Wi-Fi

### Перевірка доступності:

```bash
# З телефону відкрийте браузер і перейдіть на:
http://YOUR_IP:8000/admin/
# Якщо сторінка відкривається - все працює!
```

---

## Допомога

Якщо виникли проблеми:
- Перевірте документацію Expo: https://docs.expo.dev/
- Перевірте EAS Build: https://docs.expo.dev/build/introduction/
- Переконайтеся що backend сервер доступний з телефону (використовуйте IP адресу замість localhost)
- Перевірте що телефон і комп'ютер в одній Wi-Fi мережі


FROM python:3.11-slim

WORKDIR /app

# Встановлюємо системні залежності
RUN apt-get update && apt-get install -y \
    gcc \
    postgresql-client \
    && rm -rf /var/lib/apt/lists/*

# Копіюємо requirements та встановлюємо залежності
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Копіюємо код проекту
COPY . .

# Створюємо директорії для media та static
RUN mkdir -p /app/media /app/staticfiles

# Змінні оточення
ENV PYTHONUNBUFFERED=1
ENV DJANGO_SETTINGS_MODULE=config.settings.dev

# Expose порт
EXPOSE 8000

# Команда за замовчуванням (буде перевизначена в docker-compose)
CMD ["python", "manage.py", "runserver", "0.0.0.0:8000"]


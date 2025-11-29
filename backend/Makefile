.PHONY: help build up down restart logs shell migrate createsuperuser collectstatic

help: ## Показати цю довідку
	@echo "Доступні команди:"
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-20s\033[0m %s\n", $$1, $$2}'

build: ## Збудувати Docker образи
	docker compose build

up: ## Запустити всі сервіси
	docker compose up -d

down: ## Зупинити всі сервіси
	docker compose down

restart: ## Перезапустити всі сервіси
	docker compose restart

logs: ## Показати логи
	docker compose logs -f

logs-web: ## Показати логи веб-сервера
	docker compose logs -f web

logs-celery: ## Показати логи Celery
	docker compose logs -f celery

shell: ## Відкрити shell в контейнері веб-сервера
	docker compose exec web bash

migrate: ## Запустити міграції
	docker compose exec web python manage.py makemigrations
	docker compose exec web python manage.py migrate

createsuperuser: ## Створити суперкористувача
	docker compose exec web python manage.py createsuperuser

collectstatic: ## Зібрати статичні файли
	docker compose exec web python manage.py collectstatic --noinput

test: ## Запустити тести
	docker compose exec web python manage.py test

setup: build up migrate createsuperuser ## Повне налаштування проекту (build, up, migrate, createsuperuser)


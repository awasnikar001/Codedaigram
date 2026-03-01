.PHONY: dev stop build migrate makemigrations worker logs shell-api shell-db clean

# ─── Dev environment ─────────────────────────────────────────────────────────

dev:
	@echo "Starting all services..."
	docker compose up

dev-bg:
	@echo "Starting all services in background..."
	docker compose up -d

stop:
	docker compose down

build:
	docker compose build

# ─── Database / Migrations ───────────────────────────────────────────────────

migrate:
	@echo "Running Alembic migrations..."
	docker compose exec api alembic upgrade head

makemigrations:
	@if [ -z "$(msg)" ]; then echo "Usage: make makemigrations msg='your message'"; exit 1; fi
	docker compose exec api alembic revision --autogenerate -m "$(msg)"

# ─── Celery worker ───────────────────────────────────────────────────────────

worker:
	docker compose exec worker celery -A app.worker.celery_app worker --loglevel=info

worker-logs:
	docker compose logs -f worker

# ─── Logs ────────────────────────────────────────────────────────────────────

logs:
	docker compose logs -f

logs-api:
	docker compose logs -f api

logs-web:
	docker compose logs -f web

# ─── Shells ──────────────────────────────────────────────────────────────────

shell-api:
	docker compose exec api bash

shell-db:
	docker compose exec db psql -U codedaigram -d codedaigram

# ─── Cleanup ─────────────────────────────────────────────────────────────────

clean:
	docker compose down -v --remove-orphans
	@echo "Removed containers and volumes."

# ─── Setup (first time) ──────────────────────────────────────────────────────

setup:
	@echo "Copying .env.example to .env ..."
	cp -n .env.example .env || echo ".env already exists, skipping."
	@echo "Building images..."
	docker compose build
	@echo "Starting infra (db + redis) ..."
	docker compose up -d db redis
	@echo "Waiting for db to be ready..."
	sleep 5
	@echo "Running migrations..."
	docker compose run --rm api alembic upgrade head
	@echo "Done. Run 'make dev' to start all services."

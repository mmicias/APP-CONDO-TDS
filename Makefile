SHELL := /bin/bash
ENV_FILE ?= .env.dev
COMPOSE_DEV := docker compose --env-file $(ENV_FILE) -f docker-compose.dev.yml

.PHONY: help dev-up dev-down dev-logs dev-migrate dev-seed qa docs-serve

help:
	@echo "Targets disponiveis:"
	@echo "  make dev-up       # sobe ambiente de desenvolvimento"
	@echo "  make dev-down     # derruba ambiente de desenvolvimento"
	@echo "  make dev-logs     # acompanha logs dos servicos"
	@echo "  make dev-migrate  # aplica migrations no backend"
	@echo "  make dev-seed     # executa seed do banco"
	@echo "  make qa           # executa QA funcional completo"
	@echo "  make docs-serve   # serve docs localmente em http://localhost:8090"

dev-up:
	$(COMPOSE_DEV) up -d --build

dev-down:
	$(COMPOSE_DEV) down

dev-logs:
	$(COMPOSE_DEV) logs -f

dev-migrate:
	$(COMPOSE_DEV) exec -T backend npx prisma migrate deploy

dev-seed:
	$(COMPOSE_DEV) exec -T backend npx ts-node prisma/seed.ts

qa:
	./scripts/qa-local.sh

docs-serve:
	python3 -m http.server 8090 --directory docs

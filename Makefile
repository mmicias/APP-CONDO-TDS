SHELL := /bin/bash
ENV_FILE ?= .env.dev
COMPOSE_DEV := docker compose --env-file $(ENV_FILE) -f docker-compose.dev.yml

.PHONY: help dev-up dev-down dev-logs dev-migrate dev-seed qa test-user qa-full docs-serve

help:
	@echo "Targets disponiveis:"
	@echo "  make dev-up       # sobe ambiente de desenvolvimento"
	@echo "  make dev-down     # derruba ambiente de desenvolvimento"
	@echo "  make dev-logs     # acompanha logs dos servicos"
	@echo "  make dev-migrate  # aplica migrations no backend"
	@echo "  make dev-seed     # executa seed do banco"
	@echo "  make test-user    # cria/valida usuario sistemico de teste"
	@echo "  make qa           # executa QA funcional completo"
	@echo "  make qa-full      # cria usuario sistemico e roda QA completo"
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

test-user:
	./scripts/create-system-test-user.sh

qa:
	./scripts/qa-local.sh

qa-full: test-user qa

docs-serve:
	python3 -m http.server 8090 --directory docs

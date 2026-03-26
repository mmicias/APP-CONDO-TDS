SHELL := /bin/bash
ENV_FILE ?= .env.dev
ENV_FILE_TEST ?= .env.test
COMPOSE_DEV := docker compose --env-file $(ENV_FILE) -f docker-compose.dev.yml
COMPOSE_TEST := docker compose --env-file $(ENV_FILE_TEST) -f docker-compose.test.yml

.PHONY: help dev-up dev-down dev-logs dev-migrate dev-seed test-up test-down test-logs test-migrate test-seed qa qa-crud qa-regression qa-security qa-all qa-onda1 qa-otp qa-ui qa-ui-login qa-lazer qa-camera qa-smoke qa-frontend qa-backend qa-functional qa-predeploy qa-predeploy-docker test-user qa-full docs-serve mobile-prepare-android mobile-prepare-all mobile-build-android-release

help:
	@echo "Targets disponiveis:"
	@echo "  make dev-up       # sobe ambiente de desenvolvimento"
	@echo "  make dev-down     # derruba ambiente de desenvolvimento"
	@echo "  make dev-logs     # acompanha logs dos servicos"
	@echo "  make dev-migrate  # aplica migrations no backend"
	@echo "  make dev-seed     # executa seed do banco"
	@echo "  make test-up      # sobe ambiente de teste/CI local"
	@echo "  make test-down    # derruba ambiente de teste/CI local"
	@echo "  make test-logs    # acompanha logs do ambiente de teste"
	@echo "  make test-migrate # aplica migrations no ambiente de teste"
	@echo "  make test-seed    # executa seed no ambiente de teste"
	@echo "  make test-user    # cria/valida usuario sistemico de teste"
	@echo "  make qa           # executa QA funcional base"
	@echo "  make qa-crud      # executa QA funcional CRUD expandido"
	@echo "  make qa-regression# executa QA de regressao dos fluxos criticos"
	@echo "  make qa-security  # executa QA de seguranca (auth/rbac/hardening)"
	@echo "  make qa-all       # executa QA base + CRUD + regressao + seguranca"
	@echo "  make qa-otp       # executa QA de login OTP (telefone)"
	@echo "  make qa-onda1     # executa QA da Onda1 (portais/servicos/whatsapp)"
	@echo "  make qa-ui        # valida textos e botoes-chave do dashboard admin"
	@echo "  make qa-ui-login  # valida contrato da tela de login e modulo de tema"
	@echo "  make qa-lazer     # valida contrato e fluxo base do modulo de lazer"
	@echo "  make qa-camera    # valida contrato estatico do modulo de cameras"
	@echo "  make qa-smoke     # valida saude geral, rotas base, login admin e build/typecheck"
	@echo "  make qa-frontend  # valida contratos e build do frontend"
	@echo "  make qa-backend   # valida fluxos principais de API/backend"
	@echo "  make qa-functional# valida fluxos integrados da demo"
	@echo "  make qa-predeploy # executa bateria completa pre-deploy"
	@echo "  make qa-predeploy-docker # executa bateria pre-deploy dentro da rede docker de teste"
	@echo "  make qa-full      # executa smoke, frontend, backend, seguranca e funcional"
	@echo "  make docs-serve   # serve docs localmente em http://localhost:8090"
	@echo "  make mobile-prepare-android   # prepara frontend para Android (Capacitor)"
	@echo "  make mobile-prepare-all       # prepara frontend para Android e iOS (Capacitor)"
	@echo "  make mobile-build-android-release # gera AAB/APK de release Android"

dev-up:
	$(COMPOSE_DEV) up -d --build

dev-down:
	$(COMPOSE_DEV) down

dev-logs:
	$(COMPOSE_DEV) logs -f

dev-migrate:
	$(COMPOSE_DEV) exec -T backend npx prisma migrate deploy

dev-seed:
	$(COMPOSE_DEV) exec -T backend npx prisma generate
	$(COMPOSE_DEV) exec -T backend npx ts-node --transpile-only prisma/seed.ts

test-up:
	$(COMPOSE_TEST) up -d --build

test-down:
	$(COMPOSE_TEST) down

test-logs:
	$(COMPOSE_TEST) logs -f

test-migrate:
	$(COMPOSE_TEST) exec -T backend npx prisma migrate deploy

test-seed:
	$(COMPOSE_TEST) exec -T backend npx prisma generate
	$(COMPOSE_TEST) exec -T backend npx ts-node --transpile-only prisma/seed.ts

test-user:
	./scripts/create-system-test-user.sh

qa:
	./scripts/qa-local.sh

qa-crud:
	./scripts/qa-crud-expandido.sh

qa-regression:
	./scripts/qa-regression.sh

qa-security:
	./scripts/qa-security.sh

qa-all: qa qa-crud qa-regression qa-security

qa-otp:
	./scripts/qa-otp-login.sh

qa-onda1:
	./scripts/qa-onda1.sh

qa-ui:
	./scripts/qa-ui-admin-dashboard.sh

qa-ui-login:
	./scripts/qa-ui-login.sh

qa-lazer:
	./scripts/qa-lazer-module.sh

qa-camera:
	./scripts/qa-camera-module.sh

qa-smoke:
	./scripts/qa-smoke.sh

qa-frontend:
	./scripts/qa-frontend.sh

qa-backend:
	./scripts/qa-backend.sh

qa-functional:
	./scripts/qa-functional.sh

qa-predeploy:
	./scripts/qa-predeploy.sh

qa-predeploy-docker:
	./scripts/qa-docker-runner.sh

qa-full: qa-smoke qa-frontend qa-backend qa-security qa-functional

docs-serve:
	python3 -m http.server 8090 --directory docs

mobile-prepare-android:
	./scripts/mobile/prepare-capacitor.sh

mobile-prepare-all:
	MOBILE_TARGETS=android,ios ./scripts/mobile/prepare-capacitor.sh

mobile-build-android-release:
	./scripts/mobile/build-android-release.sh

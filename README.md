# app-condo-darly

Aplicativo de gestao condominial com backend NestJS + Prisma + PostgreSQL e frontend React + Vite.

## Ambientes

- `docker-compose.dev.yml`: desenvolvimento local com hot reload
- `docker-compose.yml`: producao (AWS/EC2)

## Desenvolvimento com Docker (recomendado)

1. Preparar env dev:
   - `cp .env.dev.example .env.dev`
2. Subir stack dev:
   - `docker compose --env-file .env.dev -f docker-compose.dev.yml up -d --build`
3. Aplicar migrations:
   - `docker compose --env-file .env.dev -f docker-compose.dev.yml exec backend npx prisma migrate deploy`
4. Acessos:
   - Frontend: `http://localhost:5173`
   - Backend: `http://localhost:3001`
   - Swagger: `http://localhost:3001/docs`

## Comandos Rapidos (Makefile)

```bash
make dev-up
make dev-migrate
make qa
```

Outros atalhos:
- `make dev-down`
- `make dev-logs`
- `make dev-seed`
- `make docs-serve` (abre docs em `http://localhost:8090`)

## QA Rapido

Depois de subir o ambiente local, rode a validacao funcional completa com um comando:

```bash
./scripts/qa-local.sh
```

- Resultado esperado: `Resumo QA: PASS=34 FAIL=0`
- Guia detalhado: `docs/qa-local.md`

## Documentacao Tecnica e Diagramas

- Arquitetura consolidada: `docs/architecture.md`
- Diagramas visuais: `docs/diagrams.html`

Para visualizar os diagramas localmente:

```bash
make docs-serve
# depois abra http://localhost:8090/diagrams.html
```

## Producao (AWS)

### Cenario 1: EC2 + Docker Compose + dominio unico

Arquivos:
- `infra/aws/ec2-single-domain/.env.production.example`
- `infra/aws/ec2-single-domain/nginx.single-domain.conf.example`

Fluxo:
1. `cp infra/aws/ec2-single-domain/.env.production.example .env`
2. Ajustar segredos reais
3. `docker compose --env-file .env up -d --build`

### Cenario 2: ECS + RDS + ALB + subdominio api

Arquivos:
- `infra/aws/ecs-rds-alb/backend.env.production.example`
- `infra/aws/ecs-rds-alb/frontend.env.production.example`
- `infra/aws/ecs-rds-alb/taskdef-backend.ecs.json.example`
- `infra/aws/ecs-rds-alb/taskdef-frontend.ecs.json.example`
- `infra/aws/ecs-rds-alb/scripts/aws-cli.ssm-bootstrap.example.sh`
- `infra/aws/ecs-rds-alb/scripts/aws-cli.deploy.example.sh`
- `infra/aws/ecs-rds-alb/alb-routing.matrix.md`
- `infra/aws/ecs-rds-alb/ssm-secrets.map.md`
- `infra/aws/ecs-rds-alb/iam-policy-ssm-read.backend.json.example`
- `infra/terraform/aws-ecs-alb/`
- `docs/aws-deploy.md`

## Observacoes

- CORS do backend: `CORS_ORIGIN` (aceita multiplos separados por virgula)
- Swagger em producao: `ENABLE_SWAGGER=false`
- `TRUST_PROXY=1` recomendado atras de ALB/Nginx
- Nunca versionar segredos reais

## CI (GitHub Actions)

Pipeline adicionada em `.github/workflows/ci-qa.yml`.

Executa automaticamente em:
- `push` para `main`, `master`, `develop` e `feature/**`
- `pull_request` para `main`, `master` e `develop`
- execução manual via `workflow_dispatch`

Fluxo da pipeline:
1. Sobe ambiente dev com Docker Compose
2. Aguarda backend responder (`/docs`)
3. Aplica migrations
4. Executa seed do admin
5. Roda `make qa-full` (usuário sistêmico + QA funcional base)
6. Roda `make qa-crud` (CRUD expandido em todos os módulos)
7. Em falha, publica logs do Docker como artifact

## QA CRUD Expandido

Para validar o fluxo funcional com CRUD expandido em todos os módulos:

```bash
make qa-crud
```

Para executar QA base + CRUD expandido:

```bash
make qa-all
```

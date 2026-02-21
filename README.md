# app-condo-darly

Aplicativo de gestão condominial com backend NestJS + Prisma + PostgreSQL e frontend React + Vite.

## Ambientes

- `docker-compose.dev.yml`: desenvolvimento local com hot reload
- `docker-compose.yml`: produção (AWS/EC2)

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

## QA Rápido

Depois de subir o ambiente local, rode a validação funcional completa com um comando:

```bash
./scripts/qa-local.sh
```

- Resultado esperado: `Resumo QA: PASS=34 FAIL=0`
- Guia detalhado: `docs/qa-local.md`

## Produção (AWS)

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

## Observações

- CORS do backend: `CORS_ORIGIN` (aceita múltiplos separados por vírgula)
- Swagger em produção: `ENABLE_SWAGGER=false`
- `TRUST_PROXY=1` recomendado atrás de ALB/Nginx
- Nunca versionar segredos reais

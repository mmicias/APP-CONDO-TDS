# app-condo-darly

Aplicativo de gestao condominial com backend NestJS + Prisma + PostgreSQL e frontend React + Vite.

## Ambientes

- `docker-compose.dev.yml`: desenvolvimento local com hot reload
- `docker-compose.test.yml`: teste/CI isolado (sem bind-mount do código)
- `docker-compose.yml`: producao (AWS/EC2), com variáveis obrigatórias sem fallback inseguro

Arquivos de env por ambiente:
- `.env.dev` (a partir de `.env.dev.example`)
- `.env.test` (a partir de `.env.test.example`)
- `.env` produção (a partir de `.env.example`)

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
make qa-predeploy
```

Outros atalhos:
- `make dev-down`
- `make dev-logs`
- `make dev-seed`
- `make test-up`
- `make test-down`
- `make test-migrate`
- `make docs-serve` (abre docs em `http://localhost:8090`)
- `make mobile-prepare-android` (prepara app Android via Capacitor)
- `make mobile-build-android-release` (gera AAB/APK de release)
- `make qa-ui-login` (valida contrato da tela de login e módulo de tema)

## QA Rapido

Depois de subir o ambiente local, rode a validacao funcional completa com um comando:

```bash
make qa-predeploy
```

- Resultado esperado:
  - `Resumo QA: PASS=48 FAIL=0`
  - `Resumo CRUD expandido: PASS=62 FAIL=0`
  - `Resumo Onda1: PASS=29 FAIL=0`
- Guia detalhado: `docs/qa-local.md`

## Documentacao Tecnica e Diagramas

- Arquitetura consolidada: `docs/architecture.md`
- Modulo de cameras (especificacao): `docs/camera-module-spec.md`
- Modulo de cameras (QA/carga): `docs/camera-module-qa-plan.md`
- Diagramas visuais: `docs/diagrams.html`
- Guia mobile (web + nativo): `docs/mobile.md`
- Fluxo de branching e release: `docs/github-branching.md`
- Plano mestre AWS SaaS + Zeladoria V2: `docs/aws-saas-zeladoria-v2-plan.md`
- Pacote de execucao da Fase 0: `docs/phase0/README.md`
- Pacote de execucao da Fase 1: `docs/phase1/README.md`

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
2. Ajustar segredos reais (JWT/DB/SMTP/CORS/FRONTEND_URL)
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
- `scripts/aws/build-and-push-ecr.sh`
- `scripts/aws/deploy-ecs-services.sh`
- `.github/workflows/aws-deploy-ecs.yml`
- `infra/terraform/aws-ecs-alb/`
- `docs/aws-deploy.md`

Recomendacao atual:
- Usar Terraform da Fase 1 para provisionar do zero.
- Em Onda 1, manter Morador desativado:
  - backend: `ENABLE_MORADOR_MODULE=false`
  - frontend build: `VITE_ENABLE_MORADOR_PORTAL=false`, `VITE_ENABLE_MORADOR_MODULE=false`

### Setup SES (CloudShell)

Script de bootstrap SES + SMTP:
- `scripts/aws/setup-ses.sh`

Exemplo (dominio + Route53 + gravando SSM):

```bash
AWS_REGION=us-east-1 \
SES_IDENTITY=techuser.com.br \
ROUTE53_ZONE_ID=ZXXXXXXXXXXXX \
UPSERT_DNS=true \
CREATE_SMTP_USER=true \
ROTATE_SMTP_KEY=true \
SAVE_TO_SSM=true \
SSM_PREFIX=/app-condo-darly/staging/backend \
bash scripts/aws/setup-ses.sh
```

Exemplo (email identity, sem SSM):

```bash
AWS_REGION=us-east-1 \
SES_IDENTITY=no-reply@techuser.com.br \
CREATE_SMTP_USER=true \
SAVE_TO_SSM=false \
bash scripts/aws/setup-ses.sh
```

### Cenario 3: Amplify (frontend) + ECS (api)

Arquivos:
- `amplify.yml`
- `infra/terraform/aws-amplify-frontend/`
- `scripts/aws/render-techuser-amplify-tfvars.sh`
- `docs/aws-deploy.md`

Fluxo:
1. Publicar API no ECS (`https://api.<dominio>`)
2. Gerar tfvars do Amplify:
   - `./scripts/aws/render-techuser-amplify-tfvars.sh`
3. Definir token GitHub no shell:
   - `export TF_VAR_github_access_token='SEU_TOKEN'`
4. Provisionar:
   - `cd infra/terraform/aws-amplify-frontend`
   - `terraform init && terraform plan && terraform apply`

## Observacoes

- CORS do backend: `CORS_ORIGIN` (aceita multiplos separados por virgula)
- Em dev/teste, `CORS_ALLOW_PRIVATE_NETWORK=true` libera testes por IP local e webview mobile
- Swagger em producao: `ENABLE_SWAGGER=false`
- `TRUST_PROXY=1` recomendado atras de ALB/Nginx
- Rollout por portal:
  - frontend: `VITE_ENABLE_MORADOR_PORTAL`, `VITE_ENABLE_MORADOR_MODULE` e `VITE_ENABLE_THEME_TOGGLE`
  - backend: `ENABLE_MORADOR_MODULE`
- Nunca versionar segredos reais
- Em dev/teste, `MAIL_MODE=log` evita envio externo de e-mail
- SSE usa token efêmero via `/auth/sse-token` para reduzir exposição do token principal

## CI (GitHub Actions)

Pipeline principal em `.github/workflows/ci-qa.yml`.

Executa automaticamente em:
- `push` para `main`, `master`, `develop` e `feature/**`
- `pull_request` para `main`, `master` e `develop`
- execução manual via `workflow_dispatch`

Fluxo da pipeline:
1. Sobe ambiente de teste dedicado com Docker Compose (`docker-compose.test.yml`)
2. Aguarda backend responder (`/health`)
3. Aplica migrations
4. Executa seed do admin
5. Executa QA completo pre-deploy (`make qa-predeploy`)
6. Em falha, publica logs do Docker como artifact

## Deploy recomendado

- desenvolvimento em `feature/*` ou `hotfix/*`
- merge via PR para `main`
- `CI QA` verde
- `Security Baseline` verde ou risco aceito
- se mudou backend/API em staging: deploy manual via `AWS Deploy ECS API Staging`
- se mudou frontend web em staging (`app.techuser.com.br`): deploy manual via `AWS Deploy Amplify Frontend Staging`
- se mudou entrega mobile Android em staging: build manual via `Staging | Android App Build`
- se mudou backend/API em produção: deploy manual via `AWS Deploy ECS API Production`
- se mudou frontend web em produção: deploy manual via `AWS Deploy Amplify Frontend Production`
- se mudou full-stack: primeiro API, depois frontend

Observacao:
- `AWS Deploy ECS API Staging` publica backend no ECS de `staging` e roda migrations
- `AWS Deploy Amplify Frontend Staging` publica o app web de `staging` no Amplify
- `Staging | Android App Build` gera APK de homologacao Android e publica artifacts no GitHub Actions
- `AWS Deploy ECS API Production` publica backend no ECS de `prod` e roda migrations
- `AWS Deploy Amplify Frontend Production` publica o app web de `prod` no Amplify
- ambos validam que a execucao parte da branch `main`

Produção recomendada:
- conta AWS separada
- environment `prod` separado no GitHub
- role OIDC própria da conta de produção
- aprovação manual no environment antes do deploy

## Modulo de Cameras (planejado)

O modulo de cameras esta em fase de especificacao e planejamento.

Diretriz adotada:
- cloud para catalogo, RBAC, auditoria e autorizacao
- video principal em datacenter local / DVR / gateway local
- grupos de acesso por perfil e por condominio

Documentos base:
- `docs/camera-module-spec.md`
- `docs/camera-module-qa-plan.md`

## Security Baseline (GitHub)

Arquivos:
- `.github/workflows/security-baseline.yml`
- `.github/dependabot.yml`
- `docs/github-security-baseline.md`

Controles automatizados:
- Dependency Review em PR (publico por padrao; privado via `ENABLE_GITHUB_CODEQL=true`)
- Secret scan com Gitleaks
- Vulnerability scan com Trivy
- CodeQL (SAST) para JavaScript/TypeScript (publico por padrao; privado via `ENABLE_GITHUB_CODEQL=true`)
- Dependabot semanal (Actions + backend + frontend)

## QA CRUD Expandido

Para validar o fluxo funcional com CRUD expandido em todos os módulos:

```bash
make qa-crud
```

Para executar QA base + CRUD expandido:

```bash
make qa-all
```

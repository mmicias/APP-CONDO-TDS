# Deploy AWS - Cenarios Oficiais

## Reset completo do staging (desfazer ambiente AWS)

Script oficial:
- `scripts/aws/nuke-staging.sh`

Execução:
- `CONFIRM_DESTROY=NUKE_APP_CONDO_DARLY_STAGING AWS_REGION=us-east-1 ROOT_DOMAIN=techuser.com.br APP_DOMAIN=app.techuser.com.br API_DOMAIN=api.techuser.com.br SSM_PREFIX=/app-condo-darly/staging/backend bash scripts/aws/nuke-staging.sh`

Observação:
- Para apagar também a hosted zone Route53, adicione `DELETE_HOSTED_ZONE=true`.

Plano completo de execucao (AWS do zero + SaaS + Zeladoria V2):
- `docs/aws-saas-zeladoria-v2-plan.md`
- Pacote de aprovacao da Fase 0:
  - `docs/phase0/README.md`
- Pacote de execucao da Fase 1:
  - `docs/phase1/README.md`

## Cenario 1: EC2 + Docker Compose + Dominio Unico

Arquivos de referencia:
- `infra/aws/ec2-single-domain/.env.production.example`
- `infra/aws/ec2-single-domain/nginx.single-domain.conf.example`

Passos:
1. Copiar env:
   - `cp infra/aws/ec2-single-domain/.env.production.example .env`
2. Ajustar segredos e dominio real (`JWT_SECRET`, DB, SMTP, `CORS_ORIGIN`, `FRONTEND_URL`, `SSE_TOKEN_TTL`).
3. Subir stack:
   - `docker compose --env-file .env up -d --build`
4. Configurar Nginx host (opcional, recomendado) para expor `/api`.

Observação:
- O `docker-compose.yml` de produção exige variáveis críticas explícitas e não usa fallback de credenciais de desenvolvimento.

## Cenario 2: ECS + RDS + ALB + API em subdominio

Arquivos de referencia:
- `infra/aws/ecs-rds-alb/backend.env.production.example`
- `infra/aws/ecs-rds-alb/frontend.env.production.example`
- `infra/aws/ecs-rds-alb/taskdef-backend.ecs.json.example`
- `infra/aws/ecs-rds-alb/taskdef-frontend.ecs.json.example`
- `infra/aws/ecs-rds-alb/alb-routing.matrix.md`
- `infra/aws/ecs-rds-alb/ssm-secrets.map.md`
- `infra/aws/ecs-rds-alb/iam-policy-ssm-read.backend.json.example`

### Automacao por AWS CLI

Scripts criados:
- `infra/aws/ecs-rds-alb/scripts/aws-cli.ssm-bootstrap.example.sh`
- `infra/aws/ecs-rds-alb/scripts/aws-cli.deploy.example.sh`
- `scripts/aws/build-and-push-ecr.sh`
- `scripts/aws/deploy-ecs-services.sh`
- `scripts/aws/run-backend-migrations.sh`
- `scripts/aws/sync-ecs-image-tfvars.sh`
- `scripts/aws/seed-admin-user.sh`
- `scripts/aws/deploy-staging-end-to-end.sh`

Ordem sugerida:
1. Popular SSM/Secrets
2. Registrar task definitions
3. Criar target groups/listeners
4. Criar/atualizar ECS services

### Automacao por GitHub Actions (ECS deploy da API)

Workflows:
- `.github/workflows/aws-deploy-ecs.yml`
- `.github/workflows/aws-deploy-ecs-production.yml`

Fluxo:
1. Builda backend/frontend
2. Publica imagens no ECR
3. Executa `prisma migrate deploy` em task one-off ECS (mesma rede/segredos do backend)
4. Registra nova revisao de task definition a partir da revisao ativa
5. Atualiza ECS services e aguarda estabilizacao

Importante:
- esse workflow atualiza a API/backend e os containers ECS
- ele nao publica o frontend web em `app.techuser.com.br` quando esse dominio estiver no Amplify

Inputs (staging):
- `image_tag`: opcional
- `enable_morador_module`: `false` (Onda 1) / `true` (Onda 2)

Inputs (produção):
- `image_tag`: opcional
- `enable_morador_module`
- `confirm_production`: digitar `PROD`

Execucao manual equivalente (terminal):
1. Build e push no ECR:
   - `AWS_REGION=us-east-1 AWS_ACCOUNT_ID=<id> PROJECT_NAME=app-condo-darly IMAGE_TAG=staging-001 VITE_API_URL=https://api.seudominio.com VITE_ENABLE_MORADOR_PORTAL=false VITE_ENABLE_MORADOR_MODULE=false VITE_ENABLE_ESTOQUE_MODULE=true VITE_WHATSAPP_GRUPO_MORADORES='https://chat.whatsapp.com/... ' VITE_WHATSAPP_CASA_PLAN='5511999999999' VITE_WEATHER_LAT=-23.5425 VITE_WEATHER_LON=-46.3108 VITE_WEATHER_LOCATION_LABEL='Suzano/SP' ./scripts/aws/build-and-push-ecr.sh`
2. Atualizar ECS services:
   - `AWS_REGION=us-east-1 ECS_CLUSTER=app-condo-darly-staging-cluster ECS_SERVICE_BACKEND=app-condo-darly-staging-backend-svc ECS_SERVICE_FRONTEND=app-condo-darly-staging-frontend-svc BACKEND_IMAGE=<backend_image_uri> FRONTEND_IMAGE=<frontend_image_uri> ENABLE_MORADOR_MODULE=false ./scripts/aws/deploy-ecs-services.sh`
3. (Opcional manual) Rodar migrations de forma explícita:
   - `AWS_REGION=us-east-1 ECS_CLUSTER=app-condo-darly-staging-cluster ECS_SERVICE_BACKEND=app-condo-darly-staging-backend-svc BACKEND_IMAGE=<backend_image_uri> ./scripts/aws/run-backend-migrations.sh`
4. Sincronizar `terraform.tfvars` com as tags mais recentes do ECR (evita `:None`):
   - `AWS_REGION=us-east-1 PROJECT_NAME=app-condo-darly TFVARS_FILE=infra/terraform/aws-ecs-alb/terraform.tfvars ./scripts/aws/sync-ecs-image-tfvars.sh`
5. Seed/upsert do admin no banco atual:
   - `AWS_REGION=us-east-1 ECS_CLUSTER=app-condo-darly-staging-cluster ECS_SERVICE_BACKEND=app-condo-darly-staging-backend-svc ADMIN_EMAIL=admin@condo.com ADMIN_PASSWORD='Admin@12345678' ./scripts/aws/seed-admin-user.sh`

### Deploy unificado (staging)

Script único (build + push + tfvars + terraform + deploy ECS + migrations + seed admin + smoke):
- `scripts/aws/deploy-staging-end-to-end.sh`

Exemplo:
- `AWS_REGION=us-east-1 PROJECT_NAME=app-condo-darly VITE_API_URL=https://api.techuser.com.br ADMIN_EMAIL=admin@condo.com ADMIN_PASSWORD='Admin@12345678' ./scripts/aws/deploy-staging-end-to-end.sh`

### Automacao por Terraform (recomendado)

Pacote da Fase 1 criado em:
- `infra/terraform/aws-ecs-alb/`

Arquivos:
- `versions.tf`
- `variables.tf`
- `main.tf`
- `outputs.tf`
- `terraform.tfvars.example`
- `README.md`

Ordem sugerida:
1. `cd infra/terraform/aws-ecs-alb`
2. `cp terraform.tfvars.example terraform.tfvars`
3. Ajustar no `terraform.tfvars`:
   - dominios (`app_domain`, `api_domain`)
   - `certificate_arn`
   - imagens (`backend_container_image`, `frontend_container_image`)
   - segredos (`backend_secret_arns`)
   - `db_password`
   - `media_bucket_name`
4. `terraform init`
5. `terraform plan`
6. `terraform apply`

Observacoes:
- Este pacote agora cria do zero: VPC/subnets/NAT/ALB/ECS/RDS/ECR/S3.
- Onda 1 (Admin/Zelador): manter `enable_morador_module=false`.
- O frontend deve ser buildado com:
  - `VITE_ENABLE_MORADOR_PORTAL=false`
  - `VITE_ENABLE_MORADOR_MODULE=false`

## Cenario 3: Amplify (Frontend) + ECS (API)

Objetivo:
- Hospedar somente o frontend no AWS Amplify
- Manter API/backend no ECS em `api.<dominio>`

Arquivos de referencia:
- `amplify.yml`
- `infra/terraform/aws-amplify-frontend/README.md`
- `infra/terraform/aws-amplify-frontend/terraform.tfvars.example`
- `scripts/aws/render-techuser-amplify-tfvars.sh`
- `scripts/aws/render-techuser-production-amplify-tfvars.sh`

Ordem sugerida:
1. Garantir API disponível em ECS/ALB:
   - Exemplo: `https://api.techuser.com.br`
2. Entrar no módulo Terraform do Amplify:
   - `cd infra/terraform/aws-amplify-frontend`
3. Criar variáveis:
   - `cp terraform.tfvars.example terraform.tfvars`
   - ou gerar automaticamente:
     - `./scripts/aws/render-techuser-amplify-tfvars.sh`
     - produção:
       - `./scripts/aws/render-techuser-production-amplify-tfvars.sh`
4. Definir token GitHub no shell:
   - `export TF_VAR_github_access_token='SEU_TOKEN'`
5. Ajustar no `terraform.tfvars`:
   - `repository_url`
   - `vite_api_url`
   - `custom_domain_name`
   - `custom_domain_prefix`
6. Provisionar:
   - `terraform init`
   - `terraform plan`
   - `terraform apply`

Observacoes:
- O build do Amplify usa a pasta `frontend/` em monorepo.
- O template atual já considera:
  - `vite_enable_theme_toggle=true`
  - `vite_enable_estoque_module=true`
  - `vite_enable_camera_module=false`
  - `vite_enable_morador_portal=true`
  - `vite_enable_morador_module=true`
  - `vite_weather_*` configuráveis
- Opcionalmente, configure os canais WhatsApp do morador:
  - `vite_whatsapp_grupo_moradores`
  - `vite_whatsapp_casa_plan`
- Ajuste `branch_stage` conforme o ambiente:
  - `DEVELOPMENT` para `staging`
  - `PRODUCTION` para `prod`

## Modulo de Cameras (planejamento de deploy)

O modulo de cameras deve ser tratado como integracao hibrida:
- catalogo e autorizacao na AWS
- stream e gravacao no datacenter local

Variaveis previstas no backend:
- `ENABLE_CAMERA_MODULE`
- `CAMERA_GATEWAY_BASE_URL`
- `CAMERA_STREAM_MODE`
- `CAMERA_STREAM_TOKEN_TTL`
- `CAMERA_CONNECT_TIMEOUT_MS`
- `CAMERA_VENDOR_DEFAULT`

Variavel prevista no frontend:
- `VITE_ENABLE_CAMERA_MODULE`

Recomendacao de rede:
- gateway local com conectividade segura para a nuvem
- evitar exposicao publica direta do DVR/NVR
- preferir VPN site-to-site ou tunnel outbound

## Render oficial de tfvars (ECS API)

Scripts:
- `scripts/aws/render-techuser-staging-tfvars.sh`
- `scripts/aws/render-techuser-production-tfvars.sh`

Padrão atual:
- `staging`
  - desired count `1/1`
  - NAT único
  - RDS econômico
- `produção`
  - desired count `2/2`
  - sem NAT único
  - RDS com Multi-AZ e proteção habilitada

### Automacao por GitHub Actions (Frontend no Amplify)

Workflows:
- `.github/workflows/aws-deploy-amplify-frontend.yml`
- `.github/workflows/aws-deploy-amplify-frontend-production.yml`

Pre-requisitos no environment do GitHub (`staging`/`prod`):
- `vars.AWS_REGION`
- `vars.API_URL`
- `vars.AMPLIFY_APP_ID`
- opcional: `vars.AMPLIFY_BRANCH` (default `main`)
- `secrets.AWS_ROLE_TO_ASSUME`

Desenho recomendado:
- `staging` e `prod` em contas AWS diferentes
- cada environment do GitHub aponta para sua própria conta:
  - `staging` -> role OIDC e `AWS_ACCOUNT_ID` da conta atual
  - `prod` -> role OIDC e `AWS_ACCOUNT_ID` da conta de produção
- o código permanece no mesmo repositório; o isolamento fica no environment

Fluxo:
1. Valida `main`
2. Executa QA estático do login
3. Executa build do frontend
4. Assume a role AWS via OIDC
5. Dispara um `RELEASE` no Amplify e aguarda conclusão

Recomendação operacional:
- backend/API mudou em `staging`: rodar `AWS Deploy ECS API Staging`
- frontend web mudou em `staging`: rodar `AWS Deploy Amplify Frontend Staging`
- backend/API mudou em `prod`: rodar `AWS Deploy ECS API Production`
- frontend web mudou em `prod`: rodar `AWS Deploy Amplify Frontend Production`
- full-stack mudou: API primeiro, frontend depois

## DNS + ALB + ACM (matriz)

- Ver `infra/aws/ecs-rds-alb/alb-routing.matrix.md`

## Checklist de seguranca

- `ENABLE_SWAGGER=false` em producao
- `ENABLE_MORADOR_MODULE=false` em Onda 1
- `JWT_SECRET` forte e rotacionavel
- segredos fora do git (Secrets Manager/SSM)
- CORS restrito ao dominio real do frontend
- `CORS_ALLOW_PRIVATE_NETWORK=false` em produção
- `MAIL_MODE=smtp` com `MAIL_FROM`, `MAIL_HOST`, `MAIL_USER`, `MAIL_PASS` válidos
- Security Group backend permitindo trafego apenas do ALB
- RDS privado (sem acesso publico)

## Regra operacional para producao

- `producao` nao deve depender de `CloudShell` para:
  - gerar artefatos
  - manter clone sincronizado
  - publicar frontend
  - aplicar fluxo principal de deploy
- trilha oficial:
  - GitHub Actions para `ECS API` e `Amplify Frontend`
  - Terraform executado em pipeline ou estacao operacional controlada
- `CloudShell`:
  - diagnostico

## Configuração mínima do environment `prod` no GitHub

Variables:
- `AWS_REGION`
- `AWS_ACCOUNT_ID`
- `PROJECT_NAME`
- `API_URL`
- `AMPLIFY_APP_ID`
- opcional: `AMPLIFY_BRANCH`
- `VITE_ENABLE_THEME_TOGGLE`
- `VITE_ENABLE_ESTOQUE_MODULE`
- `VITE_WHATSAPP_GRUPO_MORADORES`
- `VITE_WHATSAPP_CASA_PLAN`
- `VITE_WEATHER_LAT`
- `VITE_WEATHER_LON`
- `VITE_WEATHER_LOCATION_LABEL`

Secrets:
- `AWS_ROLE_TO_ASSUME`

Recomendação:
- usar proteção de environment com aprovação manual para `prod`
  - verificacao manual
  - recuperacao pontual

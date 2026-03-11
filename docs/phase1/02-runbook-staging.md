# 02 - Runbook de Aplicacao em Staging

## 1. Preparacao

1. Validar AWS account e permissao da role atual.
2. Garantir certificado ACM valido para:
   - `app.<dominio>`
   - `api.<dominio>`
3. Criar parametros SSM/Secrets para backend.
4. Publicar imagens no ECR (frontend/backend).

## 2. Configurar Terraform

1. Entrar no modulo:
   - `cd infra/terraform/aws-ecs-alb`
2. Criar arquivo local:
   - `cp terraform.tfvars.example terraform.tfvars`
3. Ajustar no `terraform.tfvars`:
   - `project_name`, `environment`
   - `app_domain`, `api_domain`
   - `certificate_arn`
   - `backend_container_image`, `frontend_container_image`
   - `backend_secret_arns`
   - `db_password`
   - `media_bucket_name`
4. Confirmar Onda 1:
   - `enable_morador_module = false`

## 3. Provisionamento

1. `terraform init`
2. `terraform fmt -recursive`
3. `terraform validate`
4. `terraform plan`
5. `terraform apply`

## 4. Pos-deploy

1. Executar migrations no backend em staging:
   - via workflow `.github/workflows/aws-deploy-ecs.yml` (step `Run backend database migrations`) ou
   - manual:
     - `AWS_REGION=<regiao> ECS_CLUSTER=<cluster> ECS_SERVICE_BACKEND=<service_backend> BACKEND_IMAGE=<backend_image_uri> ./scripts/aws/run-backend-migrations.sh`
2. Validar health checks:
   - `https://api.<dominio>/health`
   - `https://app.<dominio>/health`
3. Validar login por portal:
   - Sindico/Admin: permitido
   - Zelador: permitido
   - Morador: oculto/bloqueado
4. Validar fluxo de tarefa Admin -> Zelador -> Admin.

## 4.1 Deploy automatizado por GitHub Actions (opcional)

Workflow:
- `.github/workflows/aws-deploy-ecs.yml`

Configurar no ambiente `staging` do GitHub:
- `vars.AWS_REGION`
- `vars.AWS_ACCOUNT_ID`
- `vars.PROJECT_NAME` (opcional, default `app-condo-darly`)
- `vars.API_URL` (ex: `https://api.seudominio.com`)
- `secrets.AWS_ROLE_TO_ASSUME` (OIDC role ARN)

Executar `workflow_dispatch` com:
- `enable_morador_module=false` (Onda 1)

Para operar suspensão/retomada do ambiente `staging`, usar o workflow:
- `.github/workflows/staging-suspend-resume.yml`

Inputs do `workflow_dispatch`:
- `action=start` ou `action=stop`
- `stop_rds=true` para parar/iniciar o RDS junto com a operação
- `wait_for_ready=true` para aguardar estabilização do ambiente

## 5. Criterio de saida da fase

- Infra aplicada sem drift
- App e API estaveis com health green
- Segregacao de modulo confirmada
- Evidencias registradas para aprovacao do cliente

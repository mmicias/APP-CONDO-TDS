# Runbook de Nova Conta AWS com Terraform

> Documento legado de migracao. O freeze operacional atual da demo usa `ECS/ALB` como trilha publica principal.

## Objetivo

Usar Terraform como trilha principal para recriar a infraestrutura do projeto em uma conta AWS nova, com o mínimo possível de configuração manual espalhada.

Este runbook cobre:

- backend/API em ECS/ALB/RDS/ECR
- frontend web em Amplify
- apontamentos de domínio
- integrações que continuam fora do Terraform

## Escopo recomendado

### Provisionar com Terraform

- VPC
- subnets
- internet gateway
- NAT gateway
- route tables
- security groups
- CloudWatch logs
- ALB
- ECS cluster e services
- ECR
- RDS PostgreSQL
- bucket S3 de mídias
- Amplify App e branch
- domínio do frontend no Amplify, se aplicável
- registro DNS da API, se habilitado no módulo ECS

### Tratar fora do Terraform

- `environments`, `vars` e `secrets` do GitHub
- trust policy OIDC para o repo novo
- token GitHub usado pelo Terraform do Amplify
- seed inicial do banco
- migrations iniciais do backend
- certificados ACM, se você preferir criar/validar antes
- parâmetros SSM do backend

## Ordem correta de implantação

1. Definir domínio e subdomínios do ambiente novo.
2. Garantir hosted zone no Route53.
3. Emitir/validar certificado ACM para `app.<dominio>` e `api.<dominio>`.
4. Criar parâmetros SSM mínimos do backend.
5. Publicar imagens base no ECR.
6. Aplicar Terraform do ECS/ALB.
7. Rodar migrations e seed.
8. Aplicar Terraform do Amplify.
9. Ajustar GitHub Actions para a conta nova.
10. Validar smoke test.

## Módulos Terraform ativos no projeto

### Backend/API

Módulo:

- [aws-ecs-alb](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/infra/terraform/aws-ecs-alb)

Documentação:

- [README.md](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/infra/terraform/aws-ecs-alb/README.md)

Esse módulo já cobre a espinha principal da conta nova para a API.

### Frontend

Módulo:

- [aws-amplify-frontend](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/infra/terraform/aws-amplify-frontend)

Documentação:

- [README.md](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/infra/terraform/aws-amplify-frontend/README.md)

Esse módulo já cobre o app Amplify, branch e variáveis de build.

## Pré-requisitos da conta nova

Antes do primeiro `terraform apply`, confirme:

- AWS CLI autenticado na conta nova
- Terraform `>= 1.6`
- domínio disponível para apontamento
- hosted zone no Route53
- certificado ACM válido
- política de naming do ambiente definida

Sugestão mínima para a conta nova:

- `project_name = "app-condo-tds"`
- `environment = "staging"`
- `app_domain = "app.tds.techuser.com.br"`
- `api_domain = "api.tds.techuser.com.br"`

## Preflight da conta nova

Usar:

- [preflight-aws-info.sh](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/scripts/aws/preflight-aws-info.sh)

Exemplo:

```bash
AWS_PROFILE=novo-ambiente \
AWS_REGION=us-east-1 \
APP_DOMAIN=app.seudominio.com \
API_DOMAIN=api.seudominio.com \
ROOT_DOMAIN=seudominio.com \
SSM_PREFIX=/app-condo-tds/staging/backend \
MEDIA_BUCKET_NAME=app-condo-tds-staging-midias-001 \
bash scripts/aws/preflight-aws-info.sh
```

Esse passo ajuda a validar:

- conta AWS correta
- hosted zone
- certificado ACM
- parâmetros SSM mínimos
- bucket de mídia, se já existir

## Backend/API via Terraform

### 1. Preparar imagens

O módulo ECS precisa de imagens válidas para frontend e backend.

Se o ECR ainda não existir, a primeira estratégia prática é:

1. ajustar `terraform.tfvars` com tags provisórias válidas
2. aplicar infraestrutura
3. publicar imagens reais
4. atualizar tfvars ou usar script de sync

Arquivos úteis:

- [terraform.tfvars.example](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/infra/terraform/aws-ecs-alb/terraform.tfvars.example)
- [sync-ecs-image-tfvars.sh](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/scripts/aws/sync-ecs-image-tfvars.sh)

### 2. Preparar segredos do backend

O módulo espera ARNs de SSM para:

- `DATABASE_URL`
- `JWT_SECRET`
- `MAIL_HOST`
- `MAIL_PORT`
- `MAIL_USER`
- `MAIL_PASS`

O caminho padrão recomendado para a conta nova é:

- `/app-condo-tds/staging/backend/...`

Referência:

- [render-techuser-staging-tfvars.sh](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/scripts/aws/render-techuser-staging-tfvars.sh)

### 3. Gerar ou editar `terraform.tfvars`

Base:

- [terraform.tfvars.example](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/infra/terraform/aws-ecs-alb/terraform.tfvars.example)

Campos mais importantes:

- `aws_region`
- `project_name`
- `environment`
- `app_domain`
- `api_domain`
- `certificate_arn`
- `route53_zone_id`
- `backend_container_image`
- `frontend_container_image`
- `backend_secret_arns`
- `db_password`
- `media_bucket_name`

Templates prontos para esse cenário:

- [terraform.tds-staging.tfvars.example](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/infra/terraform/aws-ecs-alb/terraform.tds-staging.tfvars.example)
- [terraform.tds-staging.tfvars.example](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/infra/terraform/aws-amplify-frontend/terraform.tds-staging.tfvars.example)

Arquivos reais de ambiente:

- `terraform.tds-staging.tfvars`
- `backend-staging.hcl`

Esses arquivos devem permanecer locais e estao ignorados no Git.

### 4. Aplicar o módulo

```bash
cd infra/terraform/aws-ecs-alb
terraform init -backend-config=backend-staging.hcl
terraform fmt -recursive
terraform validate
terraform plan -var-file=terraform.tds-staging.tfvars
terraform apply
```

### 5. Pós-apply do backend

Depois da infraestrutura subir:

- rodar migrations
- rodar seed
- validar `/health`

Scripts úteis:

- [run-backend-migrations.sh](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/scripts/aws/run-backend-migrations.sh)
- [seed-admin-user.sh](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/scripts/aws/seed-admin-user.sh)

## Frontend via Terraform

### 1. Preparar o token GitHub

O módulo Amplify espera:

- `TF_VAR_github_access_token`

Estratégia recomendada:

- tentar primeiro um `Fine-grained PAT`
- restringir ao repositório `mmicias/APP-CONDO-TDS`
- começar com:
  - `Contents: Read-only`
  - `Metadata: Read-only`

Se o Amplify não aceitar esse formato/permissão no bootstrap:

- usar temporariamente um `Classic PAT` com escopo `repo`
- concluir a criação da app
- depois rotacionar ou remover o token conforme o modelo final de operação

Uso no shell:

```bash
export TF_VAR_github_access_token='SEU_TOKEN_GITHUB'
```

Referência:

- [README.md](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/infra/terraform/aws-amplify-frontend/README.md)

### 2. Preparar `terraform.tfvars`

Base:

- [terraform.tfvars.example](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/infra/terraform/aws-amplify-frontend/terraform.tfvars.example)

Campos principais:

- `repository_url = "https://github.com/mmicias/APP-CONDO-TDS"`
- `branch_name = "main"`
- `vite_api_url`
- `custom_domain_name`
- `custom_domain_prefix`

Arquivos prontos para esse cenário:

- [terraform.tds-staging.tfvars.example](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/infra/terraform/aws-amplify-frontend/terraform.tds-staging.tfvars.example)

Os arquivos reais de ambiente do Amplify tambem devem permanecer locais e fora do Git.

### 3. Aplicar o módulo

```bash
cd infra/terraform/aws-amplify-frontend
terraform init -backend-config=backend-staging.hcl
terraform validate
terraform plan -var-file=terraform.tds-staging.tfvars
terraform apply
```

### 4. Resultado esperado

O módulo cria:

- Amplify App
- Amplify branch
- variáveis `VITE_*`
- associação de domínio customizado, se configurada

## Estratégia recomendada de implantação

## Freeze atual da demo

No estado congelado da demo:

- `api.tds.techuser.com.br` roda em ECS/ALB
- `app.tds.techuser.com.br` roda em ECS/ALB
- o módulo do Amplify permanece somente como trilha futura de investigação
- não promover Amplify antes de uma rodada dedicada de correção

### Passo 1

Subir a API primeiro via Terraform em ECS/ALB.

### Passo 2

Validar:

- `https://api.<dominio>/health`
- migrations
- seed

### Passo 3

Subir o frontend via Terraform no Amplify.

### Passo 4

Validar:

- login
- tenant
- portal do morador
- ocorrências
- ouvidoria

## O que ainda precisa ser configurado fora do Terraform

### GitHub Actions

Continuam manuais:

- `environments` `staging` e `prod`
- `vars`
- `secrets`

Referências:

- [github-actions-new-repo-bootstrap.md](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/docs/legacy/migration/github-actions-new-repo-bootstrap.md)
- [github-vars-secrets-migration-checklist.md](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/docs/legacy/migration/github-vars-secrets-migration-checklist.md)

### OIDC

Mesmo usando Terraform para a infra principal, a role assumida pelo GitHub Actions precisa confiar no repo novo:

- `mmicias/APP-CONDO-TDS`

### SSM

Os parâmetros do backend precisam existir antes do deploy funcionar corretamente.

### SES / e-mail

Se o ambiente novo for mandar e-mail real, revisar:

- [setup-ses.sh](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/scripts/aws/setup-ses.sh)

## Riscos e observações

### Imagens de container

O módulo ECS precisa de imagens válidas. Em conta nova, esse costuma ser o primeiro ponto de atrito.

### ACM e DNS

Se o certificado ou hosted zone não estiverem prontos, o apply pode bloquear a entrada pública do ambiente.

### Amplify

O módulo Amplify depende de token GitHub e conexão com o repo novo.

### State remoto

Para operação séria, usar backend remoto de Terraform com:

- S3
- DynamoDB lock

Se isso ainda não existir na conta nova, o primeiro ciclo pode usar state local com bastante cuidado, mas o ideal é criar o backend remoto cedo.

## Sequência mínima recomendada

1. preflight da conta nova
2. criar SSM e certificado
3. aplicar `aws-ecs-alb`
4. publicar imagens e ajustar referências
5. rodar migrations/seed
6. aplicar `aws-amplify-frontend`
7. configurar GitHub Actions
8. abrir PR de teste e validar deploy automático depois

## Referências

- [infra/terraform/aws-ecs-alb/README.md](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/infra/terraform/aws-ecs-alb/README.md)
- [infra/terraform/aws-amplify-frontend/README.md](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/infra/terraform/aws-amplify-frontend/README.md)
- [github-actions-new-repo-bootstrap.md](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/docs/legacy/migration/github-actions-new-repo-bootstrap.md)
- [deploy-checklist-demo.md](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/docs/deploy-checklist-demo.md)

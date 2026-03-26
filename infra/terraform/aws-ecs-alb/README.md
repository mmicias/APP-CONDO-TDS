# Terraform - AWS Foundation (Fase 1)

Pacote de infraestrutura para provisionar o ambiente base da solução SaaS em AWS:
- VPC do zero (subnets public/private app/private db)
- ALB único com HTTPS (host-based routing para app e api)
- ECS Fargate para o `backend` e, opcionalmente, para o `frontend`
- RDS PostgreSQL privado (Multi-AZ configurável)
- ECR para imagens
- S3 de mídias com lifecycle de 30 dias
- IAM mínimo para execução de tasks e leitura de segredos

## Pré-requisitos

1. Terraform >= `1.6`
2. AWS CLI autenticado na conta/role correta
3. Hosted zone já existente no Route53 (se for criar DNS por Terraform)
4. Certificado ACM já emitido para `app_domain` e `api_domain`
5. Segredos no SSM/Secrets Manager para o backend

## Deploy recomendado (staging)

1. Entre no diretório:
   - `cd infra/terraform/aws-ecs-alb`
2. Gere arquivo de variáveis:
   - `cp terraform.tfvars.example terraform.tfvars`
3. Ajuste os campos obrigatórios no `terraform.tfvars`:
   - `certificate_arn`
   - `backend_container_image`
   - `frontend_container_image` apenas se `enable_frontend_ecs = true`
   - `backend_secret_arns`
   - `db_password`
   - `media_bucket_name`
   - staging enxuto recomendado quando frontend está no Amplify:
     - `enable_frontend_ecs = false`
     - `create_route53_records = false`
     - `create_app_route53_record = false`
     - `create_api_route53_record = true`
     - `frontend_desired_count = 0`
   - As imagens devem ter tag valida (nao pode `:`, `:None` ou vazio) quando o respectivo servico ECS estiver habilitado
   - Opcional (na raiz do repo): `AWS_REGION=us-east-1 PROJECT_NAME=app-condo-darly TFVARS_FILE=infra/terraform/aws-ecs-alb/terraform.tfvars ./scripts/aws/sync-ecs-image-tfvars.sh`
4. Inicialize:
   - `terraform init`
5. Valide e veja plano:
   - `terraform fmt -recursive`
   - `terraform validate`
   - `terraform plan`
6. Aplique:
   - `terraform apply`

## Onda 1 e Onda 2

- Onda 1 (Admin/Zelador):
  - `enable_morador_module = false`
  - no frontend, build com:
    - `VITE_ENABLE_MORADOR_PORTAL=false`
    - `VITE_ENABLE_MORADOR_MODULE=false`
- Onda 2 (ativar Morador):
  - `enable_morador_module = true`
  - novo build frontend com flags `true`

## Topologia recomendada

- `backend` em ECS + ALB
- `frontend` em Amplify
- `enable_frontend_ecs = false` no Terraform quando o frontend nao precisar mais do ALB
- nesse modo, o listener HTTPS do ALB continua atendendo a API e responde `404` no host default em vez de manter um frontend ECS ocioso

## Segurança aplicada neste pacote

- Tasks ECS sem IP público
- Backend acessível apenas via ALB
- RDS privado (sem acesso público)
- Bucket S3 privado com bloqueio público total e TLS obrigatório
- Segredos via `secrets` no ECS (SSM/Secrets Manager)
- Logs com retenção configurável
- `rds.force_ssl = 1`

## Observações de produção

- Mantenha `db_skip_final_snapshot = false`
- Mantenha `db_deletion_protection = true`
- Mantenha `media_bucket_force_destroy = false`
- Use state remoto (S3 + DynamoDB lock)
- Restrinja `push_topic_arns` para ARNs reais (evite `*`)
- Não use o CloudShell como trilha principal de produção. O caminho oficial deve ser:
  - GitHub Actions para build/deploy
  - Terraform executado em pipeline ou ambiente operacional estável
  - CloudShell apenas para diagnóstico e recuperação manual

## Perfis sugeridos por ambiente

- `staging`
  - `backend_desired_count = 1`
  - `enable_frontend_ecs = false`
  - `frontend_desired_count = 0`
  - `single_nat_gateway = true`
  - `db_instance_class = "db.t4g.micro"`
  - `db_multi_az = false`
- `produção`
  - `backend_desired_count = 2`
  - `enable_frontend_ecs = false`
  - `frontend_desired_count = 0`
  - `single_nat_gateway = false`
  - `db_instance_class = "db.t4g.medium"`
  - `db_multi_az = true`
  - `db_deletion_protection = true`

## Perfil inicial de conta nova/free tier

- Para conta com restrições de free tier, use staging com:
  - `db_instance_class = "db.t3.micro"`
  - `db_allocated_storage = 20`
  - `db_max_allocated_storage = 20`
  - `db_multi_az = false`
  - `db_backup_retention_days = 0`
  - `db_enable_performance_insights = false`

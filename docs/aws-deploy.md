# Deploy AWS - Cenarios Oficiais

## Cenario 1: EC2 + Docker Compose + Dominio Unico

Arquivos de referencia:
- `infra/aws/ec2-single-domain/.env.production.example`
- `infra/aws/ec2-single-domain/nginx.single-domain.conf.example`

Passos:
1. Copiar env:
   - `cp infra/aws/ec2-single-domain/.env.production.example .env`
2. Ajustar segredos e dominio real.
3. Subir stack:
   - `docker compose --env-file .env up -d --build`
4. Configurar Nginx host (opcional, recomendado) para expor `/api`.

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

Ordem sugerida:
1. Popular SSM/Secrets
2. Registrar task definitions
3. Criar target groups/listeners
4. Criar/atualizar ECS services

### Automacao por Terraform

Pacote baseline criado em:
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
3. `terraform init`
4. `terraform plan`
5. `terraform apply`

## DNS + ALB + ACM (matriz)

- Ver `infra/aws/ecs-rds-alb/alb-routing.matrix.md`

## Checklist de seguranca

- `ENABLE_SWAGGER=false` em producao
- `JWT_SECRET` forte e rotacionavel
- segredos fora do git (Secrets Manager/SSM)
- CORS restrito ao dominio real do frontend
- Security Group backend permitindo trafego apenas do ALB
- RDS privado (sem acesso publico)

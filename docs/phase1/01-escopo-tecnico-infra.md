# 01 - Escopo Tecnico da Infraestrutura (Fase 1)

## Stack IaC alvo

Diretorio:
- `infra/terraform/aws-ecs-alb/`

Recursos provisionados:
- VPC dedicada
- Subnets por camada (publica, privada app, privada db)
- Internet Gateway + NAT Gateway
- ALB unico com TLS (ACM) e host-based routing
- ECS Fargate:
  - service `frontend`
  - service `backend`
- ECR para imagens `frontend` e `backend`
- RDS PostgreSQL privado (Multi-AZ configuravel)
- S3 para midias de atividade com lifecycle de 30 dias
- IAM de execution role/task role com principio de minimo privilegio
- CloudWatch Logs (retencao configuravel)

## Segregacao e rollout

- Onda 1: `ADMIN` + `ZELADOR`
- Morador desativado:
  - backend: `ENABLE_MORADOR_MODULE=false`
  - frontend: `VITE_ENABLE_MORADOR_PORTAL=false` e `VITE_ENABLE_MORADOR_MODULE=false`

## Controles de seguranca aplicados

- Backend sem acesso publico direto (somente via ALB)
- RDS sem acesso publico
- Security Groups por camada
- TLS obrigatorio no ALB
- Segredos no ECS via SSM/Secrets Manager
- Bucket S3 privado + bloqueio publico + obrigacao de HTTPS
- `rds.force_ssl=1`

## Retencao de dados (30 dias)

- Midias (antes/depois) em bucket dedicado
- Lifecycle S3 com expiracao automatica em 30 dias
- Base preparada para complemento na Fase 3 (limpeza de registros relacionais + auditoria)

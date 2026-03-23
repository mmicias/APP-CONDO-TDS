# Deploy AWS

## Estado atual

O projeto opera hoje com separação clara entre API e frontend:

- API/backend:
  - ECS/Fargate
- frontend web:
  - AWS Amplify
- apresentações e materiais comerciais:
  - S3 + CloudFront

## Estratégia por ambiente

### Staging

- conta AWS atual
- API em ECS
- frontend em Amplify
- domínio web principal já validado

### Produção

Recomendação já assumida:

- conta AWS separada
- environment `prod` separado no GitHub
- role OIDC separada
- deploy manual com aprovação

## Workflows principais

### Staging

- `Staging | ECS API Deploy`
- `Staging | Amplify Frontend Deploy`

### Produção

- `Production | ECS API Deploy`
- `Production | Amplify Frontend Deploy`

### Outros

- `CI QA`
- `Security Baseline`
- `Presentations | Publish Static Materials`
- `Presentations | Configure Basic Auth`
- `Staging | Android App Build`

Checklist operacional recomendada:

- `docs/deploy-checklist-demo.md`

## Regra operacional correta

### Mudança só de backend

- rodar `Staging | ECS API Deploy`

### Mudança só de frontend

- rodar `Staging | Amplify Frontend Deploy`

### Mudança full-stack

1. API
2. frontend

## Terraform

Pacotes ativos:

- `infra/terraform/aws-ecs-alb/`
- `infra/terraform/aws-amplify-frontend/`

Scripts de render:

- `scripts/aws/render-techuser-staging-tfvars.sh`
- `scripts/aws/render-techuser-production-tfvars.sh`
- `scripts/aws/render-techuser-amplify-tfvars.sh`
- `scripts/aws/render-techuser-production-amplify-tfvars.sh`

## Importante sobre CloudShell

CloudShell não é trilha principal de produção.

Uso correto:

- diagnóstico
- inspeção
- execução pontual

Não usar CloudShell como peça central para:

- build de produção
- sync obrigatório do código
- publicação principal de frontend
- operação crítica de go-live

## Presentations

Subdomínio dedicado:

- `https://presentations.techuser.com.br`

Proteção:

- CloudFront + basic auth

## Suspender staging fora do horário

Scripts operacionais:

- `scripts/aws/stop-staging.sh`
- `scripts/aws/start-staging.sh`

Workflow GitHub Actions:

- `Staging | Suspend and Resume`

Uso recomendado:

```bash
bash scripts/aws/stop-staging.sh
```

Para religar:

```bash
bash scripts/aws/start-staging.sh
```

Também pode ser executado pelo GitHub Actions:

- manualmente com `workflow_dispatch`

Observação operacional:

- o agendamento automático de suspensão/retomada está desativado
- a operação de `staging` deve ser feita manualmente via `workflow_dispatch` ou pelos scripts locais

O que esses scripts fazem:

- escalam o backend ECS de `staging` para `0`
- salvam o `desired_count` atual no SSM
- param a instância RDS de `staging` quando aplicável

Observação importante:

- o frontend principal atual roda no Amplify
- o serviço `frontend-svc` no ECS é legado e não faz parte do fluxo normal
- por padrão, o workflow de suspensão/retomada não gerencia mais o frontend ECS
- se algum dia esse serviço precisar voltar ao fluxo, use:
  - `MANAGE_ECS_FRONTEND=true` no environment `staging`

O que continua gerando custo:

- ALB
- NAT Gateway
- IP público
- recursos de rede e monitoramento

Observação:

- o RDS parado reinicia automaticamente após alguns dias, conforme regra do serviço
- isso é um mecanismo de economia parcial, não desligamento completo da stack

## Módulo de câmeras

O módulo de câmeras deve ser tratado como arquitetura híbrida:

- controle, RBAC e auditoria na AWS
- stream e gravação no ambiente local do condomínio

Isso afeta deploy e operação:

- a API cloud pode ser publicada independentemente
- a funcionalidade completa depende do gateway local real

## Pendências antes de produção

- criar conta AWS de produção
- provisionar infra `prod`
- configurar environment `prod` no GitHub
- configurar app Amplify de produção
- executar checklist final de go-live

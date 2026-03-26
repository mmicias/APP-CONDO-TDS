# Deploy AWS

## Estado atual

Freeze operacional atual para `staging` e demo:

- API/backend:
  - ECS/Fargate
- frontend web:
  - ECS/Fargate
  - servido pelo mesmo ALB publico
- apresentações e materiais comerciais:
  - S3 + CloudFront

Observação importante:

- a trilha `Amplify` foi mantida apenas para investigação futura
- o workflow do Amplify está congelado e não faz parte do caminho oficial da demo

## Estratégia por ambiente

### Staging

- conta AWS atual
- API em ECS
- frontend em ECS
- domínios ativos:
  - `https://app.tds.techuser.com.br`
  - `https://api.tds.techuser.com.br`

### Produção

Recomendação já assumida:

- conta AWS separada
- environment `prod` separado no GitHub
- role OIDC separada
- deploy manual com aprovação

## Workflows principais

### Staging

- `Staging | ECS App Deploy`
- `Staging | Amplify Frontend Deploy (Paused)`

### Produção

- `Production | ECS App Deploy`
- `Production | Amplify Frontend Deploy (Paused)`

### Outros

- `CI QA`
- `Security Baseline`
- `Presentations | Publish Static Materials`
- `Presentations | Configure Basic Auth`
- `Staging | Android App Build`

Checklist operacional recomendada:

- `docs/deploy-checklist-demo.md`
- `docs/legacy/migration/github-actions-new-repo-bootstrap.md`
- `docs/legacy/migration/aws-new-account-terraform-runbook.md`

## Regra operacional correta

### Mudança só de backend

- rodar `Staging | ECS App Deploy`

### Mudança só de frontend

- rodar `Staging | ECS App Deploy`

### Mudança full-stack

1. `Staging | ECS App Deploy`

## Terraform

Pacotes ativos:

- `infra/terraform/aws-ecs-alb/`
- `infra/terraform/aws-amplify-frontend/`

Observação de freeze:

- `aws-ecs-alb` é o módulo operacional ativo da demo
- `aws-amplify-frontend` permanece no repositório, mas fora da trilha crítica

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

- no freeze atual, o frontend principal roda no ECS
- o serviço `frontend-svc` faz parte do caminho oficial da demo
- ao suspender `staging`, considerar backend e frontend juntos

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
- decidir hosting final de frontend antes de automatizar `prod`
- executar checklist final de go-live

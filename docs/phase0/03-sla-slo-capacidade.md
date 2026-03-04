# Fase 0 - SLA, SLO e Capacidade Inicial

Data de consolidacao: 27/02/2026

## 1. Objetivo

Definir metas operacionais iniciais para producao SaaS, com foco em:
- disponibilidade da aplicacao
- desempenho de APIs criticas
- entrega de notificacoes push
- capacidade inicial para planejamento de custos

## 2. SLA de negocio (producao)

- SLA mensal plataforma (web + mobile API): `99,5%`
- Janela de manutencao programada:
  - domingo, 01:00-03:00 (UTC-3), com aviso previo

## 3. SLO tecnicos

## 3.1 Backend API

- disponibilidade API: `>= 99,7%`
- latencia `p95` endpoints leitura: `< 500ms`
- latencia `p95` endpoints escrita: `< 900ms`
- taxa de erro 5xx: `< 1,0%`

## 3.2 Fluxo de tarefas (Admin x Zelador)

- criacao de tarefa (p95): `< 1,2s`
- mudanca de status (p95): `< 800ms`
- persistencia de relatorio final (p95): `< 1,5s`

## 3.3 Push notifications

- entrega em ate 60s: `>= 95%`
- entrega em ate 180s: `>= 99%`
- perda definitiva de notificacao: `< 0,1%` (com retry e DLQ)

## 3.4 Upload de midia

- sucesso de upload (arquivos validos): `>= 99%`
- tempo `p95` upload ate 20MB: `< 8s` (rede 4G/5G variavel)

## 4. SLI (indicadores de medicao)

- `availability_api`
- `http_p95_read_ms`
- `http_p95_write_ms`
- `http_5xx_rate`
- `push_delivery_lt_60s_ratio`
- `push_delivery_lt_180s_ratio`
- `upload_success_ratio`
- `task_status_transition_latency_ms`

## 5. Capacidade inicial (baseline de planejamento)

Premissas iniciais:
- tenants ativos: `20`
- usuarios licenciados totais: `2.000`
- usuarios simultaneos pico: `120`
- tarefas por dia: `600`
- anexos por tarefa (media): `3`
- tamanho medio por anexo: `6MB`

Volume estimado diario de midia:
- `600 * 3 * 6MB = 10,8GB/dia`

Com retencao de 30 dias:
- `~324GB` de objetos ativos de midia (antes de compressoes e deduplicacao)

## 6. Politicas de escalabilidade

- ECS service autoscaling por CPU/Memory
- scale-out quando:
  - CPU > 60% por 5 min
  - Memory > 70% por 5 min
- minimo recomendado inicial:
  - backend: 2 tasks
  - frontend: 2 tasks

## 7. RPO e RTO

- RPO alvo: `<= 15 min`
- RTO alvo: `<= 60 min`

Implementacao recomendada:
- RDS Multi-AZ + backups + PITR
- Infra como codigo (Terraform)
- runbook de failover e rollback

## 8. Alertas obrigatorios

- API indisponivel > 2 min
- erro 5xx > 2% por 5 min
- fila de notificacao com atraso > 60s
- falha de job de retencao diaria
- uso de storage > 80% do previsto

## 9. Criterios de aceite

- SLOs definidos e publicos para time tecnico
- SLIs mapeados em dashboards CloudWatch
- alertas configurados para todos os itens criticos
- capacidade inicial documentada para aprovisionamento AWS

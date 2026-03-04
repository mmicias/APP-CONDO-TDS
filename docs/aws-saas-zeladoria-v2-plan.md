# Plano Mestre - AWS SaaS + Zeladoria V2

## 1) Objetivo

Entregar a solucao como SaaS (licenca por usuario), com:
- Web app (React) e app mobile (Android/iOS via Capacitor)
- Ambiente AWS pronto para producao
- Modulos Admin e Zelador segregados por perfil
- Fluxo completo de tarefas com push em tempo real
- Retencao de dados de atividade por 30 dias com descarte seguro

## 2) Estado atual (baseline)

Ja existe no projeto:
- Backend NestJS + Prisma + PostgreSQL
- Frontend React + Vite + Capacitor
- Deploy base AWS (ECS/RDS/ALB) em `infra/`
- Modulo Zeladoria funcional (status basico)
- RBAC com perfis `ADMIN`, `MORADOR`, `ZELADOR`

Gaps para esta demanda:
- Falta multi-tenant SaaS (condominio/licenca por usuario)
- Falta fluxo funcional completo Admin <-> Zelador (com anexos antes/depois e avaliacao)
- Push real ainda nao implementado (hoje apenas log)
- Falta automacao formal de descarte de dados em 30 dias
- Terraform atual e baseline, ainda sem hardening completo de producao

---

## 3) Requisitos funcionais (Zeladoria V2)

## 3.0 Tela de login por portal

Opcoes na tela de login:
- `Login Morador` (acesso apenas perfil `MORADOR`)
- `Login Zelador` (acesso apenas perfil `ZELADOR`)
- `Login Sindico` (acesso apenas perfil `ADMIN`)

Regra:
- backend valida credenciais + portal selecionado
- tentativa de portal divergente deve falhar

### 3.1 Modulo Admin (Solicitante)

Admin/Sindico deve poder criar tarefa com:
- Titulo da tarefa (obrigatorio)
- Descricao da tarefa (obrigatorio)
- Foto/Video (opcional)
- Local da tarefa (obrigatorio, select com opcoes fixas)

Opcoes de local:
- Salao de Festas 1
- Salao de Festas 2
- Playground
- Academia
- Coworking
- Espaco Pet
- Car Wash
- Piscina
- Quadra de esportes
- Redario
- Horta Vertical
- Estacionamento
- Caixa d'agua
- Compartimento de Gas 1
- Compartimento de Gas 2
- Compartimento de Gas 3
- Portaria Pedestre e Veiculos
- Bloco A
- Bloco B
- Bloco C
- Bloco D
- Bloco E
- Bloco F
- Bloco G

Avaliacao da tarefa finalizada:
- Nota: `EXCELENTE` ou `BOM`
- Comentario (obrigatorio para `BOM`; opcional para `EXCELENTE`)

### 3.2 Modulo Zelador (Executor)

Fluxo de status obrigatorio:
1. `RECEBIDA` (quando o zelador visualizar a tarefa)
2. `TRABALHANDO` (quando iniciar execucao)
3. `FINALIZADA` (quando concluir)

Para finalizar, deve preencher relatorio:
- Hora de inicio (auto ao iniciar)
- Hora de termino (auto ao finalizar)
- Descricao da atividade executada
- Observacao (campo livre para impedimento/atraso)
- Midias de antes/depois (foto/video)

### 3.3 Comunicacao entre modulos

- Admin nao visualiza tela operacional do Zelador
- Zelador nao visualiza telas administrativas
- Ambos podem consultar apenas dados autorizados por tenant + role

### 3.4 Notificacoes push (obrigatorias)

Eventos minimos:
- Admin cria tarefa -> push para Zelador
- Zelador muda para `RECEBIDA` -> push para Admin
- Zelador muda para `TRABALHANDO` -> push para Admin
- Zelador muda para `FINALIZADA` -> push para Admin
- Admin avalia tarefa -> push para Zelador

---

## 4) Modelo de dados alvo (resumo)

## 4.1 SaaS / tenant

Novas entidades:
- `Tenant` (condominio/cliente)
- `TenantUser` ou campo `tenantId` em `User`
- `Plan`/`Subscription` (licenca por usuario)
- `AuditLog` (trilha de acoes criticas)

Regra:
- Toda entidade de negocio deve ter `tenantId`
- Toda query deve filtrar por `tenantId` + `role`

## 4.2 Zeladoria V2

Evoluir `ZeladoriaTarefa` para:
- `status`: `RECEBIDA | TRABALHANDO | FINALIZADA`
- `solicitanteId` (Admin/Sindico)
- `executorId` (Zelador)
- `local` (enum padronizado)
- `descricaoExecucao`
- `observacaoExecucao`
- `startedAt`, `finishedAt`
- `avaliacaoNota`, `avaliacaoComentario`, `avaliadoEm`
- `tenantId`

Nova tabela de anexos:
- `ZeladoriaTarefaMidia`
  - `tarefaId`
  - `tipo`: `SOLICITACAO | ANTES | DEPOIS`
  - `mimeType`
  - `url` (S3)
  - `createdAt`

---

## 5) Arquitetura AWS alvo (producao)

## 5.1 Conta e governanca

- AWS Organizations (se houver mais de uma conta)
- IAM Identity Center (SSO)
- CloudTrail organizacional
- AWS Config + Security Hub + GuardDuty
- KMS CMKs para dados sensiveis

## 5.2 Rede

- VPC em 2 ou 3 AZ
- Subnets publicas: ALB, NAT
- Subnets privadas app: ECS
- Subnets privadas db: RDS
- NACL padrao restritiva + Security Groups por camada

## 5.3 Runtime

- ECS Fargate:
  - Service `backend`
  - Service `frontend`
- ECR para imagens
- ALB HTTPS (ACM)
- Route53 para dominio
- WAF na frente do ALB

## 5.4 Dados

- RDS PostgreSQL Multi-AZ
- Backups automaticos + PITR
- S3 para midias (fotos/videos)
- S3 Lifecycle para expirar objetos de atividade em 30 dias

## 5.5 Mensageria e push

- SNS Mobile Push (FCM/APNs) para notificacoes transacionais
- SQS (opcional) para desacoplar notificacoes em lote

## 5.6 Observabilidade

- CloudWatch Logs (retencao definida)
- CloudWatch Metrics + Alarms
- X-Ray ou OpenTelemetry
- Alertas para erro 5xx, latencia, fila e falha de deploy

---

## 6) Seguranca (obrigatorio)

- JWT curto + refresh token rotativo (recomendado)
- RBAC estrito por `role`
- Isolamento por `tenantId`
- TLS 1.2+ fim a fim
- Criptografia em repouso:
  - RDS (KMS)
  - S3 (SSE-KMS)
  - Secrets (SSM/Secrets Manager)
- Upload com validacao de MIME/extensao/tamanho
- URL assinada para download de midia
- Rate limit + WAF managed rules
- Auditoria de alteracoes de status e avaliacao

---

## 7) Retencao e descarte seguro (30 dias)

Escopo de descarte:
- Tarefas de zeladoria
- Relatorios de execucao
- Midias anexadas
- Notificacoes relacionadas a atividade

Estrategia:
1. Job diario (EventBridge Scheduler + Lambda/ECS task)
2. Apaga registros com `createdAt < now() - 30 dias`
3. Remove objetos S3 relacionados
4. Registra operacao em `AuditLog` (sem dados sensiveis)
5. Executa `VACUUM` rotina (janela de manutencao)

Observacao tecnica:
- Em banco relacional gerenciado, descarte seguro e logico + criptografia + rotacao de chave e a pratica recomendada para producao.

---

## 8) Plano de execucao por fases

## Fase 0 - Descoberta e contrato de escopo (2-3 dias)

Entregas:
- Especificacao funcional fechada (campos, status, regras)
- Matriz de permissao por perfil
- Definicao de SLA/SLO e volume esperado (usuarios, midia, notificacoes)

## Fase 1 - Fundacao AWS do zero (1 semana)

Entregas:
- VPC, subnets, IGW, NAT, rotas
- SGs por camada
- ECR, ECS cluster, ALB, Route53, ACM
- RDS PostgreSQL Multi-AZ
- Secrets em SSM/Secrets Manager

## Fase 2 - CI/CD e operacao segura (1 semana)

Entregas:
- Pipeline build/test/deploy (frontend e backend)
- Deploy blue/green ou rolling com health check
- IaC validada (terraform plan/apply por ambiente)
- Alertas e dashboards CloudWatch

## Fase 3 - Backend Zeladoria V2 + SaaS base (1-2 semanas)

Entregas:
- Migracoes Prisma (tenant + tarefas V2 + midias + avaliacao)
- APIs novas de tarefa/admin/zelador
- Push real via SNS
- Job de retencao 30 dias
- Auditoria e trilha de eventos

## Fase 4 - Frontend Web + Mobile (1-2 semanas)

Entregas:
- Formulario Admin completo (campos solicitados)
- Fluxo Zelador com 3 status obrigatorios
- Relatorio final com antes/depois
- Tela de avaliacao Admin
- Integracao push no app Capacitor Android/iOS
- Tela de login por portal (Morador/Zelador/Sindico)

## Fase 5 - QA, seguranca e homologacao (1 semana)

Entregas:
- Testes E2E de fluxo Admin <-> Zelador
- Teste de permissao cruzada (nao vazamento entre modulos)
- Teste de carga basico
- Pentest checklist (OWASP API Top 10)

## Fase 6 - Go-live e operacao assistida (2-3 dias)

Entregas:
- Cutover DNS
- Runbook de rollback
- Monitoracao reforcada 72h
- Ajustes finos de custo/performance

---

## 9) Backlog tecnico inicial (prioridade)

P0 (critico)
- Multi-tenant (`tenantId`) em entidades centrais
- Novo fluxo de status da zeladoria
- Upload de midia antes/depois
- Push bidirecional Admin/Zelador
- Retencao 30 dias automatizada

P1 (alto)
- Avaliacao da tarefa com comentario
- Auditoria completa de eventos
- Painel de metricas operacionais

P2 (medio)
- Relatorios por periodo
- Exportacao CSV/PDF
- Otimizacoes de UX mobile offline-first

---

## 10) Riscos e mitigacoes

- Risco: vazamento entre tenants
  - Mitigacao: filtro obrigatorio por `tenantId` em camada de servico + testes automatizados

- Risco: falha de push em massa
  - Mitigacao: fila SQS + retry exponencial + DLQ

- Risco: custo alto de armazenamento de midia
  - Mitigacao: S3 lifecycle, compressao e limite por arquivo

- Risco: regressao em perfis/permissoes
  - Mitigacao: testes E2E de RBAC em CI

---

## 11) Checklist de Go-live

- Terraform aplicado sem drift
- SSL valido em dominio principal e API
- Segredos fora de repositario
- Backup e restore testados
- Alarmes ativos
- Retencao 30 dias validada em ambiente de homologacao
- Politica de suporte e runbook aprovados

---

## 12) Inicio imediato (proximos passos praticos)

1. Congelar especificacao dos campos/status (este documento)
2. Criar epics no board:
   - `EPIC-AWS-FOUNDATION`
   - `EPIC-SAAS-TENANT`
   - `EPIC-ZELADORIA-V2`
   - `EPIC-PUSH-NOTIFICATIONS`
3. Abrir branch de execucao: `feature/saas-zeladoria-v2`
4. Executar Fase 1 (infra) em ambiente `staging`
5. Executar Fase 3/4 em paralelo (backend + frontend)

Rollout recomendado:
- Onda 1: publicar Admin/Sindico + Zelador
- Onda 2: habilitar Morador e integracao final

## 13) Evidencia da Fase 0 no repositorio

- `docs/phase0/README.md`
- `docs/phase0/01-escopo-funcional-fechado.md`
- `docs/phase0/02-matriz-permissoes.md`
- `docs/phase0/03-sla-slo-capacidade.md`
- `docs/phase0/04-premissas-riscos-e-aprovacoes.md`

## 14) Evidencia da Fase 1 no repositorio

- `docs/phase1/README.md`
- `docs/phase1/01-escopo-tecnico-infra.md`
- `docs/phase1/02-runbook-staging.md`
- `docs/phase1/03-checklist-producao.md`
- `infra/terraform/aws-ecs-alb/`

# Fase 0 - Premissas, Riscos e Aprovacoes

Data de consolidacao: 27/02/2026

## 1. Premissas aprovadas para seguir

- Produto operara como SaaS multi-tenant
- Licenciamento sera por usuario ativo por tenant
- Modulos Admin e Zelador terao segregacao total de interface
- Entrada por portal no login (Morador, Zelador, Sindico) com validacao por perfil
- Retencao de atividades de zeladoria sera de 30 dias
- App mobile sera distribuido para Android e iOS (Capacitor)
- Web app seguira ativo no mesmo backend

## 2. Decisoes tecnicas fechadas na Fase 0

- Infra alvo em AWS: ECS Fargate + ALB + RDS + S3 + Route53 + ACM
- Push: SNS Mobile Push integrado a FCM/APNs
- Midias de tarefa: armazenamento em S3 com lifecycle
- Descarte 30 dias: job diario + remocao DB e S3
- Seguranca: RBAC + tenant isolation + criptografia em transito/repouso
- Rollout funcional em duas ondas:
  - Onda 1: Admin/Sindico + Zelador
  - Onda 2: Morador integrado ao modulo Admin

## 3. Riscos principais e mitigacoes

1. Risco: vazamento de dados entre tenants
Mitigacao: filtro `tenantId` obrigatorio em camada de servico e testes automatizados de isolamento.

2. Risco: falha de entrega push em picos
Mitigacao: retry com backoff, DLQ e monitoramento de fila.

3. Risco: crescimento de custo por midia
Mitigacao: limite de tamanho por arquivo, compressao e lifecycle em S3.

4. Risco: regressao de permissao entre perfis
Mitigacao: matriz RBAC versionada e testes E2E por role.

## 4. Pendencias de negocio para assinatura do cliente

1. Licenciamento
- Confirmar regra de cobranca: por usuario cadastrado vs usuario ativo mensal.

2. Politica de arquivos
- Confirmar tamanho maximo por video (proposta inicial: 50MB).

3. Auditoria
- Confirmar prazo de retencao de logs de auditoria (sugestao: 180 dias, separado dos 30 dias da atividade).

4. Push em background iOS
- Confirmar conta Apple Developer e configuracao APNs para notificacao em producao.

5. Go-live por onda
- Confirmar se Onda 1 sobe com:
  - `VITE_ENABLE_MORADOR_PORTAL=false`
  - `VITE_ENABLE_MORADOR_MODULE=false`
  - `ENABLE_MORADOR_MODULE=false`

## 5. Entregaveis da Fase 0 (checklist)

- [x] Escopo funcional fechado
- [x] Matriz de permissao por perfil
- [x] SLO/SLA e capacidade inicial
- [x] Premissas, riscos e pendencias consolidadas

## 6. Gate para iniciar Fase 1

A Fase 1 (fundacao AWS) pode iniciar apos:
- aprovacao deste pacote de documentos
- confirmacao das 5 pendencias de negocio

# Fase 0 - Matriz de Permissoes por Perfil

Data de consolidacao: 27/02/2026

Perfis considerados:
- `ADMIN`
- `ZELADOR`
- `MORADOR`

## 0. Portal de login (regra de entrada)

- `Login Sindico` -> autentica somente usuarios `ADMIN`
- `Login Zelador` -> autentica somente usuarios `ZELADOR`
- `Login Morador` -> autentica somente usuarios `MORADOR`

Regra:
- backend deve recusar autenticacao quando `portal selecionado != role do usuario`.

## 1. Frontend (rotas)

## 1.1 Rotas atuais mapeadas

- `/admin/dashboard` -> `ADMIN`
- `/admin/usuarios` -> `ADMIN`
- `/admin/comunicados` -> `ADMIN`
- `/admin/anuncios` -> `ADMIN`
- `/dashboard` -> `MORADOR`
- `/ocorrencias` -> `ADMIN`, `MORADOR`
- `/ouvidoria` -> `ADMIN`, `MORADOR`
- `/anuncios` -> `ADMIN`, `MORADOR`
- `/morador/avisos` -> `ADMIN`, `MORADOR`
- `/zeladoria` -> `ADMIN`, `ZELADOR`

## 1.2 Politica alvo (Zeladoria V2)

- Modulo Admin de tarefas:
  - `/admin/zeladoria/tarefas` -> apenas `ADMIN`
- Modulo operacional do Zelador:
  - `/zelador/tarefas` -> apenas `ZELADOR`
- Regra de segregacao:
  - `ADMIN` nao navega em `/zelador/*`
  - `ZELADOR` nao navega em `/admin/*`

Entrega faseada:
- Onda 1: habilitar apenas portais `ADMIN` e `ZELADOR`
- Onda 2: habilitar portal `MORADOR` e integracoes finais

## 2. Backend (API)

## 2.1 Endpoints atuais relevantes

- `POST /zeladoria/tarefas` -> `ADMIN`
- `GET /zeladoria/tarefas` -> `ADMIN`, `ZELADOR`
- `PATCH /zeladoria/tarefas/:id` -> `ADMIN`
- `PATCH /zeladoria/tarefas/:id/iniciar` -> `ZELADOR`
- `PATCH /zeladoria/tarefas/:id/finalizar` -> `ZELADOR`
- `SSE /zeladoria/tarefas/stream` -> token SSE valido + role `ADMIN`/`ZELADOR`

## 2.2 Endpoints alvo recomendados (contrato V2)

Escopo Admin:
- `POST /admin/zeladoria/tarefas`
- `GET /admin/zeladoria/tarefas`
- `GET /admin/zeladoria/tarefas/:id`
- `PATCH /admin/zeladoria/tarefas/:id/avaliacao`

Escopo Zelador:
- `GET /zelador/tarefas`
- `GET /zelador/tarefas/:id`
- `PATCH /zelador/tarefas/:id/recebida`
- `PATCH /zelador/tarefas/:id/trabalhando`
- `PATCH /zelador/tarefas/:id/finalizar`

Realtime/push:
- `POST /auth/sse-token`
- `SSE /zelador/tarefas/stream`
- `SSE /admin/zeladoria/tarefas/stream`

## 3. Regras obrigatorias de autorizacao

- toda operacao exige `AuthGuard` + `RolesGuard`
- todo acesso deve filtrar por `tenantId`
- upload vinculado a `tenantId` e `tarefaId`
- alterar status apenas conforme transicao valida

## 4. Regras de transicao de status

Transicoes permitidas:
- `CRIADA -> RECEBIDA`
- `RECEBIDA -> TRABALHANDO`
- `TRABALHANDO -> FINALIZADA`
- `FINALIZADA -> AVALIADA`

Transicoes proibidas:
- pular estados intermediarios
- voltar para estado anterior sem acao administrativa auditada

## 5. Criterios de aceite da matriz

- rotas de UI segregadas por perfil
- endpoints separados por contexto (Admin x Zelador)
- transicoes de status estritamente validadas
- toda consulta protegida por role + tenant

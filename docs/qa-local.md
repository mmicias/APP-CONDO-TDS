# QA Local

## Objetivo

Validar a solução completa antes de publicar em `staging` ou `prod`.

O `qa-predeploy` atual já cobre mais do que um MVP. Ele valida contratos e fluxos principais dos módulos operacionais e administrativos.

## Execução recomendada

Ambiente de teste isolado:

```bash
cp .env.test.example .env.test
make test-up
make test-migrate
make test-seed
make qa-predeploy
```

Ambiente dentro da rede Docker:

```bash
make qa-predeploy-docker
```

## Cobertura atual

- QA funcional base
- QA CRUD expandido
- QA regressão
- QA segurança
- QA OTP
- QA Onda1
- QA UI login e tema
- QA módulo de lazer
- QA módulo de câmeras

Resultado de referência recente:

- `Resumo QA pre-deploy: PASS=14 FAIL=0`

## Scripts principais

- `scripts/qa-local.sh`
- `scripts/qa-crud-expandido.sh`
- `scripts/qa-regression.sh`
- `scripts/qa-security.sh`
- `scripts/qa-otp-login.sh`
- `scripts/qa-onda1.sh`
- `scripts/qa-ui-login.sh`
- `scripts/qa-ui-admin-dashboard.sh`
- `scripts/qa-lazer-module.sh`
- `scripts/qa-camera-module.sh`

## O que o QA já valida hoje

### Auth e onboarding

- três entradas de login
- seleção de condomínio
- morador, síndico, zelador, administrador e plataforma

### Operação

- ocorrências
- ouvidoria
- comunicados
- anúncios
- avisos do morador
- zeladoria
- rotinas zeladoria
- estoque
- serviços agendados
- WhatsApp grupo
- lazer

### Plataforma e multitenancy

- condomínio ativo
- administrador profissional
- plataforma
- segregação por `tenantId`

### Funcionalidades especiais

- SSE
- OTP por telefone
- câmeras
- lembretes de lazer
- regras de UI do login

## Recomendação operacional

Para `staging`:

1. `CI QA`
2. deploy da API, se houve mudança de backend
3. deploy do frontend, se houve mudança web
4. rodada manual curta dos fluxos mais sensíveis

Para `prod`:

- não depender de CloudShell como caminho principal
- usar GitHub Actions + checklist manual de go-live

# Demo

## Objetivo

Padronizar a preparação da solução para uma apresentação funcional com:

- `ADMIN`
- `MORADOR`
- `ZELADOR`
- `SINDICO_PROFISSIONAL`
- `SUPER_ADMIN`

## Setup recomendado

Ambiente local:

```bash
cp .env.dev.example .env.dev
make dev-up
make dev-migrate
make dev-seed
```

Ambiente de teste/QA:

```bash
cp .env.test.example .env.test
make test-up
make test-migrate
make test-seed
make qa-predeploy
```

## O que a seed de demo monta

- condomínio principal: `Condomínio Terra do Sol`
- condomínio secundário: `Condomínio Vila das Palmeiras`
- contas prontas para todos os perfis principais
- comunicados, anúncios, ocorrências e ouvidoria
- avisos do morador, mural comunitário e solicitação de grupo WhatsApp
- tarefas, rotinas e checklist da zeladoria
- itens e solicitação de estoque
- piscina, áreas comuns e reserva de lazer
- serviço agendado e catálogo inicial de câmera

## Credenciais padrão

Condomínio principal:

- `ADMIN`: `admin@condo.com` / `admin123`
- `MORADOR`: `marina.moradora@condo.com` / `Morador@123`
- `ZELADOR`: `ZELADOR-001` / `Zelador@123`

Multi-condomínio e plataforma:

- `SINDICO_PROFISSIONAL`: `sindica@condo.com` / `Sindica@123`
- `SUPER_ADMIN`: `plataforma@condo.com` / `Plataforma@123`

Conta adicional do segundo condomínio:

- `ADMIN`: `admin.vila@condo.com` / `admin123`

## Roteiro sugerido

1. Entrar como `ADMIN` e mostrar dashboard, usuários, comunicados, anúncios, estoque e lazer.
2. Entrar como `MORADOR` e mostrar ocorrências, ouvidoria, comunidade, avisos, comunicados e reserva.
3. Entrar como `ZELADOR` e mostrar dashboard operacional, checklist e solicitações.
4. Entrar como `SINDICO_PROFISSIONAL` e mostrar visão consolidada e troca de condomínio.
5. Entrar como `SUPER_ADMIN` e mostrar catálogo global de condomínios.

Antes da apresentação:

- rodar a checklist curta de `docs/homologacao-funcional.md`
- revisar `docs/deploy-checklist-demo.md` quando houver promoção para `staging` ou `prod`
- confirmar os perfis que realmente entram no roteiro
- validar as flags de câmera e OTP conforme o escopo da demo

## Flags úteis para demo

As variáveis abaixo ficam explícitas nos exemplos de ambiente:

- `SEED_DEMO_DATA_ENABLED=true`
- `SEED_DEMO_SECOND_TENANT_ENABLED=true`
- `ENABLE_MORADOR_PHONE_OTP`
- `VITE_ENABLE_LOGIN_PHONE_OTP`
- `VITE_ENABLE_CAMERA_MODULE`

Recomendação:

- manter `VITE_ENABLE_CAMERA_MODULE=false` se a apresentação não tiver gateway local real
- ativar OTP apenas quando o roteiro realmente incluir login por telefone

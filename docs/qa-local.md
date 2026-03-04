# QA Local (Automatizado)

Script único para validar funcionalidades principais do projeto localmente.

## Pré-requisitos

- `docker compose` rodando backend, frontend e banco
- usuário admin válido no banco (padrão atual: `admin@condo.com` / `admin123`)

Para isolar QA de desenvolvimento, use o ambiente de teste:

```bash
cp .env.test.example .env.test
make test-up
make test-migrate
make test-seed
```

## Execução

```bash
./scripts/qa-local.sh
```

Para validação completa pré-deploy (base + CRUD + OTP + Onda1):

```bash
make qa-predeploy
```

## Variáveis opcionais

```bash
API_URL=http://localhost:3001 \
FRONT_URL=http://localhost:5173 \
ADMIN_EMAIL=admin@condo.com \
ADMIN_PASSWORD=admin123 \
./scripts/qa-local.sh
```

## Cobertura

- Auth (login/register/profile)
- Users (permissão por role)
- Comunicados
- Ocorrências (inclui upload)
- Ouvidoria
- Anúncios (inclui upload)
- Zeladoria (inclui SSE)
- Morador/Avisos (inclui upload antes/depois + SSE)
- Áreas
- Transparência
- Frontend (root + rota do módulo morador)

## Fluxo OTP Morador (telefone)

Script dedicado para validar o fluxo de login OTP (registro -> request -> verify):

```bash
OTP_PROVIDER=mock \
OTP_DEV_EXPOSE_CODE=true \
ENABLE_MORADOR_PHONE_OTP=true \
./scripts/qa-otp-login.sh
```

Variável opcional:

```bash
API_BASE=http://localhost:3001 ./scripts/qa-otp-login.sh
```

O script também valida o cooldown de reenvio (espera `HTTP 429` no segundo request imediato).
Para desabilitar essa verificação em cenários específicos:

```bash
CHECK_COOLDOWN=false ./scripts/qa-otp-login.sh
```

## Onda 1 (portais + serviços + WhatsApp)

Script dedicado para validar:
- login por portal (ADMIN, ZELADOR, MORADOR)
- fluxo de zeladoria (`receber -> iniciar -> finalizar`)
- serviços agendados (`criar -> listar -> fechar`)
- solicitação de grupo de WhatsApp (`morador solicita`, `admin aprova`)

```bash
./scripts/qa-onda1.sh
```

# QA Local (Automatizado)

Script único para validar funcionalidades principais do projeto localmente.

## Pré-requisitos

- `docker compose` rodando backend, frontend e banco
- usuário admin válido no banco (padrão atual: `admin@condo.com` / `admin123`)

## Execução

```bash
./scripts/qa-local.sh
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

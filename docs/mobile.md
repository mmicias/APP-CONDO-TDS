# Mobile (Web + Nativo)

Este projeto suporta dois clientes ao mesmo tempo:
- Web mobile (browser no Android/iOS)
- App nativo (Android/iOS) com shell Capacitor

Ambos consomem a mesma API backend e podem conviver sem conflito.

## 1) Web mobile (browser no celular)

Pré-requisitos:
- celular e máquina na mesma rede
- backend exposto na máquina host (`0.0.0.0:3001`)
- frontend exposto na máquina host (`0.0.0.0:5173`)

Configuração:
1. No `frontend/.env`, defina `VITE_API_URL` com o IP da máquina:
   - exemplo: `VITE_API_URL=http://192.168.0.10:3001`
2. No backend, mantenha:
   - `CORS_ALLOW_PRIVATE_NETWORK=true` (dev/test)
   - `CORS_ORIGIN=http://localhost:5173,http://192.168.0.10:5173`

Execução:
1. `POSTGRES_PORT=5433 make dev-up`
2. acessar no celular: `http://192.168.0.10:5173`

## 2) App nativo Android/iOS (Capacitor)

Arquivos base:
- `frontend/capacitor.config.json`
- scripts `mobile:*` em `frontend/package.json`

Primeira configuração:
1. `cd frontend`
2. `npm install`
3. `npm run mobile:add:android`
4. `npm run mobile:add:ios`

Sincronização do app:
1. Ajustar `VITE_API_URL` para API acessível pelo app:
   - produção: `https://api.seudominio.com`
   - Android Emulator: `http://10.0.2.2:3001`
   - dispositivo físico: `http://<IP_DA_MAQUINA>:3001`
2. `npm run mobile:sync`

Abrir no IDE nativo:
1. Android Studio: `npm run mobile:open:android`
2. Xcode: `npm run mobile:open:ios`

## 3) Realtime (SSE)

As telas realtime agora usam token efêmero (`/auth/sse-token`) antes de abrir o stream.
Isso reduz exposição do `access_token` nas URLs e melhora segurança em mobile.

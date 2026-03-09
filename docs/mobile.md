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
- workflow GitHub: `.github/workflows/mobile-build-android-staging.yml`

Primeira configuração:
- pre-requisito local: Node `22+`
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

Fluxo automatizado (raiz do repo):
1. Preparar Android:
   - `make mobile-prepare-android`
2. Preparar Android + iOS:
   - `make mobile-prepare-all`

Scripts utilitários:
- `scripts/mobile/prepare-capacitor.sh`
- `scripts/mobile/build-android-release.sh`

## 3) Realtime (SSE)

As telas realtime agora usam token efêmero (`/auth/sse-token`) antes de abrir o stream.
Isso reduz exposição do `access_token` nas URLs e melhora segurança em mobile.

## 3.1) Modulo de Cameras (planejado)

Para o futuro modulo de cameras no app:
- priorizar player HLS para compatibilidade ampla
- considerar WebRTC em cenarios de baixa latencia
- nao consumir RTSP diretamente no app/browser
- usar gateway local de video integrado ao DVR/NVR
- exibir data/hora do stream na interface

## 4) Build para instalacao (Android)

Pré-requisitos no host:
- Node `22+`
- Android Studio + SDK
- Java 21
- Keystore de assinatura de release

Gerar artefatos:
1. `make mobile-build-android-release`
2. Saídas esperadas:
   - `frontend/android/app/build/outputs/bundle/release/app-release.aab`
   - `frontend/android/app/build/outputs/apk/release/app-release.apk`

Observacao:
- com Capacitor `8.x`, o projeto Android gerado em CI usa Android SDK `36`
- o diretorio `frontend/android` nao esta versionado; ele e bootstrapado pelo script `scripts/mobile/prepare-capacitor.sh`

## 5) Staging Android no GitHub Actions

Objetivo:
- gerar um APK de staging instalavel para homologacao interna do APP-CONDO-DARLY
- manter publicacao em loja como etapa posterior

Workflow:
- `.github/workflows/mobile-build-android-staging.yml`
- execucao manual via `workflow_dispatch`
- restrito a `main`
- usa o environment `staging`

Artefatos:
- sempre publica `app-condo-darly-staging-debug.apk`
- opcionalmente publica `app-condo-darly-staging-release-unsigned.apk`
- opcionalmente publica `app-condo-darly-staging-release.aab`

Variaveis recomendadas no environment `staging`:
- `API_URL`
- `MOBILE_STAGING_APP_ID` (opcional; fallback: `br.com.condodarly.app.staging`)
- `MOBILE_STAGING_APP_NAME` (opcional; fallback: `Condo Darly Staging`)
- `VITE_ENABLE_MORADOR_PORTAL`
- `VITE_ENABLE_MORADOR_MODULE`
- `VITE_ENABLE_THEME_TOGGLE`
- `VITE_ENABLE_ESTOQUE_MODULE`
- `VITE_ENABLE_LOGIN_PHONE_OTP`
- `VITE_ENABLE_LOGIN_PHONE_OTP_WHATSAPP`
- `VITE_ENABLE_LOGIN_PHONE_OTP_SMS`
- `VITE_WHATSAPP_GRUPO_MORADORES`
- `VITE_WHATSAPP_CASA_PLAN`
- `VITE_WEATHER_LAT`
- `VITE_WEATHER_LON`
- `VITE_WEATHER_LOCATION_LABEL`

Sequencia recomendada:
1. merge para `main`
2. `CI QA` verde
3. `AWS Deploy ECS API Staging`, se houve mudanca de backend/API
4. `Staging | Android App Build`
5. distribuir o APK de debug para validacao interna

## 6) Publicacao em lojas (plano)

Google Play:
1. Assinar `AAB` com keystore de produção
2. Criar app no Play Console
3. Enviar `app-release.aab` (trilha interna primeiro)
4. Validar login, notificações e links externos

Apple App Store:
1. Gerar build iOS no Xcode (macOS)
2. Assinar com Apple Distribution
3. Subir via Transporter/App Store Connect
4. Publicar via TestFlight antes de release final

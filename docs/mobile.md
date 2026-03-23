# Mobile

O projeto opera hoje em dois formatos:

- web responsiva
- app Android/iOS via Capacitor

## Estado atual

A solução já não deve ser tratada como MVP mobile. O app compartilha a mesma base funcional do web e já cobre:

- login por perfil
- morador
- zeladoria
- administração
- módulo administrador
- plataforma
- formulários com UX móvel ajustada
- câmera do dispositivo como fluxo principal para evidências em rotinas, ocorrências e avisos

## Stack mobile

- frontend compartilhado: React + Vite
- shell mobile: Capacitor
- build Android de homologação:
  - `.github/workflows/mobile-build-android-staging.yml`

## Diretrizes móveis já adotadas

- inputs com `type` e `inputMode` coerentes
- labels visíveis acima dos campos
- mensagens de erro em tempo real
- botões de ação grandes e com contraste
- fluxo centrado em câmera em evidências operacionais

## Pontos sensíveis para validação final

- login por perfil em telas separadas
- modo noturno com contraste suficiente
- anexos por câmera do dispositivo
- notificações e SSE
- rotas com e sem barra final

## Fluxo Android de homologação

Workflow:

- `mobile-build-android-staging.yml`

Sequência recomendada:

1. `CI QA` verde
2. backend de `staging` publicado, se houve mudança de API
3. frontend de `staging` publicado
4. build Android de homologação
5. rodada de validação em dispositivo real

## Build local Android

Quando for necessário validar o app Android na máquina local:

1. garantir JDK 21 e Android SDK configurados
2. preparar o shell Capacitor
3. gerar o APK debug

Script recomendado:

```bash
bash scripts/mobile/build-android-debug-local.sh
```

Variáveis úteis:

- `JAVA_HOME`
- `ANDROID_SDK_ROOT`
- `ANDROID_HOME`
- `GRADLE_USER_HOME`
- `SKIP_SYNC=true` para reaproveitar o sync atual

Saída esperada:

- `frontend/android/app/build/outputs/apk/debug/app-debug.apk`

Observação:

- `frontend/android/local.properties` é gerado localmente pelo fluxo e não deve ser versionado

## Limitações atuais

- ainda não há pipeline completo de publicação em loja
- o módulo de câmeras ainda depende de gateway local real para validação de stream

## Recomendação

Antes de produção mobile:

- validar Android em dispositivo real
- validar rede móvel e Wi‑Fi
- validar permissões de câmera
- validar comportamento offline parcial e mensagens de erro

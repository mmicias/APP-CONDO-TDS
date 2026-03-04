# Preparacao Tecnica - Login por Telefone com OTP (SMS/WhatsApp)

## 1) Objetivo

Preparar o sistema para login por telefone com validacao via OTP (codigo de uso unico),
priorizando o portal MORADOR, sem quebrar o fluxo atual de login por e-mail/senha.

## 2) Decisao de produto (proposta)

Modelo hibrido:
- MORADOR: habilitar login por telefone + OTP (SMS e/ou WhatsApp).
- ADMIN e ZELADOR: manter e-mail/senha como principal (com possibilidade de 2FA depois).

Motivo:
- melhora UX no mobile para MORADOR;
- reduz atrito com senha esquecida;
- preserva seguranca operacional nos perfis administrativos.

## 3) Escopo funcional

Dentro do escopo desta iniciativa:
- solicitar OTP por telefone;
- validar OTP e emitir JWT igual ao login atual;
- manter endpoint atual `/auth/login` funcionando;
- esconder/mostrar opcao no frontend por feature flags.

Fora do escopo inicial:
- substituicao total de e-mail/senha;
- trusted device;
- biometria nativa;
- onboarding completo de troca de telefone.

## 4) Contrato de API (alvo)

## 4.1 Solicitar OTP

Endpoint:
- `POST /auth/login/otp/request`

Request:
```json
{
  "phone": "+5511999999999",
  "channel": "WHATSAPP",
  "portal": "MORADOR"
}
```

Response (sempre generica, sem enumerar usuarios):
```json
{
  "challengeId": "uuid",
  "expiresInSec": 300,
  "retryAfterSec": 30
}
```

Regras:
- `phone` normalizado para E.164;
- `channel` permitido: `SMS` ou `WHATSAPP`;
- `portal` inicial: apenas `MORADOR`;
- se usuario/telefone nao existir, retornar resposta generica igual.
- cooldown de reenvio validado no backend (`HTTP 429` + `retryAfterSec`).

## 4.2 Validar OTP

Endpoint:
- `POST /auth/login/otp/verify`

Request:
```json
{
  "challengeId": "uuid",
  "code": "123456",
  "portal": "MORADOR"
}
```

Response (mesmo formato do login atual):
```json
{
  "access_token": "jwt",
  "user": {
    "id": "uuid",
    "nome": "Nome",
    "role": "MORADOR",
    "tenantId": "tenant-default"
  }
}
```

Regras:
- OTP de 6 digitos, uso unico;
- expira em 5 minutos (configuravel);
- maximo de tentativas por challenge (ex.: 5);
- challenge consumido apos sucesso.

## 5) Mudancas de dados (Prisma - proposta)

## 5.1 User

Adicionar campos:
- `phoneE164 String?`
- `phoneVerifiedAt DateTime?`

Indices/constraints:
- `@@unique([tenantId, phoneE164])`
- manter `email` como esta para compatibilidade.

## 5.2 Novo modelo OTP

Novo modelo: `AuthOtpChallenge`

Campos sugeridos:
- `id String @id @default(uuid())`
- `tenantId String`
- `userId String?`
- `portal Role`
- `phoneE164 String`
- `channel String` (`SMS` | `WHATSAPP`)
- `codeHash String`
- `expiresAt DateTime`
- `consumedAt DateTime?`
- `attempts Int @default(0)`
- `maxAttempts Int @default(5)`
- `resendCount Int @default(0)`
- `nextResendAt DateTime?`
- `requestIp String?`
- `requestUa String?`
- `providerMessageId String?`
- `createdAt DateTime @default(now())`
- `updatedAt DateTime @updatedAt`

Indices sugeridos:
- `@@index([tenantId, phoneE164, createdAt])`
- `@@index([expiresAt])`
- `@@index([consumedAt])`

Observacao:
- salvar somente hash do OTP (nunca o codigo em texto puro).

## 6) Mudancas no backend (NestJS)

## 6.1 DTOs novos

Criar em `backend/src/modules/auth/dto/`:
- `request-login-otp.dto.ts`
- `verify-login-otp.dto.ts`

## 6.2 Servico auth

Evoluir `AuthService` para incluir:
- `requestLoginOtp(phone, channel, portal, context)`
- `verifyLoginOtp(challengeId, code, portal)`

Manter existente:
- `signIn(email, password, portal?)`

## 6.3 Controller

Adicionar em `AuthController`:
- `POST /auth/login/otp/request`
- `POST /auth/login/otp/verify`

## 6.4 Abstracao de provedor

Status atual:
- provider de dev/mock (log) implementado;
- provider real Twilio (API HTTP) implementado para `SMS` e `WHATSAPP`;
- fallback para mock quando `OTP_PROVIDER` for desconhecido.

Proximo provider opcional:
- Meta Cloud API direta para WhatsApp, caso necessário para custo/latência.

## 7) Feature flags e configuracao

Backend (`.env`):
- `ENABLE_MORADOR_PHONE_OTP=true|false`
- `OTP_PROVIDER=mock|twilio`
- `TWILIO_ACCOUNT_SID`
- `TWILIO_AUTH_TOKEN`
- `TWILIO_WHATSAPP_FROM` (ex: `whatsapp:+14155238886`)
- `TWILIO_FROM_SMS`
- `OTP_ALLOWED_CHANNELS=SMS,WHATSAPP`
- `OTP_CODE_PEPPER=<secret>`
- `OTP_DEV_EXPOSE_CODE=false` (apenas dev/qa com provider mock)
- `OTP_TTL_SECONDS=300`
- `OTP_RESEND_COOLDOWN_SECONDS=30`
- `OTP_MAX_ATTEMPTS=5`
- `OTP_MAX_REQUESTS_PER_PHONE_PER_HOUR=10`
- `OTP_MAX_REQUESTS_PER_IP_PER_HOUR=30`

Frontend (`frontend/.env`):
- `VITE_ENABLE_LOGIN_PHONE_OTP=true|false`
- `VITE_ENABLE_LOGIN_PHONE_OTP_WHATSAPP=true|false`
- `VITE_ENABLE_LOGIN_PHONE_OTP_SMS=true|false`

## 8) UX Web/Mobile (alvo)

Tela de login (ja em menu por portal):
- no card MORADOR, oferecer metodo:
  - `Entrar com telefone` (default)
  - `Entrar com e-mail` (fallback controlado por flag)

Fluxo OTP:
1. usuario informa telefone e canal;
2. backend responde `challengeId`;
3. tela abre campo codigo + contador de expiracao;
4. usuario valida codigo;
5. app recebe JWT e redireciona para dashboard.

Boas praticas mobile:
- campo telefone com mascara visual e envio E.164;
- OTP com `inputMode="numeric"`;
- botao de reenviar com cooldown.

## 9) Seguranca e anti-abuso (obrigatorio)

- hash do codigo OTP com `sha256` + salt/pepper;
- invalidar challenge ao expirar/sucesso/excesso de tentativas;
- rate limit por IP + telefone + tenant;
- resposta generica para evitar enumeracao de conta;
- auditoria de eventos de login OTP;
- mascarar telefone em logs (`+55******9999`).

Riscos e mitigacao:
- SIM swap: manter opcao de recuperacao via e-mail.
- indisponibilidade de provedor: fallback de canal + monitoramento.

## 10) Observabilidade

Metricas minimas:
- `otp_request_total` (por canal e status)
- `otp_verify_total` (success/fail/expired/locked)
- `otp_delivery_latency_ms`
- `otp_rate_limit_blocks_total`

Logs estruturados:
- `tenantId`, `portal`, `channel`, `requestId`, `resultado`
- sem OTP em texto puro.

## 11) Plano de implementacao

Fase A - Fundacao de dados:
- migration prisma (User + AuthOtpChallenge)
- seed/dev data com telefone de teste

Fase B - Backend OTP:
- DTOs + endpoints + service
- provider mock ativo por padrao em dev
- testes unitarios e e2e do fluxo

Fase C - Frontend MORADOR:
- etapa telefone -> codigo OTP
- timers, erros e reenvio
- fallback para e-mail por flag

Fase D - Rollout:
- habilitar por tenant piloto
- acompanhar metricas 7 dias
- expandir gradualmente

## 12) Criterio de pronto (DoD)

- login atual por e-mail continua funcionando;
- login OTP MORADOR ativo por flag;
- cobertura de testes para cenarios principais e de abuso;
- observabilidade + alertas basicos configurados;
- documentacao de operacao e rollback atualizada.

## 13) Checklist imediato (proximos passos)

1. Aprovar contrato de API acima.
2. Configurar credenciais do provedor (Twilio) por ambiente.
3. Aprovar schema prisma final.
4. Implementar backend (Fase A/B).
5. Implementar frontend MORADOR (Fase C).
6. Rodar QA local + staging e liberar piloto.

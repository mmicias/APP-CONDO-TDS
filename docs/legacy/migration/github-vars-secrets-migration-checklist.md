# Migração de Vars e Secrets para o Repo Novo

> Documento legado de migracao. No freeze atual da demo, `AMPLIFY_APP_ID` nao faz parte do conjunto minimo obrigatorio para operacao publica.

## Objetivo

Usar esta checklist para copiar a configuração do repositório antigo para o novo repositório:

- origem antiga: `TECHUSER-TECHNOLOGY/APP-CONDO-DARLY`
- destino novo: `mmicias/APP-CONDO-TDS`

O foco aqui é deixar o GitHub Actions funcional no novo repo sem esquecer `vars`, `secrets` e `environments`.

## Ordem recomendada

1. Criar os environments `staging` e `prod` no repo novo.
2. Copiar primeiro os itens obrigatórios de `staging`.
3. Copiar os itens obrigatórios de `prod`.
4. Copiar os itens opcionais de mobile e apresentações.
5. Ajustar OIDC na AWS.
6. Testar `CI QA` em `dev`.
7. Testar PR `dev -> main`.

## Checklist de `staging`

### Vars obrigatórias

- [ ] `AWS_REGION`
- [ ] `AWS_ACCOUNT_ID`
- [ ] `PROJECT_NAME`
- [ ] `API_URL`
- [ ] `AMPLIFY_APP_ID`

### Vars recomendadas da demo

- [ ] `AMPLIFY_BRANCH`
- [ ] `VITE_ENABLE_MORADOR_PORTAL`
- [ ] `VITE_ENABLE_MORADOR_MODULE`
- [ ] `VITE_ENABLE_THEME_TOGGLE`
- [ ] `VITE_ENABLE_ESTOQUE_MODULE`
- [ ] `VITE_ENABLE_CAMERA_MODULE`
- [ ] `VITE_ENABLE_LOGIN_PHONE_OTP`
- [ ] `VITE_ENABLE_LOGIN_PHONE_OTP_WHATSAPP`
- [ ] `VITE_ENABLE_LOGIN_PHONE_OTP_SMS`
- [ ] `VITE_WHATSAPP_GRUPO_MORADORES`
- [ ] `VITE_WHATSAPP_CASA_PLAN`
- [ ] `VITE_WEATHER_LAT`
- [ ] `VITE_WEATHER_LON`
- [ ] `VITE_WEATHER_LOCATION_LABEL`

### Vars mobile de staging

- [ ] `MOBILE_STAGING_APP_ID`
- [ ] `MOBILE_STAGING_APP_NAME`

### Vars operacionais opcionais

- [ ] `RDS_INSTANCE_ID`
- [ ] `MANAGE_ECS_FRONTEND`
- [ ] `ENABLE_GITHUB_CODEQL`

### Secret obrigatório

- [ ] `AWS_ROLE_TO_ASSUME`

## Checklist de `prod`

### Vars obrigatórias

- [ ] `AWS_REGION`
- [ ] `AWS_ACCOUNT_ID`
- [ ] `PROJECT_NAME`
- [ ] `API_URL`
- [ ] `AMPLIFY_APP_ID`

### Vars recomendadas

- [ ] `AMPLIFY_BRANCH`
- [ ] `VITE_ENABLE_MORADOR_PORTAL`
- [ ] `VITE_ENABLE_MORADOR_MODULE`
- [ ] `VITE_ENABLE_THEME_TOGGLE`
- [ ] `VITE_ENABLE_ESTOQUE_MODULE`
- [ ] `VITE_ENABLE_CAMERA_MODULE`
- [ ] `VITE_ENABLE_LOGIN_PHONE_OTP`
- [ ] `VITE_ENABLE_LOGIN_PHONE_OTP_WHATSAPP`
- [ ] `VITE_ENABLE_LOGIN_PHONE_OTP_SMS`
- [ ] `VITE_WHATSAPP_GRUPO_MORADORES`
- [ ] `VITE_WHATSAPP_CASA_PLAN`
- [ ] `VITE_WEATHER_LAT`
- [ ] `VITE_WEATHER_LON`
- [ ] `VITE_WEATHER_LOCATION_LABEL`
- [ ] `ENABLE_GITHUB_CODEQL`

### Secret obrigatório

- [ ] `AWS_ROLE_TO_ASSUME`

## Checklist de apresentações

Copiar se o repo novo também for operar materiais/apresentações pelo Actions.

### Vars

- [ ] `PRESENTATIONS_BUCKET`
- [ ] `PRESENTATIONS_PREFIX`
- [ ] `PRESENTATIONS_CLOUDFRONT_DISTRIBUTION_ID`
- [ ] `PRESENTATIONS_BASIC_AUTH_FUNCTION_NAME`
- [ ] `PRESENTATIONS_BASIC_AUTH_REALM`
- [ ] `PRESENTATIONS_BASIC_AUTH_USER`

### Secret

- [ ] `PRESENTATIONS_BASIC_AUTH_PASSWORD`

## Matriz de uso por workflow

### `CI QA`

Não precisa copiar `vars` ou `secrets` de environment.

### `Security Baseline`

Opcional:

- `ENABLE_GITHUB_CODEQL`

### `Staging | ECS App Deploy`

Precisa de:

- `AWS_REGION`
- `AWS_ACCOUNT_ID`
- `PROJECT_NAME`
- `API_URL`
- `AWS_ROLE_TO_ASSUME`

Também lê:

- `VITE_ENABLE_MORADOR_PORTAL`
- `VITE_ENABLE_MORADOR_MODULE`
- `VITE_ENABLE_THEME_TOGGLE`
- `VITE_ENABLE_ESTOQUE_MODULE`
- `VITE_ENABLE_CAMERA_MODULE`
- `VITE_WHATSAPP_GRUPO_MORADORES`
- `VITE_WHATSAPP_CASA_PLAN`
- `VITE_WEATHER_LAT`
- `VITE_WEATHER_LON`
- `VITE_WEATHER_LOCATION_LABEL`

### `Staging | Amplify Frontend Deploy (Paused)`

No freeze atual, esse workflow nao deve ser usado como rota operacional da demo.

Se for reativado no futuro, precisa de:

- `AWS_REGION`
- `AWS_ACCOUNT_ID`
- `AMPLIFY_APP_ID`
- `AMPLIFY_BRANCH`
- `API_URL`
- `AWS_ROLE_TO_ASSUME`

Também lê:

- `VITE_ENABLE_THEME_TOGGLE`
- `VITE_ENABLE_ESTOQUE_MODULE`
- `VITE_ENABLE_CAMERA_MODULE`
- `VITE_WHATSAPP_GRUPO_MORADORES`
- `VITE_WHATSAPP_CASA_PLAN`
- `VITE_WEATHER_LAT`
- `VITE_WEATHER_LON`
- `VITE_WEATHER_LOCATION_LABEL`

### `Staging | Android App Build`

Precisa de:

- `API_URL`
- `MOBILE_STAGING_APP_ID`
- `MOBILE_STAGING_APP_NAME`

Também lê:

- `VITE_ENABLE_MORADOR_PORTAL`
- `VITE_ENABLE_MORADOR_MODULE`
- `VITE_ENABLE_THEME_TOGGLE`
- `VITE_ENABLE_ESTOQUE_MODULE`
- `VITE_ENABLE_CAMERA_MODULE`
- `VITE_ENABLE_LOGIN_PHONE_OTP`
- `VITE_ENABLE_LOGIN_PHONE_OTP_WHATSAPP`
- `VITE_ENABLE_LOGIN_PHONE_OTP_SMS`
- `VITE_WHATSAPP_GRUPO_MORADORES`
- `VITE_WHATSAPP_CASA_PLAN`
- `VITE_WEATHER_LAT`
- `VITE_WEATHER_LON`
- `VITE_WEATHER_LOCATION_LABEL`

### `Staging | Suspend and Resume`

Precisa de:

- `AWS_REGION`
- `AWS_ACCOUNT_ID`
- `PROJECT_NAME`
- `AWS_ROLE_TO_ASSUME`

Opcional:

- `RDS_INSTANCE_ID`
- `MANAGE_ECS_FRONTEND`

### `Production | ECS App Deploy`

Precisa de:

- `AWS_REGION`
- `AWS_ACCOUNT_ID`
- `PROJECT_NAME`
- `API_URL`
- `AWS_ROLE_TO_ASSUME`

### `Production | Amplify Frontend Deploy (Paused)`

No freeze atual, esse workflow nao deve ser usado como rota operacional.

Se for reativado no futuro, precisa de:

- `AWS_REGION`
- `AWS_ACCOUNT_ID`
- `AMPLIFY_APP_ID`
- `AMPLIFY_BRANCH`
- `API_URL`
- `AWS_ROLE_TO_ASSUME`

### `Presentations | Publish Static Materials`

Precisa de:

- `AWS_REGION`
- `AWS_ACCOUNT_ID`
- `PRESENTATIONS_BUCKET`
- `PRESENTATIONS_PREFIX`
- `AWS_ROLE_TO_ASSUME`

Opcional:

- `PRESENTATIONS_CLOUDFRONT_DISTRIBUTION_ID`

### `Presentations | Configure Basic Auth`

Precisa de:

- `AWS_REGION`
- `AWS_ACCOUNT_ID`
- `PRESENTATIONS_CLOUDFRONT_DISTRIBUTION_ID`
- `PRESENTATIONS_BASIC_AUTH_USER`
- `PRESENTATIONS_BASIC_AUTH_PASSWORD`
- `AWS_ROLE_TO_ASSUME`

Opcional:

- `PRESENTATIONS_BASIC_AUTH_FUNCTION_NAME`
- `PRESENTATIONS_BASIC_AUTH_REALM`

## Campos que precisam de atenção extra

### `AWS_ROLE_TO_ASSUME`

Não basta copiar o secret. A role AWS precisa confiar no repo novo `mmicias/APP-CONDO-TDS`.

### `AMPLIFY_APP_ID`

Se o Amplify ainda estiver conectado ao repo antigo, copiar o valor sozinho pode não bastar. Confirmar se:

- o app Amplify foi reapontado para o repo novo
- a branch configurada continua correta

### `API_URL`

Conferir se o domínio/API usados pela demo continuam os mesmos no novo fluxo.

### `ENABLE_GITHUB_CODEQL`

Em repo privado, `Security Baseline` só roda `dependency-review` e `codeql` se essa var estiver habilitada.

## Checklist final de conferência

- [ ] `main` existe no repo novo
- [ ] `dev` existe no repo novo
- [ ] `staging` criado
- [ ] `prod` criado
- [ ] vars de `staging` copiadas
- [ ] secret `AWS_ROLE_TO_ASSUME` de `staging` copiado
- [ ] vars de `prod` copiadas
- [ ] secret `AWS_ROLE_TO_ASSUME` de `prod` copiado
- [ ] OIDC da AWS atualizado para `mmicias/APP-CONDO-TDS`
- [ ] Amplify conferido
- [ ] PR de teste `dev -> main` preparado

## Referências

- `docs/legacy/migration/github-actions-new-repo-bootstrap.md`
- `docs/deploy-checklist-demo.md`
- `docs/devops-flow.md`

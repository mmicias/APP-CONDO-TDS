# Bootstrap do GitHub Actions no Repo Novo

> Documento legado de migracao. O freeze operacional atual da demo usa `Staging | ECS App Deploy` como trilha principal e mantem o Amplify pausado.

## Objetivo

Padronizar a recriação das pipelines do projeto no repositório `mmicias/APP-CONDO-TDS`, incluindo:

- workflows do GitHub Actions
- `environments`
- `vars` e `secrets`
- proteção de branches
- integração OIDC com AWS
- vínculo do Amplify com o novo repositório

Use este runbook quando o código já tiver sido publicado no repo novo e precisarmos deixar o CI/CD operacional.

Complemento operacional:

- `docs/legacy/migration/github-vars-secrets-migration-checklist.md`
- `docs/legacy/migration/aws-new-account-terraform-runbook.md`

## Topologia de pipelines

## Freeze operacional atual

Antes da rodada em `qa/main`:

- o workflow oficial de staging para a demo é `Staging | ECS App Deploy`
- a trilha `Amplify` permanece congelada e não deve ser usada como gate da demo
- qualquer rodada de GitHub Actions deve validar primeiro CI, seguranca e deploy ECS

### CI e segurança

- `CI QA`
  - roda em `push` para `dev`, `main`, `master`, `develop` e `feature/**`
  - roda em `pull_request` para `dev`, `main`, `master` e `develop`
- `Security Baseline`
  - roda em `pull_request` para `main`, `master` e `develop`
  - roda por agendamento semanal
  - pode ser disparado manualmente

### Staging

- `Staging | ECS App Deploy`
  - dispara quando um PR para `main` é mergeado
  - cobre frontend, backend e infraestrutura operacional da demo
- `Staging | Amplify Frontend Deploy (Paused)`
  - manual
  - mantido apenas como workflow congelado para investigação
- `Staging | Android App Build`
  - continua manual
- `Staging | Suspend and Resume`
  - continua manual

### Produção

- `Production | ECS App Deploy`
  - manual
- `Production | Amplify Frontend Deploy (Paused)`
  - manual
  - mantido apenas como workflow congelado

### Materiais e apresentações

- `Presentations | Publish Static Materials`
  - manual
- `Presentations | Configure Basic Auth`
  - manual

## Ordem de bootstrap

1. Publicar o código no repo novo com as branches `dev` e `main`.
2. Habilitar GitHub Actions no repositório.
3. Criar os `environments` `staging` e `prod`.
4. Preencher `vars` e `secrets` do `staging`.
5. Preencher `vars` e `secrets` do `prod`.
6. Ajustar a trust policy da role AWS para aceitar o repo novo via OIDC.
7. Tratar o Amplify como trilha opcional e nao critica durante o freeze.
8. Configurar proteção de branch em `main`.
9. Validar `CI QA` em `dev`.
10. Abrir um PR de teste `dev -> main` para confirmar os deploys automáticos de `staging`.

## Configuração do repositório no GitHub

### Actions

Confirmar em `Settings -> Actions -> General`:

- GitHub Actions habilitado
- permissões padrão compatíveis com execução dos workflows
- se houver política restritiva de actions, permitir os actions usados no projeto

Actions principais usados:

- `actions/checkout`
- `actions/setup-node`
- `actions/setup-java`
- `actions/upload-artifact`
- `github/codeql-action/*`
- `aquasecurity/setup-trivy`

### Branches

Recomendação:

- `main` como branch padrão
- `dev` como branch de integração contínua

### Branch protection

Configurar em `Settings -> Branches`:

#### `main`

- exigir pull request
- bloquear push direto
- exigir status checks:
  - `CI QA / frontend`
  - `CI QA / smoke`
  - `CI QA / backend`
  - `CI QA / security`
  - `CI QA / functional`
  - `Security Baseline / Secret Scan (Gitleaks)`
  - `Security Baseline / Vulnerability Scan (Trivy)`
- se `ENABLE_GITHUB_CODEQL=true`, exigir também:
  - `Security Baseline / Dependency Review (PR)`
  - `Security Baseline / CodeQL (SAST)`

#### `dev`

Opcional, mas recomendado:

- exigir os checks de contexto do `CI QA`
- bloquear push direto, se o time quiser usar PR também para integração

## Environments do GitHub

Criar:

- `staging`
- `prod`

Recomendação:

- usar aprovação manual em `prod`
- em `staging`, deixar sem aprovação se a meta for fluxo rápido de homologação

## Variáveis e secrets de `staging`

### Vars obrigatórias

- `AWS_REGION`
- `AWS_ACCOUNT_ID`
- `PROJECT_NAME`
- `API_URL`

### Vars funcionais da demo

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

### Vars mobile staging

- `MOBILE_STAGING_APP_ID`
- `MOBILE_STAGING_APP_NAME`

### Vars operacionais opcionais

- `RDS_INSTANCE_ID`
- `MANAGE_ECS_FRONTEND`
- `ENABLE_GITHUB_CODEQL`

### Vars de apresentações

- `PRESENTATIONS_BUCKET`
- `PRESENTATIONS_PREFIX`
- `PRESENTATIONS_CLOUDFRONT_DISTRIBUTION_ID`
- `PRESENTATIONS_BASIC_AUTH_FUNCTION_NAME`
- `PRESENTATIONS_BASIC_AUTH_REALM`
- `PRESENTATIONS_BASIC_AUTH_USER`

### Secrets obrigatórios

- `AWS_ROLE_TO_ASSUME`

### Secrets opcionais

- `PRESENTATIONS_BASIC_AUTH_PASSWORD`

## Variáveis e secrets de `prod`

### Vars obrigatórias

- `AWS_REGION`
- `AWS_ACCOUNT_ID`
- `PROJECT_NAME`
- `API_URL`

### Vars funcionais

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

### Vars operacionais opcionais

- `ENABLE_GITHUB_CODEQL`

### Secrets obrigatórios

- `AWS_ROLE_TO_ASSUME`

## Mapeamento rápido por workflow

### `CI QA`

Não depende de `environment`, AWS nem secrets externos. Depois que o código estiver no repo novo, já deve rodar.

### `Security Baseline`

Não depende de AWS. Em repo privado, `dependency-review` e `codeql` só rodam se:

- `vars.ENABLE_GITHUB_CODEQL=true`

### `Staging | ECS App Deploy`

Depende de `environment: staging` com:

- `AWS_REGION`
- `AWS_ACCOUNT_ID`
- `PROJECT_NAME`
- `API_URL`
- `AWS_ROLE_TO_ASSUME`

E também consome flags `VITE_*` e dados opcionais de clima/WhatsApp.

### `Staging | Amplify Frontend Deploy (Paused)`

No freeze atual, nao deve ser usado como rota oficial da demo.

Se for reativado depois, depende de `environment: staging` com:

- `AWS_REGION`
- `AWS_ACCOUNT_ID`
- `AMPLIFY_APP_ID`
- `AMPLIFY_BRANCH`
- `API_URL`
- `AWS_ROLE_TO_ASSUME`

### `Staging | Android App Build`

Depende de `environment: staging` com:

- `API_URL`
- `MOBILE_STAGING_APP_ID`
- `MOBILE_STAGING_APP_NAME`

E reutiliza várias flags `VITE_*`.

### `Staging | Suspend and Resume`

Depende de `environment: staging` com:

- `AWS_REGION`
- `AWS_ACCOUNT_ID`
- `PROJECT_NAME`
- `AWS_ROLE_TO_ASSUME`

Opcional:

- `RDS_INSTANCE_ID`
- `MANAGE_ECS_FRONTEND`

### `Production | ECS App Deploy`

Depende de `environment: prod` com:

- `AWS_REGION`
- `AWS_ACCOUNT_ID`
- `PROJECT_NAME`
- `API_URL`
- `AWS_ROLE_TO_ASSUME`

### `Production | Amplify Frontend Deploy (Paused)`

No freeze atual, nao deve ser usado como rota oficial.

Se for reativado depois, depende de `environment: prod` com:

- `AWS_REGION`
- `AWS_ACCOUNT_ID`
- `AMPLIFY_APP_ID`
- `AMPLIFY_BRANCH`
- `API_URL`
- `AWS_ROLE_TO_ASSUME`

### `Presentations | Publish Static Materials`

Depende do environment configurado para esse fluxo com:

- `AWS_REGION`
- `AWS_ACCOUNT_ID`
- `PRESENTATIONS_BUCKET`
- `PRESENTATIONS_PREFIX`
- `PRESENTATIONS_CLOUDFRONT_DISTRIBUTION_ID` opcional
- `AWS_ROLE_TO_ASSUME`

### `Presentations | Configure Basic Auth`

Depende do environment configurado para esse fluxo com:

- `AWS_REGION`
- `AWS_ACCOUNT_ID`
- `PRESENTATIONS_CLOUDFRONT_DISTRIBUTION_ID`
- `PRESENTATIONS_BASIC_AUTH_FUNCTION_NAME` opcional
- `PRESENTATIONS_BASIC_AUTH_REALM` opcional
- `PRESENTATIONS_BASIC_AUTH_USER`
- `PRESENTATIONS_BASIC_AUTH_PASSWORD`
- `AWS_ROLE_TO_ASSUME`

## OIDC com AWS

Os workflows de deploy usam OIDC. No repo novo, a trust policy da role AWS precisa aceitar o repositório `mmicias/APP-CONDO-TDS`.

Na prática, revisar:

- provider `token.actions.githubusercontent.com`
- audience `sts.amazonaws.com`
- subject do repo novo

Como os workflows de deploy usam `environment`, os subjects mais importantes tendem a ser:

- `repo:mmicias/APP-CONDO-TDS:environment:staging`
- `repo:mmicias/APP-CONDO-TDS:environment:prod`

Se a role antiga estiver presa ao repo anterior, os deploys vão falhar mesmo com o workflow correto.

## Amplify no repo novo

Se o frontend de staging/produção estiver integrado ao Amplify por conexão com GitHub, é preciso:

1. reconectar o app Amplify ao repo novo
2. confirmar a branch usada no build
3. validar se o `AMPLIFY_APP_ID` atual continua valendo

Se o app atual não puder ser reapontado, criar um novo app Amplify e atualizar:

- `AMPLIFY_APP_ID`
- `AMPLIFY_BRANCH`

## Validação após bootstrap

### Etapa 1

Fazer um `push` simples em `dev` e confirmar:

- `CI QA` iniciou
- `CI QA` concluiu com sucesso

### Etapa 2

Abrir um PR de `dev` para `main` e confirmar:

- `CI QA` rodou no PR
- `Security Baseline` rodou no PR
- branch protection respeitou os checks

### Etapa 3

Fazer merge do PR e confirmar:

- `Staging | ECS App Deploy` rodou quando houve mudança operacional da demo
- o workflow do Amplify permaneceu pausado

### Etapa 4

Se houver escopo mobile:

- executar `Staging | Android App Build`
- baixar o artefato
- validar instalação e login

## Critério de pronto

O repo novo pode ser considerado pronto para operação quando:

- `CI QA` roda em `dev`
- `Security Baseline` roda em PR para `main`
- merge em `main` aciona os deploys automáticos de `staging`
- workflows manuais de `prod`, mobile e apresentações aparecem e executam
- OIDC funciona sem erro de role
- Amplify está ligado ao repo novo correto

# Terraform - AWS Amplify Frontend

Módulo para publicar o frontend React/Vite no AWS Amplify e manter o backend no ECS (por exemplo `api.tds.techuser.com.br`).

## O que este módulo cria

- Amplify App conectado ao repositório GitHub
- Amplify Branch (default `main`)
- Build spec para monorepo (`frontend/`)
- Variáveis de build do frontend (`VITE_*`)
- Associação opcional de domínio customizado (`app.techuser.com.br` ou composto como `app.tds.techuser.com.br`)

## Pré-requisitos

1. Terraform >= `1.6`
2. AWS CLI autenticado na conta correta
3. Domínio delegado no Route53 (se for usar domínio customizado)
4. API já publicada (exemplo: `https://api.tds.techuser.com.br`)
5. Repositório GitHub acessível pelo token informado
6. Token GitHub com acesso ao repositório (PAT fine-grained ou classic), apenas se optar por Terraform para criar/recriar a app

## Deploy

1. Entre no diretório:
   - `cd infra/terraform/aws-amplify-frontend`
2. Gere `terraform.tfvars`:
   - `cp terraform.tfvars.example terraform.tfvars`
3. Defina token no ambiente (evita token em arquivo/histórico):
   - `export TF_VAR_github_access_token='SEU_TOKEN_GITHUB'`
4. Ajuste no `terraform.tfvars`:
   - `repository_url`
   - `vite_api_url`
   - `custom_domain_name`
   - `custom_domain_prefix`
   - para `app.tds.techuser.com.br`, use:
     - `custom_domain_name = "tds.techuser.com.br"`
     - `custom_domain_prefix = "app"`
5. Execute:
   - `terraform init`
   - `terraform plan`
   - `terraform apply`

## Segurança recomendada

- Não commitar `terraform.tfvars`
- Usar state remoto com criptografia (`S3 + DynamoDB + KMS`)
- Usar token GitHub com escopo mínimo e expiração curta
- Rotacionar token periodicamente
- Manter CORS da API restrito ao domínio real do frontend

## Observações

- O build roda dentro da pasta `frontend`.
- O módulo expõe outputs úteis para o CI/CD:
  - `amplify_app_id`
  - `amplify_branch_name`
  - `amplify_branch_web_url`
- O template atual também injeta:
  - `vite_enable_theme_toggle`
  - `vite_enable_estoque_module`
  - `vite_weather_lat`
  - `vite_weather_lon`
  - `vite_weather_location_label`
- Para trocar flags de release por ambiente, altere:
  - `vite_enable_morador_portal`
  - `vite_enable_morador_module`
- Para canais WhatsApp configuráveis do módulo morador, use:
  - `vite_whatsapp_grupo_moradores`
  - `vite_whatsapp_casa_plan`
- Se usar `custom_domain_name`, o Terraform aguarda verificação DNS do Amplify.
- Para subdomínio composto como `app.tds.techuser.com.br`, prefira:
  - `custom_domain_name = "tds.techuser.com.br"`
  - `custom_domain_prefix = "app"`
- O módulo atual já suporta essa estratégia sem precisar aceitar ponto em `custom_domain_prefix`.
- Em produção, prefira o workflow oficial do GitHub Actions para deploy do frontend. O CloudShell deve ser usado apenas para diagnóstico ou contingência.

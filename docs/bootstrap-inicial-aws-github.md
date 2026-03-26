# Bootstrap Inicial: AWS Nova + GitHub Novo

## Objetivo

Preparar uma conta AWS nova e uma conta/repositório GitHub novos para o projeto, sem ainda executar a migração completa ou o deploy final.

Este documento foca apenas no bootstrap inicial seguro e mínimo.

## Freeze operacional atual

Enquanto a demo estiver congelada:

- o caminho público estável permanece em `ECS/ALB`
- o frontend no Amplify fica fora da trilha crítica
- qualquer arquivo local de Terraform com credenciais ou valores reais deve permanecer apenas na máquina do operador

## Ordem recomendada

1. Preparar a conta AWS nova.
2. Preparar a conta GitHub nova e o repositório.
3. Criar a base de acesso entre GitHub e AWS.
4. Preparar o backend remoto do Terraform.
5. Preparar domínio, certificado e parâmetros mínimos.
6. Só depois partir para Terraform e pipelines.

## 1. Conta AWS nova

### Segurança básica da conta

- habilitar MFA no usuário root
- não usar root para operação do projeto
- criar um usuário/role administrativa para uso diário
- revisar `Billing` e habilitar alertas de custo
- definir região principal do projeto

### Itens mínimos que eu recomendo criar primeiro

- budget com alerta por e-mail
- usuário administrativo ou role administrativa
- access pattern definido:
  - AWS CLI local
  - ou SSO/IAM Identity Center

### Região recomendada

Definir uma região principal única, por exemplo:

- `us-east-1`

Essa mesma região precisa ser refletida depois em:

- Terraform
- GitHub Actions
- ECR
- ECS
- Amplify
- ACM, quando aplicável

## 2. Conta GitHub nova

### Itens mínimos

- ativar MFA
- revisar e-mail principal
- cadastrar chave SSH correta
- criar ou validar o repositório do projeto

### Repositório

No repositório novo, garantir:

- `main` criada
- `dev` criada
- GitHub Actions habilitado
- branch padrão definida

## 3. Conexão GitHub -> AWS

### OIDC

Antes dos workflows de deploy, preparar:

- provider `token.actions.githubusercontent.com` na AWS
- role de deploy assumível por GitHub Actions

A trust policy deve aceitar o repo novo.

### Secret que vai para o GitHub depois

- `AWS_ROLE_TO_ASSUME`

Mas antes disso a role precisa existir na AWS.

## 4. Backend remoto do Terraform

Antes de aplicar os módulos de infra, eu recomendo já preparar:

- bucket S3 para state do Terraform
- tabela DynamoDB para lock

Isso evita começar com state local e depois ter que migrar no meio do caminho.

### Convenção sugerida

- bucket de state:
  - `app-condo-darly-tfstate-<account-id>`
- tabela lock:
  - `app-condo-darly-tf-lock`

## 5. DNS e certificado

Antes do primeiro deploy real, decidir:

- domínio raiz
- subdomínio do app
- subdomínio da API

Exemplo para o projeto:

- `app.tds.techuser.com.br`
- `api.tds.techuser.com.br`

Observação importante para o Amplify:

- se o frontend for publicado como `app.tds.techuser.com.br`, o ajuste mais limpo é:
  - `custom_domain_name = "tds.techuser.com.br"`
  - `custom_domain_prefix = "app"`
- isso reaproveita o módulo atual sem precisar liberar ponto em `custom_domain_prefix`

### AWS

Preparar:

- Hosted Zone no Route53
- certificado ACM válido para:
  - `app.<dominio>`
  - `api.<dominio>`
  - ou wildcard, se for a estratégia

## 6. Segredos e parâmetros mínimos

Para o backend funcionar depois, preparar no SSM:

- `DATABASE_URL`
- `JWT_SECRET`
- `MAIL_HOST`
- `MAIL_PORT`
- `MAIL_USER`
- `MAIL_PASS`

Caminho sugerido:

- `/app-condo-tds/staging/backend/...`

## 7. GitHub do projeto

### Environments

Criar:

- `staging`
- `prod`

### Vars e secrets

Ainda não precisa preencher tudo agora, mas deixe mapeado o que será necessário:

- `AWS_REGION`
- `AWS_ACCOUNT_ID`
- `PROJECT_NAME`
- `API_URL`
- `AWS_ROLE_TO_ASSUME`

No freeze atual, `AMPLIFY_APP_ID` deixa de ser variável obrigatória para operação da demo.

Referências:

- [github-actions-new-repo-bootstrap.md](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/docs/legacy/migration/github-actions-new-repo-bootstrap.md)
- [github-vars-secrets-migration-checklist.md](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/docs/legacy/migration/github-vars-secrets-migration-checklist.md)

## 8. Token GitHub para Amplify/Terraform

Se o Amplify for criado via Terraform, você vai precisar de um token GitHub com acesso ao repo.

Preparar:

- token com escopo mínimo
- validade curta
- uso via variável:
  - `TF_VAR_github_access_token`

Recomendação prática:

- preferir `Fine-grained personal access token`
- limitar ao repositório:
  - `mmicias/APP-CONDO-TDS`
- permissões mínimas tentadas primeiro:
  - `Contents: Read-only`
  - `Metadata: Read-only`

Fallback operacional:

- se o Amplify rejeitar o fine-grained token na criação da app, usar temporariamente um `Classic PAT` com escopo `repo` apenas para o bootstrap do Amplify
- depois que a app estiver criada e integrada, rotacionar ou remover o token conforme a estratégia adotada

Uso seguro no shell:

```bash
export TF_VAR_github_access_token='SEU_TOKEN_GITHUB'
```

Evitar:

- commitar token em `terraform.tfvars`
- salvar token em documentação
- reutilizar token sem expiração

## 9. Checklist do que deve estar pronto antes do primeiro Terraform

- [ ] conta AWS com MFA e acesso administrativo operacional
- [ ] orçamento/alerta de custo
- [ ] região principal definida
- [ ] conta GitHub com MFA
- [ ] repositório com `main` e `dev`
- [ ] chave SSH validada
- [ ] OIDC GitHub -> AWS desenhado ou criado
- [ ] role de deploy criada
- [ ] bucket S3 de state criado
- [ ] tabela DynamoDB de lock criada
- [ ] Route53 preparado
- [ ] certificado ACM emitido ou em emissão
- [ ] parâmetros SSM mínimos planejados

## 10. Próximo passo depois deste bootstrap

Depois que este bootstrap inicial estiver pronto, o caminho certo é:

1. preparar `terraform.tfvars` do ECS/ALB
2. preparar `terraform.tfvars` do Amplify
3. aplicar a infra com Terraform
4. preencher `vars/secrets` do GitHub
5. validar pipelines

Referências:

- [aws-new-account-terraform-runbook.md](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/docs/legacy/migration/aws-new-account-terraform-runbook.md)
- [github-actions-new-repo-bootstrap.md](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/docs/legacy/migration/github-actions-new-repo-bootstrap.md)

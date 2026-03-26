# Fluxo DevOps Recomendado

## Objetivo

Definir um fluxo operacional unico para o projeto `app-condo-darly`, coerente com o CI/CD que ja existe no GitHub Actions e aderente a boas praticas de DevOps para web e mobile.

Este fluxo foi pensado para:

- desenvolvimento local rapido
- validacao automatica antes de merge
- promocao controlada para `staging`
- deploy manual e rastreavel na AWS
- geracao oficial de artefatos mobile no CI

## Estado atual do projeto

Hoje o repositorio ja possui a base necessaria:

- desenvolvimento local com Docker, migrate e seed
- `CI QA` automatico no GitHub Actions
- `Security Baseline` para seguranca
- deploy web operacional em ECS
- sem pipeline ativa de Amplify no freeze atual
- build Android de `staging` no GitHub Actions
- deploy AWS com OIDC e `environment` separado

Na pratica, o projeto ja suporta um fluxo profissional. O principal ajuste agora e padronizar a operacao do time em cima do que ja existe.

## Principio central

A branch canonica de integracao e entrega deve ser `main`.

Isso e importante porque os workflows de deploy e build operacional do projeto ja exigem `main`:

- `Staging | ECS App Deploy`
- `Production | ECS App Deploy`
- `Staging | Android App Build`

O fluxo recomendado do time passa a ser:

- `dev` como branch operacional de integracao continua
- `CI QA` rodando em `dev`
- `CI QA` rodando em `qa`
- Pull Request de `dev` para `main`
- deploy AWS de `staging` acionado manualmente a partir de `main`
- PR automatico de `qa -> main` apos `CI QA` verde em `qa`, quando a workflow de promocao ja estiver presente na branch padrao

`main` continua sendo a origem oficial de promocao, mas a promocao deixa de depender de acionamento manual solto.

## Estrategia de branches

### Branches oficiais

- `main`
  - branch protegida
  - linha oficial pronta para homologacao e publicacao
  - sem push direto
- `feature/*`
  - desenvolvimento de funcionalidades
  - exemplos:
    - `feature/portal-morador-ajustes`
    - `feature/demo-seed-condominios`
- `hotfix/*`
  - correcao urgente com escopo pequeno
  - exemplo:
    - `hotfix/login-admin-staging`

### Regra recomendada

- criar `feature/*` ou `hotfix/*` preferencialmente a partir de `dev`
- integrar em `dev`
- abrir Pull Request de `dev` para `main`
- usar `main` como fonte unica para disparar manualmente o deploy de `staging`
- manter `prod` com promocao manual controlada

## Fluxo Web recomendado

### 1. Desenvolvimento local

Fluxo base:

```bash
cp .env.dev.example .env.dev
make dev-up
make dev-migrate
make dev-seed
```

Validacoes recomendadas antes do PR:

- navegar no frontend local
- validar login e tenant
- rodar `make qa-predeploy` quando a mudanca impactar fluxo relevante
- confirmar que a mudanca funciona com massa de dados de demo ou seed

### 2. Pull Request

Fluxo recomendado:

1. criar branch `feature/*`
2. desenvolver localmente
3. abrir PR para `dev` quando fizer sentido
4. consolidar em `dev`
5. aguardar `CI QA` em `dev`
6. abrir PR de `dev` para `main`
7. aguardar `CI QA`
8. aguardar `Security Baseline`
9. revisar impacto funcional
10. fazer merge em `main`

### 3. Validacao no GitHub

O PR deve ser considerado pronto apenas quando:

- `CI QA` estiver verde
- `Security Baseline` estiver verde ou aprovado com excecao justificada
- houver revisao humana quando a mudanca afetar fluxo sensivel

### 4. Deploy para staging

Depois do merge do PR em `main`, o deploy de `staging` deve ser disparado manualmente:

- mudanca de backend:
  - `Staging | ECS App Deploy`
- mudanca de frontend:
  - `Staging | ECS App Deploy`
- mudanca full-stack:
  1. `Staging | ECS App Deploy`

Regras do deploy manual de `staging`:

- selecionar a branch `main`
- confirmar explicitamente com `STAGING`
- usar `image_tag` manual apenas quando houver rollback controlado

Checklist operacional curta:

- `docs/deploy-checklist-demo.md`
- `docs/legacy/migration/github-actions-new-repo-bootstrap.md`

### 5. Homologacao em staging

Checklist minimo:

- login dos perfis afetados
- navegacao principal da funcionalidade alterada
- integracao API -> frontend
- smoke de tenant correto
- validacao visual final quando houver mudanca de interface

Documento de apoio:

- `docs/homologacao-funcional.md`
- `docs/deploy-checklist-demo.md`

### 6. Producao

Depois da aprovacao em `staging`:

1. confirmar que `main` contem exatamente a versao aprovada
2. executar deploy de producao manualmente
3. usar `environment: prod` com aprovacao
4. registrar data, versao e responsavel

## Fluxo Mobile recomendado

## Principio importante

O build local do app serve para desenvolvimento e validacao rapida.

O artefato oficial de distribuicao deve ser gerado no GitHub Actions, nao na maquina do desenvolvedor.

Isso melhora:

- rastreabilidade
- repetibilidade
- historico de artefatos
- confianca no pacote entregue

### 1. Desenvolvimento local

Uso recomendado:

- alterar frontend/mobile localmente
- testar no navegador, Android Studio, emulador ou dispositivo
- gerar pacote local apenas para depuracao ou verificacao rapida

### 2. Pull Request

Mesmo fluxo do web:

1. branch `feature/*`
2. desenvolvimento local
3. integracao em `dev`
4. `CI QA`
5. PR de `dev` para `main`
6. `Security Baseline`
7. merge

### 3. Build oficial de staging

Depois do merge em `main`, executar:

- `Staging | Android App Build`

Esse workflow deve ser tratado como a origem oficial do APK/AAB de `staging`.

### 4. Validacao de homologacao mobile

Checklist minimo:

- instalar o APK gerado no CI
- validar login
- validar tenant
- validar navegacao principal
- validar integracoes com backend de `staging`
- validar comportamento em dispositivo real

### 5. Release mobile

Fluxo recomendado para maturidade:

1. partir de `main`
2. gerar artefato release assinado em workflow dedicado
3. publicar em trilha controlada:
   - distribuicao interna
   - testers
   - loja, quando aplicavel

No estado atual do projeto, a parte madura ja existente e o build Android de `staging`. A publicacao formal de release pode evoluir depois sem quebrar o fluxo principal.

## Branch protection recomendada

Configurar no GitHub para `main`:

- bloquear push direto
- exigir Pull Request antes de merge
- exigir branch atualizada antes do merge
- exigir `CI QA`
- exigir `Security Baseline`
- exigir aprovacao de review quando a mudanca for funcional ou estrutural
- restringir bypass administrativo

## Regra de ambientes

### DEV local

- ambiente do desenvolvedor
- rapido
- livre para iteracao
- pode usar seed rica de demo

### GitHub QA

- gate de validacao
- nao substitui homologacao funcional
- deve barrar merge com erro tecnico

### Staging

- ambiente oficial de homologacao
- deve refletir o que esta em `main`
- frontend e backend servidos em ECS/ALB durante o freeze da demo
- trilha do Amplify pausada ate investigacao dedicada

### Producao

- promocao manual
- aprovacao explicita
- sem uso de branch temporaria

## O que e boa pratica e o que ainda pode evoluir

### Ja esta alinhado com boas praticas

- CI automatizado antes de promover
- deploy manual e controlado em ambiente cloud
- separacao entre `staging` e `prod`
- OIDC no GitHub para AWS
- segregacao entre API, frontend e mobile

### Evolucoes recomendadas

- reduzir ambiguidade entre `dev`, `develop` e `main`
- consolidar `main` como branch unica de promocao
- adicionar regra obrigatoria de reviews no merge
- evoluir para promover o mesmo artefato entre ambientes quando fizer sentido
- criar workflow dedicado de release mobile assinado
- registrar changelog ou release notes por versao aprovada

## Sequencia operacional resumida

### Web

1. DEV local
2. branch `feature/*`
3. PR para `main`
4. `CI QA`
5. `Security Baseline`
6. merge
7. deploy manual para `staging`
8. homologacao
9. deploy manual para `prod`

### Mobile

1. DEV local
2. branch `feature/*`
3. PR para `main`
4. `CI QA`
5. `Security Baseline`
6. merge
7. `Staging | Android App Build`
8. homologacao em dispositivo
9. release assinada em workflow futuro ou trilha dedicada

## Conclusao

Sim, a estrategia abaixo e coerente com o projeto:

- WEB local DEV -> GitHub QA e PR -> merge -> AWS deploy
- APP mobile local -> GitHub QA -> build oficial no GitHub -> homologacao -> pacote/release

Essa e a melhor direcao para o momento atual do repositorio, porque respeita a arquitetura existente e organiza a entrega com menos risco operacional.
Observacao operacional:

- `CI QA` deve rodar em `push` para `dev`, `qa` e `feature/*`
- `CI QA` nao deve rerodar em `push` para `main`; a validacao principal acontece no PR antes do merge

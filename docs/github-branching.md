# Fluxo de Branching e Release

## Estrategia recomendada

- `main`
  - branch protegida
  - representa a linha oficial de integracao, homologacao e promocao
  - sem push direto
- `feature/*`
  - desenvolvimento de cada demanda
  - exemplos:
    - `feature/auth-fix-tenant-login`
    - `feature/admin-central-solicitacoes`
- `hotfix/*`
  - correcao urgente com escopo pequeno e rastreavel
  - exemplo:
    - `hotfix/login-admin-staging`

## Fluxo operacional

1. Criar branch a partir de `main`
   - `git checkout main`
   - `git pull origin main`
   - `git checkout -b feature/nome-da-demanda`
2. Desenvolver e commitar na branch da demanda
3. Abrir Pull Request para `main`
4. Aguardar `CI QA`
5. Aguardar `Security Baseline`
6. Revisar impacto funcional
7. Fazer merge em `main`
8. Disparar manualmente o deploy de `staging` a partir de `main`
9. Validar `staging`

## Regras por trilha

### Web

- backend:
  - `Staging | ECS App Deploy`
- frontend:
  - `Staging | ECS App Deploy`
- full-stack:
  1. deploy ECS do app completo

### Mobile

- gerar build oficial de homologacao com:
  - `Staging | Android App Build`
- nao tratar APK local como artefato oficial
- usar build local apenas para iteracao e depuracao

## Regras recomendadas no GitHub

Configurar em `Settings > Branches > Branch protection rules` para a branch `main`:

- bloquear push direto
- exigir Pull Request antes de merge
- exigir status checks:
  - `CI QA / frontend`
  - `CI QA / smoke`
  - `CI QA / backend`
  - `CI QA / security`
  - `CI QA / functional`
  - `Security Baseline / Secret Scan (Gitleaks)`
  - `Security Baseline / Vulnerability Scan (Trivy)`
  - `Security Baseline / Dependency Review (PR)` quando disponivel
  - `Security Baseline / CodeQL (SAST)` quando habilitado
- exigir branch atualizada antes do merge
- restringir quem pode aprovar bypass

## Regra de deploy

Os workflows operacionais do projeto foram ajustados para:

- executar `QA Gate` antes do deploy
- permitir deploy apenas quando a branch da execucao for `main`
- exigir acionamento manual para `staging`
- evitar rerun completo de `CI QA` em `push` para `main`

Isso reduz o risco de publicar em `staging` codigo vindo de branch temporaria.

## Fluxo recomendado para o time

- desenvolvimento diario:
  - `feature/*`
- urgencia:
  - `hotfix/*`
- homologacao:
  - merge em `main`
  - deploy ECS manual para `staging`
- producao:
  - deploy manual a partir de `main`
  - com aprovacao explicita no environment `prod`

## O que nao fazer

- nao desenvolver direto em `main`
- nao usar `staging` como branch paralela de codigo
- nao disparar deploy de branch temporaria
- nao subir mudancas sem `CI QA`

## Referencia principal

Para o fluxo completo de operacao, incluindo web, mobile, QA, homologacao e promocao, consultar:

- `docs/devops-flow.md`

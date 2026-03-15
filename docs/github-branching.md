# Fluxo de Branching e Release

## Estrategia recomendada

- `main`
  - branch protegida
  - representa a linha pronta para homologacao em `staging`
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
8. Rodar `AWS Deploy ECS` a partir de `main`
9. Validar `staging`

## Regras recomendadas no GitHub

Configurar em `Settings > Branches > Branch protection rules` para a branch `main`:

- bloquear push direto
- exigir Pull Request antes de merge
- exigir status checks:
  - `qa-full` (workflow `CI QA`)
  - `Secret Scan (Gitleaks)`
  - `Vulnerability Scan (Trivy)`
  - `Dependency Review (PR)` quando disponivel
  - `CodeQL (SAST)` quando habilitado
- exigir branch atualizada antes do merge
- restringir quem pode aprovar bypass

## Regra de deploy

O workflow `AWS Deploy ECS` foi ajustado para:

- executar `QA Gate` antes do deploy
- permitir deploy apenas quando a branch da execucao for `main`

Isso reduz o risco de publicar em `staging` codigo vindo de branch temporaria.

## Fluxo recomendado para o time

- desenvolvimento diario:
  - `feature/*`
- urgencia:
  - `hotfix/*`
- homologacao:
  - merge em `main`
  - deploy manual para `staging`
- producao:
  - futuro
  - preferencialmente por tag/release aprovada

## O que nao fazer

- nao desenvolver direto em `main`
- nao usar `staging` como branch paralela de codigo
- nao disparar deploy de branch temporaria
- nao subir mudancas sem `CI QA`

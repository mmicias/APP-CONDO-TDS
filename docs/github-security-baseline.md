# GitHub Security Baseline

Este projeto adota um baseline minimo de seguranca na esteira GitHub.

## O que foi habilitado

- Workflow `.github/workflows/security-baseline.yml`
  - `Dependency Review` em `pull_request` (bloqueia severidade `high` ou maior)
    - Executa automaticamente em repositorio publico
    - Em repositorio privado, habilitar com `vars.ENABLE_GITHUB_CODEQL=true`
  - `Gitleaks` em `push` e `pull_request` (segredos expostos)
  - `Trivy` em `push` e `pull_request` (vulnerabilidades `HIGH/CRITICAL`)
    - Upload SARIF depende de Code Scanning habilitado no repo
  - `CodeQL` (SAST) para `javascript-typescript`
    - Executa automaticamente em repositorio publico
    - Em repositorio privado, habilitar com `vars.ENABLE_GITHUB_CODEQL=true`

- Dependabot em `.github/dependabot.yml`
  - Atualizacao semanal para:
    - GitHub Actions
    - `backend` (npm)
    - `frontend` (npm)

## Criterios minimos (recomendado)

- Branch protection/ruleset na branch principal exigindo checks:
  - `CI QA / frontend`
  - `CI QA / smoke`
  - `CI QA / backend`
  - `CI QA / security`
  - `CI QA / functional`
  - `Security Baseline / Dependency Review (PR)`
  - `Security Baseline / Secret Scan (Gitleaks)`
  - `Security Baseline / Vulnerability Scan (Trivy)`
  - `Security Baseline / CodeQL (SAST)` (quando habilitado)
- Revisao obrigatoria de PR por pelo menos 1 aprovador.
- Secret scanning e push protection habilitados no GitHub (quando plano permitir).

## Observacao de licenciamento

- `CodeQL` em repositorio privado exige licenca de GitHub Code Security.
- `Dependency Review` em repositorio privado exige licenca de GitHub Code Security.
- Secret Scanning/Push Protection em repositorio privado exige GitHub Secret Protection.
- Sem esses add-ons, o baseline continua funcional com `Dependency Review + Gitleaks + Trivy + Dependabot`.

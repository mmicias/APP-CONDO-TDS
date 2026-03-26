# Condo TDS

Repositório técnico: `app-condo-darly`

Plataforma de gestão condominial web + mobile, com múltiplos perfis, multi-condomínio, operação administrativa, zeladoria, lazer, comunicação e trilha de expansão modular.

## Status atual

O produto já não deve ser tratado como MVP simples.

Estado atual:

- autenticação segmentada por tela
- multi-condomínio
- síndico local
- módulo administrador
- plataforma
- morador
- zeladoria
- lazer
- câmeras em primeira fase
- deploy separado de API e frontend
- QA pré-deploy consolidado

Resumo técnico:

- frontend: React + Vite + TypeScript
- backend: NestJS + Prisma + PostgreSQL
- mobile: Capacitor
- deploy web:
  - API em ECS
  - frontend publico da demo em ECS/ALB
  - Amplify pausado para investigacao dedicada

## Entradas de login

- Morador:
  - `/`
  - `/morador/login`
- Operacional:
  - `/operacional/login`
  - `Síndico` e `Zelador`
- Administrativo:
  - `/administrativo/login`
  - `Administrador profissional`
- Plataforma:
  - `/plataforma/login`
  - `Plataforma`

## Módulos principais

- Morador
- Zeladoria
- Ouvidoria
- Ocorrências
- Comunicados
- Anúncios
- Lazer
- Estoque
- WhatsApp Grupo
- Condomínios
- Plataforma
- Câmeras

## Desenvolvimento local

### Ambiente de desenvolvimento

```bash
cp .env.dev.example .env.dev
make dev-up
make dev-migrate
make dev-seed
```

Acessos:

- frontend: `http://localhost:5173`
- backend: `http://localhost:3001`
- docs da API: `http://localhost:3001/docs`

### Ambiente de teste

```bash
cp .env.test.example .env.test
make test-up
make test-migrate
make test-seed
```

## QA

Execução principal:

```bash
make qa-predeploy
```

Execução dentro da rede Docker:

```bash
make qa-predeploy-docker
```

Estado de referência atual:

- `Resumo QA pre-deploy: PASS=12 FAIL=0`

## Deploy

### Staging

- app completo:
  - `Staging | ECS App Deploy`
- frontend em Amplify:
  - `Staging | Amplify Frontend Deploy (Paused)`

### Produção

- app completo:
  - `Production | ECS App Deploy`
- frontend em Amplify:
  - `Production | Amplify Frontend Deploy (Paused)`

## Android

Workflow:

- `Staging | Android App Build`

## Documentação central

- estado atual:
  - `docs/current-status.md`
- demo:
  - `docs/demo.md`
- arquitetura:
  - `docs/architecture.md`
- deploy:
  - `docs/aws-deploy.md`
- fluxo DevOps:
  - `docs/devops-flow.md`
- branching e release:
  - `docs/github-branching.md`
- QA:
  - `docs/qa-local.md`
- homologação funcional:
  - `docs/homologacao-funcional.md`
- homologação manual local:
  - `docs/homologacao-manual-dev.md`
- mobile:
  - `docs/mobile.md`
- estrutura:
  - `docs/structure.md`
- evolução para microserviços:
  - `docs/microservices-evolution.md`

## Câmeras

O módulo de câmeras está implementado em primeira fase:

- catálogo
- RBAC
- auditoria
- token temporário de stream
- UI inicial

O streaming real depende de gateway local e integração com DVR/NVR.

## Apresentações e materiais

Subdomínio:

- `https://presentations.techuser.com.br`

Publicação:

- `Presentations | Publish Static Materials`

Proteção:

- `Presentations | Configure Basic Auth`

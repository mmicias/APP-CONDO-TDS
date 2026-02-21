# Arquitetura do Projeto

Este documento consolida a arquitetura funcional e tecnica do `app-condo-darly`.

## Visao Geral

- Frontend: React + Vite
- Backend: NestJS + Prisma
- Banco: PostgreSQL
- Realtime: SSE (Server-Sent Events) para Zeladoria e Morador/Avisos
- Uploads locais (dev): pasta `uploads/` e rotas estaticas no backend

## Modulos Backend (Resumo)

- `auth`: login, cadastro, reset de senha, perfil
- `users`: gestao de usuarios (admin)
- `comunicados`: mural interno
- `ocorrencias`: abertura e tratamento de ocorrencias com anexo
- `ouvidoria`: sugestoes/reclamacoes com resposta administrativa
- `anuncios`: classificados/anuncios com imagem
- `zeladoria`: tarefas operacionais com status e stream SSE
- `morador`: avisos de obra/vazamento com status, fotos antes/depois e stream SSE
- `areas`: cadastro de areas comuns
- `transparencia`: publicacoes de transparencia

## Modelo de Seguranca

- Autenticacao JWT (`Authorization: Bearer <token>`)
- Controle por perfil com `RolesGuard`
- Perfis: `ADMIN` e `MORADOR`

## Fluxos Criticos

- Morador cria aviso com fotos antes/depois
- API valida token e DTO
- Persistencia em `MoradorAviso` e `MoradorAvisoFoto`
- Evento de atualizacao via `MoradorGateway` (SSE)
- Notificacao assina ponto de extensao para push em lote

## Ambientes

- Dev local: `docker-compose.dev.yml`
- Prod EC2: `docker-compose.yml` com dominio unico
- Prod ECS: ALB + ECS + RDS + subdominio `api` (referencia em `docs/aws-deploy.md`)

## Diagramas

- Arquivo visual principal: `docs/diagrams.html`
- Para abrir via servidor local:
  - `make docs-serve`
  - acessar `http://localhost:8090/diagrams.html`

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
- `cameras` (planejado): catalogo, autorizacao e visualizacao de streams via gateway local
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

## Modulo de Cameras (Planejado)

Desenho arquitetural recomendado:
- camera cabeada -> DVR/NVR -> gateway local -> API cloud -> frontend web/app

Premissas:
- video e gravacoes permanecem no datacenter local
- AWS nao armazena o video principal
- o backend cloud faz catalogo, autorizacao, auditoria e emissao de token efemero
- o frontend nao consome RTSP diretamente; a entrega deve ocorrer via `HLS` ou `WebRTC`

Isolamento:
- cada camera pertence a um `tenantId`
- `MORADOR` acessa apenas cameras principais
- `ADMIN` e `SINDICO_PROFISSIONAL` acessam o conjunto administrativo do condominio ativo

## Ambientes

- Dev local: `docker-compose.dev.yml`
- Prod EC2: `docker-compose.yml` com dominio unico
- Prod ECS: ALB + ECS + RDS + subdominio `api` (referencia em `docs/aws-deploy.md`)

## Diagramas

- Arquivo visual principal: `docs/diagrams.html`
- Para abrir via servidor local:
  - `make docs-serve`
  - acessar `http://localhost:8090/diagrams.html`

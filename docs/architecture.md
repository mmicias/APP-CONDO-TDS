# Arquitetura da Solução

Este documento consolida a arquitetura funcional e técnica do `app-condo-darly` no estado atual do projeto.

## Status do produto

O produto deixou de ser um MVP simples. Hoje ele já se comporta como uma plataforma condominial modular com:

- múltiplos perfis de acesso
- multi-condomínio com isolamento por `tenantId`
- operações web e mobile
- deploy separado de API e frontend
- deploy congelado em ECS/ALB para a demo
- trilha de QA pré-deploy
- base preparada para evolução em módulos

## Stack principal

- Frontend web: React + Vite + TypeScript
- Shell mobile: Capacitor
- Backend: NestJS + TypeScript
- ORM: Prisma
- Banco: PostgreSQL
- Realtime: SSE
- Infra principal:
  - API: ECS/Fargate
  - Frontend web: ECS/Fargate
  - materiais estáticos: S3 + CloudFront

Observação de freeze:

- a trilha do Amplify permanece fora do caminho crítico até investigação dedicada

## Perfis de acesso

- `MORADOR`
- `ZELADOR`
- `ADMIN` (síndico local)
- `SINDICO_PROFISSIONAL` (módulo administrador)
- `SUPER_ADMIN` (plataforma)

## Login e separação de entradas

O sistema agora opera com quatro entradas distintas:

- `Tela 1`
  - `/`
  - `/morador/login`
  - login exclusivo do morador
- `Tela 2`
  - `/operacional/login`
  - login operacional para `ADMIN` e `ZELADOR`
- `Tela 3`
  - `/administrativo/login`
  - login administrativo para `SINDICO_PROFISSIONAL`
- `Tela 4`
  - `/plataforma/login`
  - login exclusivo para `SUPER_ADMIN`

Essa separação reduz confusão operacional e melhora a segurança por contexto.

## Multi-condomínio

O isolamento de dados é baseado em `tenantId`.

Hoje a solução já possui:

- catálogo de condomínios
- resolução preferencial de condomínio no onboarding/login
- condomínio ativo por sessão
- vínculo de administrador profissional com múltiplos condomínios
- troca de condomínio sem logout para `SINDICO_PROFISSIONAL`

## Módulos backend

Módulos ativos no backend:

- `auth`
- `users`
- `condominios`
- `comunicados`
- `ocorrencias`
- `ouvidoria`
- `anuncios`
- `zeladoria`
- `morador`
- `lazer`
- `cameras`
- `estoque`
- `servicos-agendados`
- `whatsapp-grupo`
- `areas`
- `tranparencia`
- `telefones-uteis`

## Módulos funcionais da solução

### 1. Morador

- login dedicado
- ocorrências
- ouvidoria e sugestões
- avisos do morador
- anúncios/publicidade
- mural de comunicados
- telefones úteis e informações da cidade
- status da piscina
- reservas de churrasqueira e salão
- câmeras principais do condomínio

### 2. Zelador

- dashboard operacional
- tarefas administrativas
- rotinas zeladoria
- conclusão de rotina com evidência por câmera
- solicitações da administração
- acompanhamento de agendamentos
- estoque

### 3. Síndico local

- dashboard administrativo
- gestão de usuários do condomínio
- comunicados
- anúncios
- central de solicitações
- criação de rotinas
- acompanhamento da zeladoria
- gestão do condomínio atual
- status da piscina e reservas

### 4. Módulo Administrador

- carteira de condomínios
- troca de condomínio ativo
- dashboard consolidado
- métricas de zeladoria
- visão administrativa com escopo por condomínio ativo

### 5. Plataforma

- gestão central de condomínios
- gestão de administradores profissionais
- escopo global da plataforma

## Realtime e notificações

A solução usa SSE e notificações persistidas para fluxos operacionais.

Cobertura atual:

- ocorrências
- zeladoria
- ouvidoria
- avisos do morador
- lembretes do módulo de lazer

Os eventos respeitam `tenantId` e perfil de destinatário.

## Módulo de câmeras

O módulo já está modelado e implementado em primeira fase, mas ainda deve ser considerado em ativação controlada.

Escopo já pronto:

- catálogo de câmeras por condomínio
- RBAC por perfil
- auditoria de acesso
- emissão de token temporário de stream
- UI de listagem e abertura de transmissão
- integração planejada com gateway local

Diretriz arquitetural:

- DVR/NVR e vídeo principal ficam no ambiente local
- AWS fica com catálogo, autorização, auditoria e emissão de acesso
- o frontend não consome RTSP diretamente
- o stream deve passar por gateway local com HLS ou WebRTC

## Módulo de lazer

Escopo já ativo:

- status de piscina
- agenda de churrasqueira e salão
- bloqueio de conflito de reserva
- lembretes em 72h e 24h
- visibilidade operacional para o zelador

## Segurança

Pontos atuais:

- JWT com guardas por perfil
- segregação por `tenantId`
- validação e sanitização em backend e frontend
- separação de workflows por ambiente
- OIDC para deploy AWS
- basic auth em subdomínio de apresentações

## Estratégia arquitetural recomendada

A recomendação atual é manter o sistema como **monólito modular**.

Razão:

- a fronteira dos domínios já está bem definida
- o custo operacional permanece controlado
- a velocidade de evolução ainda é maior que em microserviços
- a equipe e o contexto atual se beneficiam mais de coesão do que de fragmentação

O desenho atual já está preparado para futura extração de serviços, se necessário.

## Ambientes

- `dev`
  - Docker Compose local
- `staging`
  - ECS API + ECS frontend via ALB
- `prod`
  - previsto em conta AWS separada

## Referências complementares

- estado atual: `docs/current-status.md`
- evolução para microserviços: `docs/microservices-evolution.md`
- deploy AWS: `docs/aws-deploy.md`
- mobile: `docs/mobile.md`
- QA local: `docs/qa-local.md`
- módulo de câmeras: `docs/camera-module-spec.md`

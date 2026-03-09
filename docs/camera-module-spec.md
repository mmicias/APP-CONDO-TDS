# Modulo de Cameras - Especificacao Tecnica

## Objetivo

Adicionar um modulo novo no `app-condo-darly` para gerenciamento e visualizacao de cameras por condominio, com isolamento por `tenantId`, reproduzindo video em tempo real e respeitando regras de acesso por perfil.

O armazenamento principal das imagens nao sera feito na AWS. O desenho alvo considera:
- cameras cabeadas
- conexao a DVR/NVR local
- datacenter local ou ambiente on-premise do parceiro
- integracao segura entre cloud e gateway local

## Escopo Funcional

### 1. Visualizacao ao vivo

- reproduzir stream em tempo real por camera
- mostrar `data/hora` na interface
- identificar camera por:
  - `id`
  - `nome`
- exibir status da camera:
  - `online`
  - `offline`
  - `manutencao`

### 2. Grupos de acesso

- `MORADOR`
  - acesso apenas a cameras `principais`
  - exemplos:
    - portaria de pedestre
    - portao de veiculos
    - frente dos blocos
- `ADMIN`
  - acesso full ao conjunto do condominio
- `SINDICO_PROFISSIONAL`
  - acesso full ao conjunto do condominio ativo
- `SUPER_ADMIN`
  - acesso operacional e diagnostico, sujeito a politica

### 3. Cadastro e organizacao

Cada camera precisa ter, no minimo:
- `id`
- `tenantId`
- `nome`
- `codigo_externo`
- `grupo_acesso` (`PRINCIPAL`, `SECUNDARIA`)
- `origem` (`INTELBRAS`, `RTSP_GENERIC`)
- `rtsp_url`
- `porta`
- `canal`
- `ativo`
- `infrared_enabled`
- `timezone`

### 4. Busca e selecao

- filtro por nome
- filtro por ID
- filtro por grupo
- filtro por status

## Arquitetura Recomendada

### Desenho alvo

`Camera -> DVR/NVR -> Gateway local de video -> Integracao segura com API cloud -> Frontend web/app`

### Por que nao consumir RTSP direto no frontend

RTSP nao e adequado para browser/mobile de forma direta. O caminho correto e:
- gateway local converte/expõe em formato consumivel
- preferencia:
  - `HLS` para compatibilidade web
  - `WebRTC` para baixa latencia
- RTSP permanece entre DVR/gateway, nao entre browser e camera

### Integracao local recomendada

No datacenter local/on-premise:
- `Video Gateway`
  - leitura dos canais do DVR/NVR
  - autenticacao com o DVR
  - adaptacao RTSP -> HLS/WebRTC
  - exposicao de metadados e thumbnails
- conectividade segura com a nuvem:
  - VPN site-to-site ou tunnel outbound
  - nunca expor RTSP publicamente

## Integracao com Intelbras

### Caminhos suportados pelo desenho

1. `RTSP generic`
- camera/DVR configurado com:
  - host
  - porta
  - usuario
  - senha
  - path do canal

2. `Perfil Intelbras`
- preset de integracao com parametros conhecidos do fabricante
- futura evolucao:
  - suporte a ONVIF quando aplicavel
  - descoberta assistida

## Seguranca

### Requisitos minimos

- autenticacao obrigatoria
- RBAC por perfil
- isolamento por `tenantId`
- stream token efemero
- auditoria de acesso por camera
- sem credenciais RTSP no frontend
- segredo da camera apenas no gateway local ou SSM/Secrets Manager

### Requisitos adicionais

- whitelist de origem do gateway local
- expiracao curta para URLs assinadas
- bloqueio de enumeracao de cameras de outro condominio
- logs de acesso por:
  - usuario
  - camera
  - horario
  - IP

## Modelo de Dados Proposto

### Entidades novas

- `CameraCondominio`
- `CameraCredencial`
- `CameraGrupoAcesso`
- `CameraEventoAcesso`
- `CameraPerfilPermissao`

### Relacoes principais

- `CameraCondominio.tenantId -> Condominio.id/tenantId logico`
- `CameraPerfilPermissao.cameraId -> CameraCondominio.id`
- `CameraEventoAcesso.userId -> User.id`

## Contratos de API Implementados na Fase 1

### Catalogo

- `GET /cameras`
- `GET /cameras/:id`
- `POST /cameras`
- `PATCH /cameras/:id`
- `PATCH /cameras/:id/status`

### Acesso e stream

- `POST /cameras/:id/stream-access`

Observacao:
- o endpoint `GET /cameras` ja aplica RBAC e retorna apenas as cameras acessiveis ao perfil autenticado
- a entrega real de manifesto/stream fica a cargo do `gateway local`, usando a URL temporaria devolvida em `stream-access`

### Observabilidade prevista para fases seguintes

- `GET /cameras/health`
- `GET /cameras/metrics`

## UX do Modulo

### Morador

- grid simples de cameras principais
- nome amigavel
- indicador de online/offline
- player com data/hora

### Administracao

- grade completa
- filtro por grupo, nome e ID
- informacoes tecnicas
- visualizacao expandida

## Infraestrutura e Terraform

### AWS

O modulo deve prever:
- feature flag de ativacao
- endpoint do gateway local
- timeout e politicas de stream
- segredos de integracao

### Variaveis previstas

Backend:
- `ENABLE_CAMERA_MODULE`
- `CAMERA_GATEWAY_BASE_URL`
- `CAMERA_STREAM_MODE`
- `CAMERA_STREAM_TOKEN_TTL`
- `CAMERA_CONNECT_TIMEOUT_MS`
- `CAMERA_VENDOR_DEFAULT`

Frontend:
- `VITE_ENABLE_CAMERA_MODULE`

## Riscos e Decisoes

### Riscos principais

- tentar reproduzir RTSP direto no navegador
- depender de conectividade publica insegura do DVR
- misturar visao administrativa entre condominios
- custo operacional alto se video for para AWS

### Decisao recomendada

- video armazenado localmente
- cloud apenas para controle, autorizacao, catalogo e auditoria
- gateway local como camada obrigatoria de integracao

## Roadmap sugerido

### Fase 1

- catalogo de cameras
- RBAC por grupo
- stream token efemero
- player HLS
- dashboard administrativo

### Fase 2

- preset Intelbras
- auditoria detalhada
- monitoramento de disponibilidade
- thumbnails e snapshots

### Fase 3

- WebRTC para baixa latencia
- mapa por condominio
- alertas e eventos inteligentes

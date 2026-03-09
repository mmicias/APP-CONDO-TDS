# Modulo de Cameras - Plano de QA e Teste de Carga

## Objetivo

Definir o plano de QA para o futuro modulo de cameras com foco em:
- isolamento por condominio
- seguranca
- capacidade de acesso simultaneo
- integracao com gateway local e DVR/NVR

## Premissas

- video armazenado no datacenter local
- o frontend nao consome RTSP direto
- a API cloud emite stream token e autoriza acesso
- o gateway local faz a entrega do manifesto/stream

## Matriz funcional

### Morador

- lista apenas cameras principais
- nao acessa cameras secundarias
- pesquisa por nome/ID somente entre cameras permitidas

### Admin / Sindico Profissional

- lista cameras principais e secundarias do condominio ativo
- acessa stream completo
- filtra por grupo, status, nome e ID

### Super Admin

- visao operacional e diagnostica
- sem acesso cruzado fora de politica

## Casos de teste funcionais

1. `GET /cameras` como morador
2. `GET /cameras` como admin
3. `POST /cameras/:id/stream-access` para camera principal por morador
4. bloqueio de camera secundaria para morador (`403`)
5. bloqueio de camera de outro `tenantId` (`404` ou `403`)
6. busca por nome
7. busca por ID
8. camera offline retorna estado coerente

## Casos de seguranca

1. sem token -> `401`
2. token expirado -> `401`
3. stream token reutilizado fora da janela -> bloqueio
4. tentativa de enumeracao de IDs de cameras de outro condominio
5. tentativa de acesso por URL direta sem autorizacao
6. logs de auditoria por usuario e camera

## Casos de resiliencia

1. gateway local indisponivel
2. DVR responde lento
3. stream desconectado no meio da reproducao
4. retorno parcial de cameras com status degradado

## Teste de carga

### Base de dimensionamento

- `10 condominios`
- `300 unidades` por condominio
- pico de referencia:
  - `300 moradores simultaneos` no mesmo condominio
  - cada morador acessando uma camera principal

### Objetivos de carga

- manter `p95` de emissao do stream token abaixo de `500 ms`
- manter listagem de cameras abaixo de `300 ms`
- sem vazamento de acesso entre `tenantId`
- sem exaustao do gateway local em cenario padrao

## Estrategia de execucao

### Camada cloud

Ferramenta recomendada:
- `k6`

Alvos:
- `GET /cameras`
- `POST /cameras/:id/stream-access`

### Camada local/gateway

Ferramenta recomendada:
- `k6` para autorizacao
- `ffmpeg` ou `gstreamer` para validar entrega HLS/WebRTC

## Cenarios de carga

### Cenario A - morador massivo

- `300 VUs`
- ramp-up de `2 min`
- sustentacao de `10 min`
- todas as requests restritas a cameras principais

### Cenario B - administracao concorrente

- `20 VUs`
- acesso a cameras secundarias e filtros

### Cenario C - multi-condominio

- mistura de usuarios de multiplos tenants
- validacao de segregacao forte

## Scripts previstos

Scripts base ja preparados:
- `scripts/load/k6-camera-access.js`
- `scripts/load/k6-camera-stream-token.js`

Script funcional ainda pendente de implementacao:
- `scripts/qa-camera-module.sh`

## Integracao com CI

### Antes da ativacao do modulo

- manter apenas documentacao e planejamento

### Depois da implementacao

- smoke de seguranca no `CI QA`
- carga controlada fora do `CI QA`, via `workflow_dispatch`

## Criterios de aceite

- morador nao acessa cameras secundarias
- nenhum usuario acessa camera de outro condominio
- player exibe data/hora no stream ou overlay
- login e navegacao por camera funcionam em web e mobile
- gateway local atende carga de referencia definida

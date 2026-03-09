# Modulo de Cameras - Contrato do Gateway Local

## Objetivo

Definir o contrato minimo entre a aplicacao cloud e o gateway local responsavel por integrar DVR/NVR Intelbras ou fontes `RTSP` customizadas ao frontend web/app.

## Papel do gateway

O gateway local:
- autentica no DVR/NVR ou camera
- resolve o canal de video solicitado
- converte a origem local para protocolo consumivel no cliente
- respeita o token temporario emitido pela API cloud
- aplica politicas de auditoria e expiracao

O gateway nao substitui a API cloud. Ele so entrega o stream autorizado.

## Fluxo alvo

1. usuario autenticado chama `POST /cameras/:id/stream-access` na API cloud
2. API cloud valida:
   - `tenantId`
   - perfil
   - grupo de acesso da camera
3. API cloud emite token temporario
4. frontend abre URL do gateway local com esse token
5. gateway valida assinatura e expiracao
6. gateway entrega:
   - `HLS` preferencialmente
   - `WebRTC` quando habilitado
   - `RTSP` apenas para diagnostico/uso tecnico

## Contrato de URL

Formato recomendado:

- `GET /stream/:cameraId?protocol=HLS&token=<jwt>`

Exemplo:

- `https://gateway-condominio.local/stream/uuid-da-camera?protocol=HLS&token=...`

## Claims minimas do token

O token emitido pela API cloud deve conter, no minimo:

- `typ = camera`
- `sub = userId`
- `role`
- `tenantId`
- `cameraId`
- `protocol`
- `exp`

## Regras de validacao do gateway

O gateway deve validar:
- assinatura JWT
- `exp`
- `tenantId`
- `cameraId`
- protocolo solicitado

O gateway nao deve aceitar:
- token expirado
- token com camera diferente
- token com `tenantId` diferente
- protocolo nao suportado pela camera/origem

## Respostas esperadas

### Sucesso HLS

- `200`
- `Content-Type: application/vnd.apple.mpegurl`

### Sucesso WebRTC

- `200`
- resposta compatível com a troca de sinalizacao definida pela integracao local

### Token invalido

- `401`
- corpo minimo:

```json
{
  "message": "Token de stream invalido ou expirado."
}
```

### Camera indisponivel

- `503`
- corpo minimo:

```json
{
  "message": "Camera indisponivel no gateway local."
}
```

## Compatibilidade Intelbras

Preset inicial recomendado:
- `integracaoTipo = INTELBRAS`
- `streamProtocolo = HLS` por padrao
- origem local RTSP parametrizada por:
  - `dvrNome`
  - `canalDvr`
  - `rtspHost`
  - `rtspPort`
  - `rtspPath`

## Observabilidade minima

O gateway deve registrar:
- `cameraId`
- `tenantId`
- `userId`
- `protocol`
- `timestamp`
- resultado (`sucesso` / `falha`)

## Seguranca minima

- sem credenciais RTSP no frontend
- sem exposicao publica direta do DVR
- preferir:
  - VPN site-to-site
  - tunnel outbound
  - allowlist do origin
- expiracao curta de token

## Evolucoes futuras

- snapshots autenticados
- thumbnails por camera
- healthcheck por canal
- fallback HLS -> WebRTC
- descoberta ONVIF quando suportado

#!/usr/bin/env bash
set -u

CAMERAS_PAGE_FILE="${CAMERAS_PAGE_FILE:-frontend/src/pages/Cameras.tsx}"
CAMERAS_SERVICE_FILE="${CAMERAS_SERVICE_FILE:-frontend/src/services/cameras.ts}"
CAMERAS_CONTROLLER_FILE="${CAMERAS_CONTROLLER_FILE:-backend/src/modules/cameras/cameras.controller.ts}"
CAMERAS_SERVICE_BACKEND_FILE="${CAMERAS_SERVICE_BACKEND_FILE:-backend/src/modules/cameras/cameras.service.ts}"
CAMERAS_MODULE_FILE="${CAMERAS_MODULE_FILE:-backend/src/modules/cameras/cameras.module.ts}"
CAMERAS_DTO_CREATE_FILE="${CAMERAS_DTO_CREATE_FILE:-backend/src/modules/cameras/dto/create-camera.dto.ts}"
CAMERAS_DTO_LIST_FILE="${CAMERAS_DTO_LIST_FILE:-backend/src/modules/cameras/dto/list-cameras.dto.ts}"
CAMERA_SPEC_FILE="${CAMERA_SPEC_FILE:-docs/camera-module-spec.md}"
CAMERA_QA_PLAN_FILE="${CAMERA_QA_PLAN_FILE:-docs/camera-module-qa-plan.md}"
CAMERA_GATEWAY_CONTRACT_FILE="${CAMERA_GATEWAY_CONTRACT_FILE:-docs/camera-gateway-contract.md}"
CAMERA_LOAD_ACCESS_FILE="${CAMERA_LOAD_ACCESS_FILE:-scripts/load/k6-camera-access.js}"
CAMERA_LOAD_STREAM_FILE="${CAMERA_LOAD_STREAM_FILE:-scripts/load/k6-camera-stream-token.js}"
APP_MODULE_FILE="${APP_MODULE_FILE:-backend/src/app.module.ts}"
DASHBOARD_FILE="${DASHBOARD_FILE:-frontend/src/pages/Dashboard.tsx}"
FEATURES_FILE="${FEATURES_FILE:-frontend/src/utils/features.ts}"

PASS=0
FAIL=0

ok() {
  echo "[PASS] $1"
  PASS=$((PASS + 1))
}

ko() {
  echo "[FAIL] $1"
  FAIL=$((FAIL + 1))
}

has_fixed_pattern() {
  local pattern="$1"
  local file="$2"

  if command -v rg >/dev/null 2>&1; then
    rg -Fq -- "$pattern" "$file"
    return $?
  fi

  grep -Fq -- "$pattern" "$file"
}

check_file() {
  local file="$1"
  local label="$2"

  if [ -f "$file" ]; then
    ok "$label"
  else
    ko "$label (arquivo nao encontrado: $file)"
  fi
}

check_contains() {
  local file="$1"
  local label="$2"
  local pattern="$3"

  if has_fixed_pattern "$pattern" "$file"; then
    ok "$label"
  else
    ko "$label (padrao nao encontrado: $pattern)"
  fi
}

echo "== QA Camera Module =="

check_file "$CAMERAS_PAGE_FILE" "Pagina do modulo de cameras presente"
check_file "$CAMERAS_SERVICE_FILE" "Servico frontend de cameras presente"
check_file "$CAMERAS_CONTROLLER_FILE" "Controller backend de cameras presente"
check_file "$CAMERAS_SERVICE_BACKEND_FILE" "Service backend de cameras presente"
check_file "$CAMERAS_MODULE_FILE" "Modulo backend de cameras presente"
check_file "$CAMERAS_DTO_CREATE_FILE" "DTO de criacao de camera presente"
check_file "$CAMERAS_DTO_LIST_FILE" "DTO de listagem de camera presente"
check_file "$CAMERA_SPEC_FILE" "Especificacao tecnica do modulo presente"
check_file "$CAMERA_QA_PLAN_FILE" "Plano de QA do modulo presente"
check_file "$CAMERA_GATEWAY_CONTRACT_FILE" "Contrato do gateway local presente"
check_file "$CAMERA_LOAD_ACCESS_FILE" "Script de carga para listagem de cameras presente"
check_file "$CAMERA_LOAD_STREAM_FILE" "Script de carga para emissao de stream token presente"

check_contains "$FEATURES_FILE" "Feature flag do modulo de cameras declarada" "FEATURE_CAMERA_MODULE"
check_contains "$APP_MODULE_FILE" "Backend registra CamerasModule na aplicacao" "CamerasModule"
check_contains "$CAMERAS_CONTROLLER_FILE" "Controller expone GET /cameras" "@Get()"
check_contains "$CAMERAS_CONTROLLER_FILE" "Controller expone POST de stream access" "@Post(':id/stream-access')"
check_contains "$CAMERAS_CONTROLLER_FILE" "Controller protege camera para roles administrativas e morador" "@Roles('ADMIN', 'MORADOR', 'SINDICO_PROFISSIONAL', 'SUPER_ADMIN')"
check_contains "$CAMERAS_SERVICE_BACKEND_FILE" "Backend usa stream token temporario" "CAMERA_STREAM_TOKEN_TTL"
check_contains "$CAMERAS_SERVICE_BACKEND_FILE" "Backend audita acesso a cameras" "cameraAcessoEvento.create"
check_contains "$CAMERAS_SERVICE_BACKEND_FILE" "Backend restringe morador a cameras principais" "where.grupoAcesso = 'PRINCIPAL';"
check_contains "$CAMERAS_SERVICE_BACKEND_FILE" "Backend restringe morador a cameras permitidas" "where.permiteMorador = true;"
check_contains "$CAMERAS_SERVICE_BACKEND_FILE" "Backend restringe morador a cameras ativas" "where.status = 'ATIVA';"
check_contains "$CAMERAS_SERVICE_FILE" "Frontend lista cameras via endpoint dedicado" "api.get<CameraRecord[]>('/cameras'"
check_contains "$CAMERAS_SERVICE_FILE" "Frontend emite acesso a stream via endpoint dedicado" 'api.post<CameraStreamAccessResponse>(`/cameras/${id}/stream-access`'
check_contains "$CAMERAS_PAGE_FILE" "Pagina de cameras exibe titulo principal" "Câmeras do Condomínio"
check_contains "$CAMERAS_PAGE_FILE" "Pagina de cameras exibe data e hora em tempo real" "Visualização em tempo real"
check_contains "$CAMERAS_PAGE_FILE" "Pagina de cameras menciona gateway local" "gateway local do condomínio"
check_contains "$CAMERAS_PAGE_FILE" "Pagina de cameras tem acao para abrir transmissao" "Abrir transmissão"
check_contains "$CAMERAS_PAGE_FILE" "Pagina de cameras permite tentativa WebRTC" "Tentar WebRTC"
check_contains "$CAMERAS_PAGE_FILE" "Pagina de cameras busca por nome, ID ou DVR" "Busque por nome, ID ou DVR"
check_contains "$CAMERAS_PAGE_FILE" "Pagina de cameras permite filtro por grupo" "Grupo de acesso"
check_contains "$CAMERAS_PAGE_FILE" "Pagina de cameras expone cadastro administrativo" "Cadastro de câmera"
check_contains "$DASHBOARD_FILE" "Dashboard admin mostra atalho para cameras" "to=\"/cameras\""
check_contains "$DASHBOARD_FILE" "Dashboard morador mostra cameras principais" "Câmeras Principais"
check_contains "$CAMERA_SPEC_FILE" "Especificacao menciona Intelbras" "Integracao com Intelbras"
check_contains "$CAMERA_SPEC_FILE" "Especificacao usa endpoint stream-access" "POST /cameras/:id/stream-access"
check_contains "$CAMERA_QA_PLAN_FILE" "Plano de QA usa endpoint GET /cameras" "GET /cameras"
check_contains "$CAMERA_QA_PLAN_FILE" "Plano de QA usa endpoint stream-access" "POST /cameras/:id/stream-access"
check_contains "$CAMERA_GATEWAY_CONTRACT_FILE" "Contrato do gateway usa stream-access" "POST /cameras/:id/stream-access"
check_contains "$CAMERA_LOAD_ACCESS_FILE" "k6 de listagem usa /cameras" "/cameras"
check_contains "$CAMERA_LOAD_STREAM_FILE" "k6 de stream usa /stream-access" "/stream-access"

echo ""
echo "Resumo QA Camera Module: PASS=$PASS FAIL=$FAIL"

if [ "$FAIL" -gt 0 ]; then
  exit 1
fi

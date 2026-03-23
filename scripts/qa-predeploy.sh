#!/usr/bin/env bash
set -u

API="${API_URL:-http://localhost:3001}"
WAIT_TIMEOUT_SEC="${WAIT_TIMEOUT_SEC:-240}"
WAIT_INTERVAL_SEC="${WAIT_INTERVAL_SEC:-2}"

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

run_step() {
  local label="$1"
  shift

  echo ""
  echo "==> $label"
  if "$@"; then
    ok "$label"
  else
    ko "$label"
  fi
}

run_frontend_build() {
  (
    cd frontend &&
    npm run build
  )
}

run_backend_typecheck() {
  (
    cd backend &&
    npx tsc -p tsconfig.json --noEmit --incremental false
  )
}

wait_for_api() {
  local elapsed=0
  while [ "$elapsed" -lt "$WAIT_TIMEOUT_SEC" ]; do
    local code
    code=$(curl -s -o /tmp/qa_predeploy_health.json -w "%{http_code}" "$API/health" || true)
    if [ "$code" = "200" ]; then
      return 0
    fi
    sleep "$WAIT_INTERVAL_SEC"
    elapsed=$((elapsed + WAIT_INTERVAL_SEC))
  done

  echo "API indisponivel em $API/health apos ${WAIT_TIMEOUT_SEC}s."
  return 1
}

echo "== QA PRE-DEPLOY =="
echo "API_URL=$API"
echo "WAIT_TIMEOUT_SEC=$WAIT_TIMEOUT_SEC"

run_step "Aguardar API /health" wait_for_api
run_step "Build frontend" run_frontend_build
run_step "Typecheck backend" run_backend_typecheck
run_step "Criar/validar usuario sistemico" ./scripts/create-system-test-user.sh
run_step "QA funcional base" ./scripts/qa-local.sh
run_step "QA CRUD expandido" ./scripts/qa-crud-expandido.sh
run_step "QA regressao" ./scripts/qa-regression.sh
run_step "QA seguranca" ./scripts/qa-security.sh
run_step "QA OTP (telefone)" env API_BASE="$API" ./scripts/qa-otp-login.sh
run_step "QA Onda1 (portais + servicos + whatsapp)" ./scripts/qa-onda1.sh
run_step "QA UI Dashboard Admin" ./scripts/qa-ui-admin-dashboard.sh
run_step "QA UI Login + Tema" ./scripts/qa-ui-login.sh
run_step "QA Lazer Module" ./scripts/qa-lazer-module.sh
run_step "QA Camera Module" ./scripts/qa-camera-module.sh

echo ""
echo "Resumo QA pre-deploy: PASS=$PASS FAIL=$FAIL"

if [ "$FAIL" -gt 0 ]; then
  exit 1
fi

#!/usr/bin/env bash
set -u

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

echo "== QA Frontend =="

run_step "Build frontend" run_frontend_build
run_step "QA UI Login + Tema" ./scripts/qa-ui-login.sh
run_step "QA UI Dashboard Admin" ./scripts/qa-ui-admin-dashboard.sh

echo ""
echo "Resumo QA frontend: PASS=$PASS FAIL=$FAIL"

if [ "$FAIL" -gt 0 ]; then
  exit 1
fi

#!/usr/bin/env bash
set -u

API="${API_URL:-http://localhost:3001}"
FRONT="${FRONT_URL:-http://localhost:5173}"
FRONT_HOST_HEADER="${FRONT_HOST_HEADER:-}"
FRONT_EXPECTED_CODES="${FRONT_EXPECTED_CODES:-200}"
ADMIN_EMAIL="${ADMIN_EMAIL:-admin@condo.com}"
ADMIN_PASSWORD="${ADMIN_PASSWORD:-admin123}"

PASS=0
FAIL=0

ok(){ echo "[PASS] $1"; PASS=$((PASS+1)); }
ko(){ echo "[FAIL] $1"; FAIL=$((FAIL+1)); }

check_code() {
  local name="$1"
  local got="$2"
  local exp="$3"
  if [ "$got" = "$exp" ]; then
    ok "$name (HTTP $got)"
  else
    ko "$name (HTTP $got, esperado $exp)"
  fi
}

check_code_in_set() {
  local name="$1"
  local got="$2"
  local allowed_csv="$3"
  if printf ',%s,' "$allowed_csv" | grep -q ",$got,"; then
    ok "$name (HTTP $got)"
  else
    ko "$name (HTTP $got, esperado um de: $allowed_csv)"
  fi
}

curl_front_code() {
  local output_file="$1"
  local url="$2"
  local -a curl_args=(-s -o "$output_file" -w "%{http_code}")
  if [ -n "$FRONT_HOST_HEADER" ]; then
    curl_args+=(-H "Host: $FRONT_HOST_HEADER")
  fi
  curl "${curl_args[@]}" "$url"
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

echo "== QA Smoke =="

code=$(curl -s -o /tmp/qa_smoke_health.json -w "%{http_code}" "$API/health")
check_code "API health" "$code" "200"

code=$(curl -s -o /tmp/qa_smoke_docs.json -w "%{http_code}" "$API/docs")
check_code "API docs" "$code" "200"

code=$(curl_front_code /tmp/qa_smoke_front_root.html "$FRONT")
check_code_in_set "Frontend root" "$code" "$FRONT_EXPECTED_CODES"

for front_path in \
  "/morador/login" \
  "/meu-condominio" \
  "/morador/minha-unidade" \
  "/morador/mural" \
  "/morador/comunidade" \
  "/morador/contatos" \
  "/regimento-interno"; do
  code=$(curl_front_code /tmp/qa_smoke_front_route.html "$FRONT$front_path")
  check_code_in_set "Frontend route $front_path" "$code" "$FRONT_EXPECTED_CODES"
done

code=$(curl -s -o /tmp/qa_smoke_admin_login.json -w "%{http_code}" -X POST "$API/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\",\"portal\":\"ADMIN\"}")
check_code "Admin login" "$code" "200"

run_frontend_build && ok "Build frontend" || ko "Build frontend"
run_backend_typecheck && ok "Typecheck backend" || ko "Typecheck backend"

echo ""
echo "Resumo QA smoke: PASS=$PASS FAIL=$FAIL"

if [ "$FAIL" -gt 0 ]; then
  exit 1
fi

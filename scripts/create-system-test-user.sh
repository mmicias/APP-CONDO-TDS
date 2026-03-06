#!/usr/bin/env bash
set -euo pipefail

API_URL="${API_URL:-http://localhost:3001}"
ADMIN_EMAIL="${ADMIN_EMAIL:-admin@condo.com}"
ADMIN_PASSWORD="${ADMIN_PASSWORD:-admin123}"

TEST_USER_EMAIL="${TEST_USER_EMAIL:-teste.sistemico@condo.com}"
TEST_USER_PASSWORD="${TEST_USER_PASSWORD:-Teste@123456}"
TEST_USER_NOME="${TEST_USER_NOME:-Usuario Sistemico de Teste}"
TEST_USER_CPF="${TEST_USER_CPF:-999.888.777-66}"
TEST_USER_APTO="${TEST_USER_APTO:-999}"
TEST_USER_BLOCO="${TEST_USER_BLOCO:-QA}"

log() { echo "[$1] $2"; }

login_admin() {
  local code
  code=$(curl -s -o /tmp/system_admin_login.json -w "%{http_code}" -X POST "${API_URL}/auth/login" \
    -H "Content-Type: application/json" \
    -d "{\"email\":\"${ADMIN_EMAIL}\",\"password\":\"${ADMIN_PASSWORD}\",\"portal\":\"ADMIN\"}")

  if [ "$code" != "200" ]; then
    log "FAIL" "Nao foi possivel autenticar admin para fallback. HTTP ${code}"
    cat /tmp/system_admin_login.json || true
    exit 1
  fi

  ADMIN_TOKEN=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/system_admin_login.json','utf8'));process.stdout.write(j.access_token||'')")
  if [ -z "${ADMIN_TOKEN}" ]; then
    log "FAIL" "Login admin sem token para fallback."
    exit 1
  fi
}

create_via_auth_register() {
  curl -s -o /tmp/system_user_register.json -w "%{http_code}" -X POST "${API_URL}/auth/register" \
    -H "Content-Type: application/json" \
    -d "{
      \"nome\":\"${TEST_USER_NOME}\",
      \"email\":\"${TEST_USER_EMAIL}\",
      \"cpf\":\"${TEST_USER_CPF}\",
      \"apto\":\"${TEST_USER_APTO}\",
      \"bloco\":\"${TEST_USER_BLOCO}\",
      \"password\":\"${TEST_USER_PASSWORD}\"
    }"
}

create_via_users_admin() {
  login_admin

  curl -s -o /tmp/system_user_create_admin.json -w "%{http_code}" -X POST "${API_URL}/users" \
    -H "Authorization: Bearer ${ADMIN_TOKEN}" \
    -H "Content-Type: application/json" \
    -d "{
      \"nome\":\"${TEST_USER_NOME}\",
      \"email\":\"${TEST_USER_EMAIL}\",
      \"cpf\":\"${TEST_USER_CPF}\",
      \"apto\":\"${TEST_USER_APTO}\",
      \"bloco\":\"${TEST_USER_BLOCO}\",
      \"password\":\"${TEST_USER_PASSWORD}\",
      \"role\":\"MORADOR\"
    }"
}

log "INFO" "Criando/validando usuario sistemico de teste em ${API_URL}"

register_code=$(create_via_auth_register)

if [ "${register_code}" = "201" ]; then
  log "PASS" "Usuario criado com sucesso via /auth/register: ${TEST_USER_EMAIL}"
elif [ "${register_code}" = "409" ]; then
  log "PASS" "Usuario ja existe e sera reutilizado: ${TEST_USER_EMAIL}"
elif [ "${register_code}" = "404" ] || [ "${register_code}" = "403" ]; then
  log "INFO" "Cadastro publico indisponivel/bloqueado; aplicando fallback via /users (admin)."

  admin_create_code=$(create_via_users_admin)

  if [ "${admin_create_code}" = "201" ]; then
    log "PASS" "Usuario criado com sucesso via /users: ${TEST_USER_EMAIL}"
  elif [ "${admin_create_code}" = "409" ]; then
    log "PASS" "Usuario ja existe e sera reutilizado: ${TEST_USER_EMAIL}"
  else
    log "FAIL" "Erro ao criar usuario via /users. HTTP ${admin_create_code}"
    cat /tmp/system_user_create_admin.json || true
    exit 1
  fi
else
  log "FAIL" "Erro ao criar usuario via /auth/register. HTTP ${register_code}"
  cat /tmp/system_user_register.json || true
  exit 1
fi

login_code=$(curl -s -o /tmp/system_user_login.json -w "%{http_code}" -X POST "${API_URL}/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"${TEST_USER_EMAIL}\",\"password\":\"${TEST_USER_PASSWORD}\",\"portal\":\"MORADOR\"}")

if [ "${login_code}" != "200" ]; then
  log "FAIL" "Nao foi possivel autenticar o usuario sistemico. HTTP ${login_code}"
  cat /tmp/system_user_login.json || true
  exit 1
fi

token=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/system_user_login.json','utf8'));process.stdout.write(j.access_token||'')")
if [ -z "${token}" ]; then
  log "FAIL" "Login sem token para usuario sistemico."
  exit 1
fi

log "PASS" "Usuario sistemico validado com login: ${TEST_USER_EMAIL}"
log "INFO" "Credenciais padrao:"
echo "       email: ${TEST_USER_EMAIL}"
echo "       senha: ${TEST_USER_PASSWORD}"

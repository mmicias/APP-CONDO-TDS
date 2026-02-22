#!/usr/bin/env bash
set -euo pipefail

API_URL="${API_URL:-http://localhost:3001}"
TEST_USER_EMAIL="${TEST_USER_EMAIL:-teste.sistemico@condo.com}"
TEST_USER_PASSWORD="${TEST_USER_PASSWORD:-Teste@123456}"
TEST_USER_NOME="${TEST_USER_NOME:-Usuario Sistemico de Teste}"
TEST_USER_CPF="${TEST_USER_CPF:-999.888.777-66}"
TEST_USER_APTO="${TEST_USER_APTO:-999}"
TEST_USER_BLOCO="${TEST_USER_BLOCO:-QA}"

echo "[INFO] Criando/validando usuario sistemico de teste em ${API_URL}"

register_code=$(curl -s -o /tmp/system_user_register.json -w "%{http_code}" -X POST "${API_URL}/auth/register" \
  -H "Content-Type: application/json" \
  -d "{
    \"nome\":\"${TEST_USER_NOME}\",
    \"email\":\"${TEST_USER_EMAIL}\",
    \"cpf\":\"${TEST_USER_CPF}\",
    \"apto\":\"${TEST_USER_APTO}\",
    \"bloco\":\"${TEST_USER_BLOCO}\",
    \"password\":\"${TEST_USER_PASSWORD}\"
  }")

if [ "${register_code}" = "201" ]; then
  echo "[PASS] Usuario criado com sucesso: ${TEST_USER_EMAIL}"
elif [ "${register_code}" = "409" ]; then
  echo "[PASS] Usuario ja existe e sera reutilizado: ${TEST_USER_EMAIL}"
else
  echo "[FAIL] Erro ao criar usuario. HTTP ${register_code}"
  cat /tmp/system_user_register.json || true
  exit 1
fi

login_code=$(curl -s -o /tmp/system_user_login.json -w "%{http_code}" -X POST "${API_URL}/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"${TEST_USER_EMAIL}\",\"password\":\"${TEST_USER_PASSWORD}\"}")

if [ "${login_code}" != "200" ]; then
  echo "[FAIL] Nao foi possivel autenticar o usuario sistemico. HTTP ${login_code}"
  cat /tmp/system_user_login.json || true
  exit 1
fi

token=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/system_user_login.json','utf8'));process.stdout.write(j.access_token||'')")
if [ -z "${token}" ]; then
  echo "[FAIL] Login sem token para usuario sistemico."
  exit 1
fi

echo "[PASS] Usuario sistemico validado com login: ${TEST_USER_EMAIL}"
echo "[INFO] Credenciais padrao:"
echo "       email: ${TEST_USER_EMAIL}"
echo "       senha: ${TEST_USER_PASSWORD}"

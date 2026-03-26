#!/usr/bin/env bash
set -euo pipefail

API_BASE="${API_BASE:-${API_URL:-http://localhost:3001}}"
CHECK_COOLDOWN="${CHECK_COOLDOWN:-true}"
SUFFIX="$(date +%s)"
PHONE="+55119${SUFFIX: -8}"
EMAIL="otp.${SUFFIX}@mailinator.com"
CPF="${SUFFIX:0:3}${SUFFIX:3:3}${SUFFIX:6:3}00"
OTP_TEST_PASSWORD="${OTP_TEST_PASSWORD:-SenhaForte123}"

echo "[OTP-QA] API_BASE=${API_BASE}"
echo "[OTP-QA] Registrando morador de teste: ${EMAIL} / ${PHONE}"

register_payload=$(cat <<JSON
{
  "nome": "Morador OTP QA ${SUFFIX}",
  "email": "${EMAIL}",
  "phone": "${PHONE}",
  "cpf": "${CPF}",
  "apto": "${SUFFIX: -3}",
  "bloco": "A",
  "password": "${OTP_TEST_PASSWORD}"
}
JSON
)

register_resp=$(curl -sS -X POST "${API_BASE}/auth/register" -H "Content-Type: application/json" -d "${register_payload}") || {
  echo "[OTP-QA] Falha no cadastro"
  exit 1
}

if ! echo "${register_resp}" | grep -q '"id"'; then
  echo "[OTP-QA] Cadastro não retornou id"
  echo "${register_resp}"
  exit 1
fi

echo "[OTP-QA] Solicitando OTP"
otp_request_payload=$(cat <<JSON
{
  "phone": "${PHONE}",
  "channel": "WHATSAPP",
  "portal": "MORADOR"
}
JSON
)

otp_request_resp=$(curl -sS -X POST "${API_BASE}/auth/login/otp/request" -H "Content-Type: application/json" -d "${otp_request_payload}") || {
  echo "[OTP-QA] Falha ao solicitar OTP"
  exit 1
}

challenge_id=$(echo "${otp_request_resp}" | sed -n 's/.*"challengeId":"\([^"]*\)".*/\1/p')
dev_code=$(echo "${otp_request_resp}" | sed -n 's/.*"devCode":"\([^"]*\)".*/\1/p')

if [[ -z "${challenge_id}" ]]; then
  echo "[OTP-QA] challengeId ausente"
  echo "${otp_request_resp}"
  exit 1
fi

if [[ -z "${dev_code}" ]]; then
  echo "[OTP-QA] devCode ausente. Habilite: OTP_PROVIDER=mock e OTP_DEV_EXPOSE_CODE=true"
  echo "Resposta: ${otp_request_resp}"
  exit 1
fi

if [[ "${CHECK_COOLDOWN}" == "true" ]]; then
  echo "[OTP-QA] Validando cooldown de reenvio (espera HTTP 429)"

  cooldown_resp_file="$(mktemp)"
  cooldown_status=$(curl -sS -o "${cooldown_resp_file}" -w "%{http_code}" -X POST "${API_BASE}/auth/login/otp/request" -H "Content-Type: application/json" -d "${otp_request_payload}") || {
    echo "[OTP-QA] Falha ao validar cooldown OTP"
    rm -f "${cooldown_resp_file}"
    exit 1
  }

  if [[ "${cooldown_status}" != "429" ]]; then
    echo "[OTP-QA] Cooldown não aplicado. Status esperado 429 e recebido ${cooldown_status}"
    cat "${cooldown_resp_file}"
    rm -f "${cooldown_resp_file}"
    exit 1
  fi

  cooldown_retry_after=$(sed -n 's/.*"retryAfterSec":\([0-9][0-9]*\).*/\1/p' "${cooldown_resp_file}")
  if [[ -z "${cooldown_retry_after}" ]]; then
    echo "[OTP-QA] Resposta de cooldown sem retryAfterSec"
    cat "${cooldown_resp_file}"
    rm -f "${cooldown_resp_file}"
    exit 1
  fi

  echo "[OTP-QA] Cooldown validado (retryAfterSec=${cooldown_retry_after})"
  rm -f "${cooldown_resp_file}"
fi

echo "[OTP-QA] Verificando OTP"
otp_verify_payload=$(cat <<JSON
{
  "challengeId": "${challenge_id}",
  "code": "${dev_code}",
  "portal": "MORADOR"
}
JSON
)

otp_verify_resp=$(curl -sS -X POST "${API_BASE}/auth/login/otp/verify" -H "Content-Type: application/json" -d "${otp_verify_payload}") || {
  echo "[OTP-QA] Falha ao verificar OTP"
  exit 1
}

if ! echo "${otp_verify_resp}" | grep -q '"access_token"'; then
  echo "[OTP-QA] verify OTP não retornou token"
  echo "${otp_verify_resp}"
  exit 1
fi

if ! echo "${otp_verify_resp}" | grep -q '"role":"MORADOR"'; then
  echo "[OTP-QA] verify OTP retornou role inesperada"
  echo "${otp_verify_resp}"
  exit 1
fi

echo "[OTP-QA] SUCESSO: fluxo OTP validado"

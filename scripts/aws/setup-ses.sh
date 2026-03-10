#!/usr/bin/env bash
set -euo pipefail

AWS_PROFILE="${AWS_PROFILE:-}"
AWS_REGION="${AWS_REGION:-}"
SES_IDENTITY="${SES_IDENTITY:-}"
ROUTE53_ZONE_ID="${ROUTE53_ZONE_ID:-}"
UPSERT_DNS="${UPSERT_DNS:-true}"
CONFIGURE_MAIL_FROM="${CONFIGURE_MAIL_FROM:-true}"
MAIL_FROM_DOMAIN="${MAIL_FROM_DOMAIN:-}"
MAIL_FROM_EMAIL="${MAIL_FROM_EMAIL:-}"

CREATE_SMTP_USER="${CREATE_SMTP_USER:-true}"
SMTP_IAM_USER_NAME="${SMTP_IAM_USER_NAME:-app-condo-darly-ses-smtp}"
ROTATE_SMTP_KEY="${ROTATE_SMTP_KEY:-false}"

SAVE_TO_SSM="${SAVE_TO_SSM:-false}"
SSM_PREFIX="${SSM_PREFIX:-/app-condo-darly/staging/backend}"
MAIL_PORT="${MAIL_PORT:-587}"
MAIL_SECURE="${MAIL_SECURE:-false}"

require_cmd() {
  command -v "$1" >/dev/null 2>&1 || {
    echo "Erro: comando obrigatório não encontrado: $1" >&2
    exit 1
  }
}

for cmd in aws jq openssl xxd base64 date mktemp; do
  require_cmd "$cmd"
done

AWS_OPTS=()
if [ -n "$AWS_PROFILE" ]; then
  AWS_OPTS+=(--profile "$AWS_PROFILE")
fi

aws_cmd() {
  aws "${AWS_OPTS[@]}" "$@"
}

if [ -z "$AWS_REGION" ]; then
  if [ -n "$AWS_PROFILE" ]; then
    AWS_REGION="$(aws configure get region --profile "$AWS_PROFILE" || true)"
  else
    AWS_REGION="$(aws configure get region || true)"
  fi
fi
AWS_REGION="${AWS_REGION:-us-east-1}"

if [ -z "$SES_IDENTITY" ]; then
  echo "Erro: defina SES_IDENTITY (domínio ou e-mail)." >&2
  exit 1
fi

if [[ "$SES_IDENTITY" == *"@"* ]]; then
  IDENTITY_TYPE="email"
  IDENTITY_DOMAIN="${SES_IDENTITY#*@}"
else
  IDENTITY_TYPE="domain"
  IDENTITY_DOMAIN="$SES_IDENTITY"
fi

if [ -z "$MAIL_FROM_EMAIL" ]; then
  if [ "$IDENTITY_TYPE" = "domain" ]; then
    MAIL_FROM_EMAIL="no-reply@${IDENTITY_DOMAIN}"
  else
    MAIL_FROM_EMAIL="$SES_IDENTITY"
  fi
fi

if [ -z "$MAIL_FROM_DOMAIN" ] && [ "$IDENTITY_TYPE" = "domain" ]; then
  MAIL_FROM_DOMAIN="mail.${IDENTITY_DOMAIN}"
fi

SMTP_HOST="email-smtp.${AWS_REGION}.amazonaws.com"
SES_SMTP_SECURE="$MAIL_SECURE"

to_ses_smtp_password() {
  local secret_access_key="$1"
  local ksecret_hex
  local kdate_hex
  local kregion_hex
  local kservice_hex
  local kterminal_hex
  local kmessage_hex

  ksecret_hex="$(printf 'AWS4%s' "$secret_access_key" | xxd -p -c 256)"
  kdate_hex="$(printf '11111111' | openssl dgst -sha256 -mac HMAC -macopt "hexkey:${ksecret_hex}" -binary | xxd -p -c 256)"
  kregion_hex="$(printf '%s' "$AWS_REGION" | openssl dgst -sha256 -mac HMAC -macopt "hexkey:${kdate_hex}" -binary | xxd -p -c 256)"
  kservice_hex="$(printf 'ses' | openssl dgst -sha256 -mac HMAC -macopt "hexkey:${kregion_hex}" -binary | xxd -p -c 256)"
  kterminal_hex="$(printf 'aws4_request' | openssl dgst -sha256 -mac HMAC -macopt "hexkey:${kservice_hex}" -binary | xxd -p -c 256)"
  kmessage_hex="$(printf 'SendRawEmail' | openssl dgst -sha256 -mac HMAC -macopt "hexkey:${kterminal_hex}" -binary | xxd -p -c 256)"
  printf '04%s' "$kmessage_hex" | xxd -r -p | base64 | tr -d '\n'
}

upsert_route53_record() {
  local zone_id="$1"
  local name="$2"
  local type="$3"
  local value="$4"
  local ttl="${5:-300}"
  local record_value="$value"
  local change_batch_file

  if [ "$type" = "TXT" ]; then
    record_value="\"${value}\""
  fi

  change_batch_file="$(mktemp)"
  jq -n \
    --arg name "$name" \
    --arg type "$type" \
    --arg value "$record_value" \
    --argjson ttl "$ttl" \
    '{
      Comment: "SES setup",
      Changes: [
        {
          Action: "UPSERT",
          ResourceRecordSet: {
            Name: $name,
            Type: $type,
            TTL: $ttl,
            ResourceRecords: [
              {
                Value: $value
              }
            ]
          }
        }
      ]
    }' >"$change_batch_file"

  aws_cmd route53 change-resource-record-sets \
    --hosted-zone-id "$zone_id" \
    --change-batch "file://${change_batch_file}" >/dev/null

  rm -f "$change_batch_file"
}

put_ssm_secure() {
  local name="$1"
  local value="$2"
  aws_cmd ssm put-parameter \
    --region "$AWS_REGION" \
    --name "${SSM_PREFIX}/${name}" \
    --type SecureString \
    --value "$value" \
    --overwrite >/dev/null
}

echo "== Setup SES =="
echo "AWS_PROFILE: ${AWS_PROFILE:-<default>}"
echo "AWS_REGION: ${AWS_REGION}"
echo "SES_IDENTITY: ${SES_IDENTITY} (${IDENTITY_TYPE})"
echo "ROUTE53_ZONE_ID: ${ROUTE53_ZONE_ID:-<não informado>}"
echo "CREATE_SMTP_USER: ${CREATE_SMTP_USER}"
echo "SAVE_TO_SSM: ${SAVE_TO_SSM} (${SSM_PREFIX})"
echo

account_json="$(aws_cmd sts get-caller-identity --output json)"
account_id="$(jq -r '.Account' <<<"$account_json")"
caller_arn="$(jq -r '.Arn' <<<"$account_json")"
echo "[OK] Account ID: ${account_id}"
echo "[OK] Caller ARN: ${caller_arn}"

if ! identity_json="$(aws_cmd sesv2 get-email-identity --region "$AWS_REGION" --email-identity "$SES_IDENTITY" --output json 2>/dev/null)"; then
  echo "[INFO] Criando identidade SES: ${SES_IDENTITY}"
  aws_cmd sesv2 create-email-identity --region "$AWS_REGION" --email-identity "$SES_IDENTITY" >/dev/null
  identity_json="$(aws_cmd sesv2 get-email-identity --region "$AWS_REGION" --email-identity "$SES_IDENTITY" --output json)"
else
  echo "[OK] Identidade SES já existe: ${SES_IDENTITY}"
fi

verification_status="$(jq -r '.VerificationStatus // "UNKNOWN"' <<<"$identity_json")"
dkim_status="$(jq -r '.DkimAttributes.Status // "N/A"' <<<"$identity_json")"
echo "[INFO] VerificationStatus: ${verification_status}"
echo "[INFO] DKIM Status: ${dkim_status}"

if [ "$IDENTITY_TYPE" = "domain" ]; then
  mapfile -t dkim_tokens < <(jq -r '.DkimAttributes.Tokens[]? // empty' <<<"$identity_json")
  if [ "${#dkim_tokens[@]}" -gt 0 ]; then
    echo "[INFO] DKIM tokens encontrados: ${#dkim_tokens[@]}"
  fi

  if [ "$UPSERT_DNS" = "true" ] && [ -n "$ROUTE53_ZONE_ID" ] && [ "${#dkim_tokens[@]}" -gt 0 ]; then
    echo "[INFO] Aplicando registros DKIM no Route53..."
    for token in "${dkim_tokens[@]}"; do
      upsert_route53_record \
        "$ROUTE53_ZONE_ID" \
        "${token}._domainkey.${IDENTITY_DOMAIN}" \
        "CNAME" \
        "${token}.dkim.amazonses.com"
    done
    echo "[OK] Registros DKIM aplicados."
  fi

  if [ "$CONFIGURE_MAIL_FROM" = "true" ] && [ -n "$MAIL_FROM_DOMAIN" ]; then
    echo "[INFO] Configurando MAIL FROM domain: ${MAIL_FROM_DOMAIN}"
    aws_cmd sesv2 put-email-identity-mail-from-attributes \
      --region "$AWS_REGION" \
      --email-identity "$SES_IDENTITY" \
      --mail-from-domain "$MAIL_FROM_DOMAIN" \
      --behavior-on-mx-failure USE_DEFAULT_VALUE >/dev/null

    if [ "$UPSERT_DNS" = "true" ] && [ -n "$ROUTE53_ZONE_ID" ]; then
      echo "[INFO] Aplicando registros MAIL FROM no Route53..."
      upsert_route53_record \
        "$ROUTE53_ZONE_ID" \
        "${MAIL_FROM_DOMAIN}" \
        "MX" \
        "10 feedback-smtp.${AWS_REGION}.amazonses.com"
      upsert_route53_record \
        "$ROUTE53_ZONE_ID" \
        "${MAIL_FROM_DOMAIN}" \
        "TXT" \
        "v=spf1 include:amazonses.com -all"
      echo "[OK] Registros MAIL FROM aplicados."
    fi
  fi
fi

SMTP_USERNAME=""
SMTP_PASSWORD=""
if [ "$CREATE_SMTP_USER" = "true" ]; then
  echo "[INFO] Preparando usuário IAM SMTP: ${SMTP_IAM_USER_NAME}"

  if ! aws_cmd iam get-user --user-name "$SMTP_IAM_USER_NAME" >/dev/null 2>&1; then
    aws_cmd iam create-user --user-name "$SMTP_IAM_USER_NAME" >/dev/null
    echo "[OK] Usuário IAM criado."
  else
    echo "[OK] Usuário IAM já existe."
  fi

  smtp_policy_file="$(mktemp)"
  cat >"$smtp_policy_file" <<'JSON'
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "AllowSesSendRawEmail",
      "Effect": "Allow",
      "Action": [
        "ses:SendRawEmail",
        "ses:SendEmail"
      ],
      "Resource": "*"
    }
  ]
}
JSON

  aws_cmd iam put-user-policy \
    --user-name "$SMTP_IAM_USER_NAME" \
    --policy-name "AllowSesSendRawEmail" \
    --policy-document "file://${smtp_policy_file}" >/dev/null
  rm -f "$smtp_policy_file"

  access_keys_json="$(aws_cmd iam list-access-keys --user-name "$SMTP_IAM_USER_NAME" --output json)"
  access_key_count="$(jq -r '.AccessKeyMetadata | length' <<<"$access_keys_json")"

  if [ "$access_key_count" -ge 2 ]; then
    if [ "$ROTATE_SMTP_KEY" = "true" ]; then
      oldest_key_id="$(jq -r '.AccessKeyMetadata | sort_by(.CreateDate) | .[0].AccessKeyId' <<<"$access_keys_json")"
      aws_cmd iam delete-access-key --user-name "$SMTP_IAM_USER_NAME" --access-key-id "$oldest_key_id"
      echo "[OK] Access key antigo removido para rotação: ${oldest_key_id}"
    else
      echo "Erro: usuário IAM já possui 2 access keys. Defina ROTATE_SMTP_KEY=true para rotacionar automaticamente." >&2
      exit 2
    fi
  fi

  new_key_json="$(aws_cmd iam create-access-key --user-name "$SMTP_IAM_USER_NAME" --output json)"
  smtp_access_key_id="$(jq -r '.AccessKey.AccessKeyId' <<<"$new_key_json")"
  smtp_secret_access_key="$(jq -r '.AccessKey.SecretAccessKey' <<<"$new_key_json")"
  SMTP_USERNAME="$smtp_access_key_id"
  SMTP_PASSWORD="$(to_ses_smtp_password "$smtp_secret_access_key")"
  echo "[OK] Nova credencial SMTP criada (username: ${SMTP_USERNAME})."
fi

ses_account_json="$(aws_cmd sesv2 get-account --region "$AWS_REGION" --output json 2>/dev/null || echo '{}')"
production_access="$(jq -r '.ProductionAccessEnabled // false' <<<"$ses_account_json")"
max_24h_send="$(jq -r '.SendQuota.Max24HourSend // "n/a"' <<<"$ses_account_json")"
max_send_rate="$(jq -r '.SendQuota.MaxSendRate // "n/a"' <<<"$ses_account_json")"

if [ "$SAVE_TO_SSM" = "true" ]; then
  if [ -z "$SMTP_USERNAME" ] || [ -z "$SMTP_PASSWORD" ]; then
    echo "Erro: SAVE_TO_SSM=true requer CREATE_SMTP_USER=true para gerar MAIL_USER/MAIL_PASS." >&2
    exit 2
  fi

  echo "[INFO] Gravando parâmetros SSM em ${SSM_PREFIX}/..."
  put_ssm_secure "MAIL_MODE" "ses"
  put_ssm_secure "MAIL_FROM" "$MAIL_FROM_EMAIL"
  put_ssm_secure "MAIL_AWS_REGION" "$AWS_REGION"
  put_ssm_secure "MAIL_HOST" "$SMTP_HOST"
  put_ssm_secure "MAIL_PORT" "$MAIL_PORT"
  put_ssm_secure "MAIL_USER" "$SMTP_USERNAME"
  put_ssm_secure "MAIL_PASS" "$SMTP_PASSWORD"
  put_ssm_secure "MAIL_SES_SMTP_HOST" "$SMTP_HOST"
  put_ssm_secure "MAIL_SES_SMTP_PORT" "$MAIL_PORT"
  put_ssm_secure "MAIL_SES_SMTP_SECURE" "$SES_SMTP_SECURE"
  put_ssm_secure "MAIL_SES_SMTP_USER" "$SMTP_USERNAME"
  put_ssm_secure "MAIL_SES_SMTP_PASS" "$SMTP_PASSWORD"
  echo "[OK] Parâmetros SSM de e-mail gravados."
fi

echo
echo "== Resumo =="
echo "SES_IDENTITY: ${SES_IDENTITY}"
echo "VerificationStatus: ${verification_status}"
echo "DKIM Status: ${dkim_status}"
echo "SES ProductionAccessEnabled: ${production_access}"
echo "SES SendQuota Max24HourSend: ${max_24h_send}"
echo "SES SendQuota MaxSendRate: ${max_send_rate}"
echo "MAIL_FROM_EMAIL: ${MAIL_FROM_EMAIL}"
if [ "$IDENTITY_TYPE" = "domain" ] && [ -n "$MAIL_FROM_DOMAIN" ]; then
  echo "MAIL_FROM_DOMAIN: ${MAIL_FROM_DOMAIN}"
fi
echo "SMTP_HOST: ${SMTP_HOST}"
echo "SMTP_PORT: ${MAIL_PORT}"
if [ -n "$SMTP_USERNAME" ]; then
  echo "SMTP_USERNAME: ${SMTP_USERNAME}"
fi
if [ "$SAVE_TO_SSM" = "true" ]; then
  echo "SSM_PREFIX: ${SSM_PREFIX}"
fi

echo
echo "== Próximos passos =="
if [ "$IDENTITY_TYPE" = "email" ]; then
  echo "1. Verifique o e-mail de confirmação da identidade SES em ${SES_IDENTITY}."
fi
if [ "$verification_status" != "SUCCESS" ]; then
  echo "2. Aguarde a verificação da identidade SES ficar SUCCESS."
fi
if [ "$production_access" != "true" ]; then
  echo "3. Solicite saída do SES Sandbox no console AWS (SES > Account dashboard)."
fi
echo "4. Garanta no backend: MAIL_MODE=ses e credenciais SMTP válidas."
echo "5. Para recuperação por WhatsApp, configure RESET_WHATSAPP_PROVIDER=twilio e TWILIO_*."

if [ -n "$SMTP_USERNAME" ] && [ -n "$SMTP_PASSWORD" ] && [ "$SAVE_TO_SSM" != "true" ]; then
  echo
  echo "== Export rápido (manual) =="
  echo "export MAIL_MODE=ses"
  echo "export MAIL_FROM='${MAIL_FROM_EMAIL}'"
  echo "export MAIL_AWS_REGION='${AWS_REGION}'"
  echo "export MAIL_SES_SMTP_HOST='${SMTP_HOST}'"
  echo "export MAIL_SES_SMTP_PORT='${MAIL_PORT}'"
  echo "export MAIL_SES_SMTP_SECURE='${SES_SMTP_SECURE}'"
  echo "export MAIL_SES_SMTP_USER='${SMTP_USERNAME}'"
  echo "export MAIL_SES_SMTP_PASS='${SMTP_PASSWORD}'"
fi

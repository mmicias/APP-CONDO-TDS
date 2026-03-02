#!/usr/bin/env bash
set -euo pipefail

# CloudShell helper para primeiro deploy (staging/prod):
# - Descobre Account/Region/Route53/ACM/SSM
# - Opcionalmente cria Hosted Zone
# - Opcionalmente solicita ACM e cria registros DNS de validação
# - Opcionalmente cria parâmetros SSM (SecureString)
# - Gera bloco base para terraform.tfvars
#
# Exemplo (somente discovery):
#   ROOT_DOMAIN=techuser.com.br \
#   APP_DOMAIN=app.techuser.com.br \
#   API_DOMAIN=api.techuser.com.br \
#   SSM_PREFIX=/app-condo-darly/staging/backend \
#   bash scripts/aws/cloudshell-bootstrap.sh
#
# Exemplo (bootstrap completo):
#   ROOT_DOMAIN=techuser.com.br \
#   APP_DOMAIN=app.techuser.com.br \
#   API_DOMAIN=api.techuser.com.br \
#   SSM_PREFIX=/app-condo-darly/staging/backend \
#   CREATE_ROUTE53_ZONE=true \
#   REQUEST_CERT=true \
#   UPSERT_CERT_VALIDATION_RECORDS=true \
#   WAIT_CERT_VALIDATION=true \
#   CREATE_SSM_PARAMS=true \
#   DB_HOST=REPLACE_RDS_ENDPOINT \
#   DB_PORT=5432 \
#   DB_NAME=appdb \
#   DB_USER=appadmin \
#   DB_PASS='SENHA_FORTE_AQUI' \
#   MAIL_HOST=smtp.seuprovedor.com \
#   MAIL_PORT=587 \
#   MAIL_USER=no-reply@techuser.com.br \
#   MAIL_PASS='SENHA_SMTP_AQUI' \
#   bash scripts/aws/cloudshell-bootstrap.sh

require_cmd() {
  command -v "$1" >/dev/null 2>&1 || {
    echo "Erro: comando obrigatório não encontrado: $1" >&2
    exit 1
  }
}

for cmd in aws sed awk tr grep openssl; do
  require_cmd "$cmd"
done

ROOT_DOMAIN="${ROOT_DOMAIN:-}"
APP_DOMAIN="${APP_DOMAIN:-}"
API_DOMAIN="${API_DOMAIN:-}"
SSM_PREFIX="${SSM_PREFIX:-/app-condo-darly/staging/backend}"

AWS_REGION="${AWS_REGION:-$(aws configure get region || true)}"
AWS_REGION="${AWS_REGION:-us-east-1}"

ROUTE53_ZONE_ID="${ROUTE53_ZONE_ID:-}"
CERTIFICATE_ARN="${CERTIFICATE_ARN:-}"
MEDIA_BUCKET_NAME="${MEDIA_BUCKET_NAME:-}"

CREATE_ROUTE53_ZONE="${CREATE_ROUTE53_ZONE:-false}"
REQUEST_CERT="${REQUEST_CERT:-false}"
UPSERT_CERT_VALIDATION_RECORDS="${UPSERT_CERT_VALIDATION_RECORDS:-false}"
WAIT_CERT_VALIDATION="${WAIT_CERT_VALIDATION:-false}"
CREATE_SSM_PARAMS="${CREATE_SSM_PARAMS:-false}"

if [ -z "$ROOT_DOMAIN" ] || [ -z "$APP_DOMAIN" ] || [ -z "$API_DOMAIN" ]; then
  echo "Erro: informe ROOT_DOMAIN, APP_DOMAIN e API_DOMAIN." >&2
  exit 1
fi

echo "== CloudShell Bootstrap AWS =="
echo "AWS_REGION=${AWS_REGION}"
echo "ROOT_DOMAIN=${ROOT_DOMAIN}"
echo "APP_DOMAIN=${APP_DOMAIN}"
echo "API_DOMAIN=${API_DOMAIN}"
echo "SSM_PREFIX=${SSM_PREFIX}"
echo

ACCOUNT_ID="$(aws sts get-caller-identity --query Account --output text)"
CALLER_ARN="$(aws sts get-caller-identity --query Arn --output text)"
echo "[OK] ACCOUNT_ID=${ACCOUNT_ID}"
echo "[OK] CALLER_ARN=${CALLER_ARN}"

if [ -z "$ROUTE53_ZONE_ID" ]; then
  zone_raw="$(aws route53 list-hosted-zones-by-name \
    --dns-name "$ROOT_DOMAIN" \
    --query "HostedZones[?Name=='${ROOT_DOMAIN}.']|[0].Id" \
    --output text 2>/dev/null || true)"
  if [ -n "$zone_raw" ] && [ "$zone_raw" != "None" ]; then
    ROUTE53_ZONE_ID="${zone_raw#/hostedzone/}"
  fi
fi

if [ -z "$ROUTE53_ZONE_ID" ]; then
  if [ "$CREATE_ROUTE53_ZONE" = "true" ]; then
    new_zone_id="$(aws route53 create-hosted-zone \
      --name "$ROOT_DOMAIN" \
      --caller-reference "cloudshell-bootstrap-$(date +%s)" \
      --hosted-zone-config Comment="Condo bootstrap zone",PrivateZone=false \
      --query "HostedZone.Id" \
      --output text)"
    ROUTE53_ZONE_ID="${new_zone_id#/hostedzone/}"
    echo "[OK] Hosted Zone criada: ${ROUTE53_ZONE_ID}"
  else
    echo "[WARN] ROUTE53_ZONE_ID não encontrado para ${ROOT_DOMAIN} (CREATE_ROUTE53_ZONE=false)."
  fi
else
  echo "[OK] ROUTE53_ZONE_ID=${ROUTE53_ZONE_ID}"
fi

if [ -z "$CERTIFICATE_ARN" ]; then
  CERTIFICATE_ARN="$(aws acm list-certificates \
    --region "$AWS_REGION" \
    --certificate-statuses ISSUED PENDING_VALIDATION \
    --query "CertificateSummaryList[?DomainName=='${ROOT_DOMAIN}' || DomainName=='*.${ROOT_DOMAIN}' || DomainName=='${APP_DOMAIN}' || DomainName=='${API_DOMAIN}']|[0].CertificateArn" \
    --output text 2>/dev/null || true)"
  [ "$CERTIFICATE_ARN" = "None" ] && CERTIFICATE_ARN=""
fi

if [ -z "$CERTIFICATE_ARN" ]; then
  if [ "$REQUEST_CERT" = "true" ]; then
    CERTIFICATE_ARN="$(aws acm request-certificate \
      --region "$AWS_REGION" \
      --domain-name "$ROOT_DOMAIN" \
      --subject-alternative-names "$APP_DOMAIN" "$API_DOMAIN" \
      --validation-method DNS \
      --query "CertificateArn" \
      --output text)"
    echo "[OK] Certificado ACM solicitado: ${CERTIFICATE_ARN}"
  else
    echo "[WARN] CERTIFICATE_ARN não encontrado (REQUEST_CERT=false)."
  fi
else
  cert_status="$(aws acm describe-certificate --region "$AWS_REGION" --certificate-arn "$CERTIFICATE_ARN" --query "Certificate.Status" --output text 2>/dev/null || true)"
  echo "[OK] CERTIFICATE_ARN=${CERTIFICATE_ARN} (status=${cert_status})"
fi

if [ -n "$CERTIFICATE_ARN" ] && [ "$UPSERT_CERT_VALIDATION_RECORDS" = "true" ]; then
  if [ -z "$ROUTE53_ZONE_ID" ]; then
    echo "[WARN] Não foi possível criar registros de validação ACM: ROUTE53_ZONE_ID ausente."
  else
    echo "[INFO] Criando/atualizando registros DNS de validação ACM..."
    aws acm describe-certificate \
      --region "$AWS_REGION" \
      --certificate-arn "$CERTIFICATE_ARN" \
      --query "Certificate.DomainValidationOptions[].ResourceRecord.[Name,Type,Value]" \
      --output text | while read -r rr_name rr_type rr_value; do
      [ -z "${rr_name:-}" ] && continue

      aws route53 change-resource-record-sets \
        --hosted-zone-id "$ROUTE53_ZONE_ID" \
        --change-batch "{
          \"Comment\": \"ACM validation record\",
          \"Changes\": [{
            \"Action\": \"UPSERT\",
            \"ResourceRecordSet\": {
              \"Name\": \"${rr_name}\",
              \"Type\": \"${rr_type}\",
              \"TTL\": 300,
              \"ResourceRecords\": [{\"Value\": \"${rr_value}\"}]
            }
          }]
        }" >/dev/null
    done
    echo "[OK] Registros ACM aplicados no Route53."
  fi
fi

if [ -n "$CERTIFICATE_ARN" ] && [ "$WAIT_CERT_VALIDATION" = "true" ]; then
  echo "[INFO] Aguardando certificado ficar ISSUED..."
  aws acm wait certificate-validated --region "$AWS_REGION" --certificate-arn "$CERTIFICATE_ARN"
  echo "[OK] Certificado validado."
fi

if [ "$CREATE_SSM_PARAMS" = "true" ]; then
  : "${DB_HOST:?DB_HOST é obrigatório quando CREATE_SSM_PARAMS=true}"
  : "${DB_PORT:?DB_PORT é obrigatório quando CREATE_SSM_PARAMS=true}"
  : "${DB_NAME:?DB_NAME é obrigatório quando CREATE_SSM_PARAMS=true}"
  : "${DB_USER:?DB_USER é obrigatório quando CREATE_SSM_PARAMS=true}"
  : "${DB_PASS:?DB_PASS é obrigatório quando CREATE_SSM_PARAMS=true}"
  : "${MAIL_HOST:?MAIL_HOST é obrigatório quando CREATE_SSM_PARAMS=true}"
  : "${MAIL_PORT:?MAIL_PORT é obrigatório quando CREATE_SSM_PARAMS=true}"
  : "${MAIL_USER:?MAIL_USER é obrigatório quando CREATE_SSM_PARAMS=true}"
  : "${MAIL_PASS:?MAIL_PASS é obrigatório quando CREATE_SSM_PARAMS=true}"

  JWT_SECRET="${JWT_SECRET:-$(openssl rand -hex 64)}"
  DATABASE_URL="${DATABASE_URL:-postgresql://${DB_USER}:${DB_PASS}@${DB_HOST}:${DB_PORT}/${DB_NAME}}"

  aws ssm put-parameter --region "$AWS_REGION" --name "${SSM_PREFIX}/DATABASE_URL" --type SecureString --value "$DATABASE_URL" --overwrite >/dev/null
  aws ssm put-parameter --region "$AWS_REGION" --name "${SSM_PREFIX}/JWT_SECRET"   --type SecureString --value "$JWT_SECRET"   --overwrite >/dev/null
  aws ssm put-parameter --region "$AWS_REGION" --name "${SSM_PREFIX}/MAIL_HOST"    --type SecureString --value "$MAIL_HOST"    --overwrite >/dev/null
  aws ssm put-parameter --region "$AWS_REGION" --name "${SSM_PREFIX}/MAIL_PORT"    --type SecureString --value "$MAIL_PORT"    --overwrite >/dev/null
  aws ssm put-parameter --region "$AWS_REGION" --name "${SSM_PREFIX}/MAIL_USER"    --type SecureString --value "$MAIL_USER"    --overwrite >/dev/null
  aws ssm put-parameter --region "$AWS_REGION" --name "${SSM_PREFIX}/MAIL_PASS"    --type SecureString --value "$MAIL_PASS"    --overwrite >/dev/null
  echo "[OK] Parâmetros SSM gravados em ${SSM_PREFIX}/..."
fi

missing_ssm=0
for k in DATABASE_URL JWT_SECRET MAIL_HOST MAIL_PORT MAIL_USER MAIL_PASS; do
  if ! aws ssm get-parameter --region "$AWS_REGION" --name "${SSM_PREFIX}/${k}" --query "Parameter.ARN" --output text >/dev/null 2>&1; then
    missing_ssm=1
  fi
done

echo
echo "=== BLOCO BASE terraform.tfvars ==="
echo "aws_region      = \"${AWS_REGION}\""
echo "app_domain      = \"${APP_DOMAIN}\""
echo "api_domain      = \"${API_DOMAIN}\""
echo "route53_zone_id = \"${ROUTE53_ZONE_ID:-<PREENCHER>}\""
echo "certificate_arn = \"${CERTIFICATE_ARN:-<PREENCHER>}\""
echo "media_bucket_name = \"${MEDIA_BUCKET_NAME:-<PREENCHER_BUCKET_UNICO>}\""
echo
echo "backend_secret_arns = {"
for k in DATABASE_URL JWT_SECRET MAIL_HOST MAIL_PORT MAIL_USER MAIL_PASS; do
  arn="$(aws ssm get-parameter --region "$AWS_REGION" --name "${SSM_PREFIX}/${k}" --query "Parameter.ARN" --output text 2>/dev/null || true)"
  [ "$arn" = "None" ] && arn=""
  echo "  ${k} = \"${arn:-<PREENCHER_ARN_${k}>}\""
done
echo "}"

echo
if [ "$missing_ssm" -eq 1 ]; then
  echo "[WARN] Existem parâmetros SSM faltando."
else
  echo "[OK] Parâmetros SSM mínimos presentes."
fi

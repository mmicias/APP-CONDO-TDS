#!/usr/bin/env bash
set -euo pipefail

# Preflight para coletar/validar dados do primeiro deploy AWS.
#
# Uso:
#   AWS_PROFILE=seu-profile \
#   AWS_REGION=sa-east-1 \
#   APP_DOMAIN=app.seudominio.com \
#   API_DOMAIN=api.seudominio.com \
#   ROOT_DOMAIN=seudominio.com \
#   SSM_PREFIX=/app-condo-darly/staging/backend \
#   MEDIA_BUCKET_NAME=app-condo-darly-staging-midias-001 \
#   bash scripts/aws/preflight-aws-info.sh
#
# Opcional:
#   ROUTE53_ZONE_ID=Z123...
#   CERTIFICATE_ARN=arn:aws:acm:...

AWS_PROFILE="${AWS_PROFILE:-}"
AWS_REGION="${AWS_REGION:-}"
APP_DOMAIN="${APP_DOMAIN:-}"
API_DOMAIN="${API_DOMAIN:-}"
ROOT_DOMAIN="${ROOT_DOMAIN:-}"
ROUTE53_ZONE_ID="${ROUTE53_ZONE_ID:-}"
CERTIFICATE_ARN="${CERTIFICATE_ARN:-}"
SSM_PREFIX="${SSM_PREFIX:-/app-condo-darly/staging/backend}"
MEDIA_BUCKET_NAME="${MEDIA_BUCKET_NAME:-}"

required_cmds=(aws sed grep awk tr)
for cmd in "${required_cmds[@]}"; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "Erro: comando obrigatório não encontrado: $cmd" >&2
    exit 1
  fi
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

if [ -z "$AWS_REGION" ]; then
  echo "Erro: defina AWS_REGION ou configure região padrão no AWS CLI." >&2
  exit 1
fi

if [ -z "$APP_DOMAIN" ] || [ -z "$API_DOMAIN" ]; then
  echo "Erro: APP_DOMAIN e API_DOMAIN são obrigatórios." >&2
  exit 1
fi

if [ -z "$ROOT_DOMAIN" ]; then
  ROOT_DOMAIN="$(printf '%s' "$APP_DOMAIN" | awk -F. '{if (NF>2) {print $(NF-1)"."$NF} else {print $0}}')"
fi

echo "== AWS Preflight =="
echo "AWS_PROFILE: ${AWS_PROFILE:-<default>}"
echo "AWS_REGION: ${AWS_REGION}"
echo "APP_DOMAIN: ${APP_DOMAIN}"
echo "API_DOMAIN: ${API_DOMAIN}"
echo "ROOT_DOMAIN: ${ROOT_DOMAIN}"
echo "SSM_PREFIX: ${SSM_PREFIX}"
echo

errors=0
warnings=0

account_id="$(aws_cmd sts get-caller-identity --query Account --output text 2>/dev/null || true)"
caller_arn="$(aws_cmd sts get-caller-identity --query Arn --output text 2>/dev/null || true)"
if [ -z "$account_id" ] || [ "$account_id" = "None" ]; then
  echo "[ERRO] Não foi possível obter identidade AWS (credenciais inválidas/ausentes)."
  errors=$((errors + 1))
else
  echo "[OK] Account ID: ${account_id}"
  echo "[OK] Caller ARN: ${caller_arn}"
fi

if [ -z "$ROUTE53_ZONE_ID" ]; then
  zone_raw="$(aws_cmd route53 list-hosted-zones-by-name \
    --dns-name "$ROOT_DOMAIN" \
    --query "HostedZones[?Name=='${ROOT_DOMAIN}.']|[0].Id" \
    --output text 2>/dev/null || true)"
  if [ -n "$zone_raw" ] && [ "$zone_raw" != "None" ]; then
    ROUTE53_ZONE_ID="$(printf '%s' "$zone_raw" | sed 's#^/hostedzone/##')"
  fi
fi

if [ -z "$ROUTE53_ZONE_ID" ] || [ "$ROUTE53_ZONE_ID" = "None" ]; then
  echo "[ERRO] Hosted Zone não encontrada para ROOT_DOMAIN=${ROOT_DOMAIN}."
  errors=$((errors + 1))
else
  zone_name="$(aws_cmd route53 get-hosted-zone --id "$ROUTE53_ZONE_ID" --query 'HostedZone.Name' --output text 2>/dev/null || true)"
  if [ -z "$zone_name" ] || [ "$zone_name" = "None" ]; then
    echo "[ERRO] ROUTE53_ZONE_ID inválido/inacessível: ${ROUTE53_ZONE_ID}"
    errors=$((errors + 1))
  else
    echo "[OK] Route53 Zone ID: ${ROUTE53_ZONE_ID} (${zone_name})"
  fi
fi

if [ -z "$CERTIFICATE_ARN" ]; then
  CERTIFICATE_ARN="$(aws_cmd acm list-certificates \
    --region "$AWS_REGION" \
    --certificate-statuses ISSUED \
    --query "CertificateSummaryList[?DomainName=='${APP_DOMAIN}' || DomainName=='${API_DOMAIN}' || DomainName=='*.${ROOT_DOMAIN}']|[0].CertificateArn" \
    --output text 2>/dev/null || true)"
  if [ "$CERTIFICATE_ARN" = "None" ]; then
    CERTIFICATE_ARN=""
  fi
fi

if [ -z "$CERTIFICATE_ARN" ]; then
  echo "[ERRO] Certificado ACM não encontrado para ${APP_DOMAIN}/${API_DOMAIN} na região ${AWS_REGION}."
  errors=$((errors + 1))
else
  cert_domain="$(aws_cmd acm describe-certificate --region "$AWS_REGION" --certificate-arn "$CERTIFICATE_ARN" --query 'Certificate.DomainName' --output text 2>/dev/null || true)"
  cert_status="$(aws_cmd acm describe-certificate --region "$AWS_REGION" --certificate-arn "$CERTIFICATE_ARN" --query 'Certificate.Status' --output text 2>/dev/null || true)"
  if [ "$cert_status" != "ISSUED" ]; then
    echo "[ERRO] Certificado ACM não está ISSUED: ${CERTIFICATE_ARN} (status=${cert_status})"
    errors=$((errors + 1))
  else
    echo "[OK] ACM Certificate ARN: ${CERTIFICATE_ARN} (domain=${cert_domain})"
  fi
fi

missing_ssm=()
required_ssm_names=(DATABASE_URL JWT_SECRET MAIL_HOST MAIL_PORT MAIL_USER MAIL_PASS)
for name in "${required_ssm_names[@]}"; do
  param_name="${SSM_PREFIX}/${name}"
  if ! aws_cmd ssm get-parameter --region "$AWS_REGION" --name "$param_name" --with-decryption --query 'Parameter.Name' --output text >/dev/null 2>&1; then
    missing_ssm+=("$param_name")
  fi
done

if [ "${#missing_ssm[@]}" -gt 0 ]; then
  echo "[ERRO] Parâmetros SSM ausentes:"
  for p in "${missing_ssm[@]}"; do
    echo "  - $p"
  done
  errors=$((errors + 1))
else
  echo "[OK] Parâmetros SSM mínimos presentes (${SSM_PREFIX}/...)"
fi

if [ -n "$MEDIA_BUCKET_NAME" ]; then
  if aws_cmd s3api head-bucket --bucket "$MEDIA_BUCKET_NAME" >/dev/null 2>&1; then
    bucket_region="$(aws_cmd s3api get-bucket-location --bucket "$MEDIA_BUCKET_NAME" --query 'LocationConstraint' --output text 2>/dev/null || true)"
    [ "$bucket_region" = "None" ] && bucket_region="us-east-1"
    echo "[OK] Bucket de mídia acessível: ${MEDIA_BUCKET_NAME} (region=${bucket_region})"
  else
    echo "[WARN] Bucket não acessível/existente: ${MEDIA_BUCKET_NAME}"
    warnings=$((warnings + 1))
  fi
else
  echo "[WARN] MEDIA_BUCKET_NAME não informado (validação de bucket ignorada)."
  warnings=$((warnings + 1))
fi

echo
echo "== Resumo para terraform.tfvars =="
echo "aws_region        = \"${AWS_REGION}\""
echo "app_domain        = \"${APP_DOMAIN}\""
echo "api_domain        = \"${API_DOMAIN}\""
echo "route53_zone_id   = \"${ROUTE53_ZONE_ID}\""
echo "certificate_arn   = \"${CERTIFICATE_ARN}\""
if [ -n "$MEDIA_BUCKET_NAME" ]; then
  echo "media_bucket_name = \"${MEDIA_BUCKET_NAME}\""
fi
echo
echo "ssm_prefix: ${SSM_PREFIX}"
echo "account_id: ${account_id:-<não encontrado>}"
echo "warnings: ${warnings}"
echo "errors: ${errors}"

if [ "$errors" -gt 0 ]; then
  exit 2
fi

echo "[OK] Preflight concluído sem erros."

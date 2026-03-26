#!/usr/bin/env bash
set -euo pipefail

# Gera infra/terraform/aws-ecs-alb/terraform.tfvars para bootstrap de staging.
# Não versiona segredos: lê do SSM e DB_MASTER_PASSWORD via env.

require_cmd() {
  command -v "$1" >/dev/null 2>&1 || {
    echo "Erro: comando obrigatório não encontrado: $1" >&2
    exit 1
  }
}

for cmd in aws; do
  require_cmd "$cmd"
done

AWS_PROFILE="${AWS_PROFILE:-}"
AWS_REGION="${AWS_REGION:-us-east-1}"
PROJECT_NAME="${PROJECT_NAME:-app-condo-darly}"
ENVIRONMENT="${ENVIRONMENT:-staging}"

APP_DOMAIN="${APP_DOMAIN:-app.techuser.com.br}"
API_DOMAIN="${API_DOMAIN:-api.techuser.com.br}"
ROUTE53_ZONE_ID="${ROUTE53_ZONE_ID:-Z00242731CVISXV3K5DU9}"
CERTIFICATE_ARN="${CERTIFICATE_ARN:-arn:aws:acm:us-east-1:904260146165:certificate/f26fe1c6-f8c1-4a01-8732-4a68ead029b7}"
SSM_PREFIX="${SSM_PREFIX:-/app-condo-darly/staging/backend}"

BACKEND_IMAGE_TAG="${BACKEND_IMAGE_TAG:-bootstrap}"
FRONTEND_IMAGE_TAG="${FRONTEND_IMAGE_TAG:-bootstrap}"
ENABLE_MORADOR_MODULE="${ENABLE_MORADOR_MODULE:-true}"
ENABLE_FRONTEND_ECS="${ENABLE_FRONTEND_ECS:-false}"
ENABLE_CAMERA_MODULE="${ENABLE_CAMERA_MODULE:-false}"
CAMERA_GATEWAY_BASE_URL="${CAMERA_GATEWAY_BASE_URL:-}"
CAMERA_STREAM_MODE="${CAMERA_STREAM_MODE:-hls}"
CAMERA_STREAM_TOKEN_TTL="${CAMERA_STREAM_TOKEN_TTL:-60s}"
CAMERA_CONNECT_TIMEOUT_MS="${CAMERA_CONNECT_TIMEOUT_MS:-5000}"
CAMERA_VENDOR_DEFAULT="${CAMERA_VENDOR_DEFAULT:-intelbras}"

OUT_FILE="${OUT_FILE:-infra/terraform/aws-ecs-alb/terraform.tfvars}"

if [ -z "${DB_MASTER_PASSWORD:-}" ]; then
  echo "Erro: defina DB_MASTER_PASSWORD no ambiente antes de executar." >&2
  exit 1
fi

if [ "$BACKEND_IMAGE_TAG" = "None" ] || [ -z "${BACKEND_IMAGE_TAG// }" ]; then
  echo "Erro: BACKEND_IMAGE_TAG invalido (None/vazio)." >&2
  exit 1
fi

if [ "$ENABLE_FRONTEND_ECS" = "true" ] && { [ "$FRONTEND_IMAGE_TAG" = "None" ] || [ -z "${FRONTEND_IMAGE_TAG// }" ]; }; then
  echo "Erro: FRONTEND_IMAGE_TAG invalido (None/vazio)." >&2
  exit 1
fi

FRONTEND_DESIRED_COUNT=0
if [ "$ENABLE_FRONTEND_ECS" = "true" ]; then
  FRONTEND_DESIRED_COUNT=1
fi

AWS_OPTS=()
if [ -n "$AWS_PROFILE" ]; then
  AWS_OPTS+=(--profile "$AWS_PROFILE")
fi

aws_cli() {
  aws "${AWS_OPTS[@]}" "$@"
}

ACCOUNT_ID="$(aws_cli sts get-caller-identity --query Account --output text)"
if [ -z "$ACCOUNT_ID" ] || [ "$ACCOUNT_ID" = "None" ]; then
  echo "Erro: não foi possível obter ACCOUNT_ID via STS." >&2
  exit 1
fi

MEDIA_BUCKET_NAME="${MEDIA_BUCKET_NAME:-${PROJECT_NAME}-${ENVIRONMENT}-midias-${ACCOUNT_ID}}"

get_ssm_arn() {
  local name="$1"
  aws_cli ssm get-parameter \
    --region "$AWS_REGION" \
    --name "${SSM_PREFIX}/${name}" \
    --query 'Parameter.ARN' \
    --output text
}

DATABASE_URL_ARN="$(get_ssm_arn DATABASE_URL)"
JWT_SECRET_ARN="$(get_ssm_arn JWT_SECRET)"
MAIL_HOST_ARN="$(get_ssm_arn MAIL_HOST)"
MAIL_PORT_ARN="$(get_ssm_arn MAIL_PORT)"
MAIL_USER_ARN="$(get_ssm_arn MAIL_USER)"
MAIL_PASS_ARN="$(get_ssm_arn MAIL_PASS)"

BACKEND_IMAGE="${ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/${PROJECT_NAME}/backend:${BACKEND_IMAGE_TAG}"
FRONTEND_IMAGE="${ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/${PROJECT_NAME}/frontend:${FRONTEND_IMAGE_TAG}"

cat > "$OUT_FILE" <<TFVARS
aws_region   = "${AWS_REGION}"
project_name = "${PROJECT_NAME}"
environment  = "${ENVIRONMENT}"

az_count           = 2
vpc_cidr           = "10.30.0.0/16"
single_nat_gateway = true

app_domain             = "${APP_DOMAIN}"
api_domain             = "${API_DOMAIN}"
certificate_arn        = "${CERTIFICATE_ARN}"
create_route53_records = false
create_app_route53_record = false
create_api_route53_record = true
route53_zone_id        = "${ROUTE53_ZONE_ID}"

backend_container_image  = "${BACKEND_IMAGE}"
frontend_container_image = "${FRONTEND_IMAGE}"

enable_frontend_ecs  = ${ENABLE_FRONTEND_ECS}
# Bootstrap seguro: sobe infraestrutura sem iniciar tasks de app.
backend_desired_count  = 1
frontend_desired_count = ${FRONTEND_DESIRED_COUNT}

enable_morador_module = ${ENABLE_MORADOR_MODULE}

cors_origin  = "https://${APP_DOMAIN}"
frontend_url = "https://${APP_DOMAIN}"

backend_extra_environment = {
  MAIL_MODE                   = "ses"
  MAIL_FROM                   = "no-reply@techuser.com.br"
  BODY_SIZE_LIMIT             = "2mb"
  MAX_ANUNCIO_UPLOAD_SIZE     = "10485760"
  MAX_OCCORRENCIA_UPLOAD_SIZE = "52428800"
  MAX_MEDIA_UPLOAD_SIZE       = "20971520"
  ENABLE_CAMERA_MODULE        = "${ENABLE_CAMERA_MODULE}"
  CAMERA_GATEWAY_BASE_URL     = "${CAMERA_GATEWAY_BASE_URL}"
  CAMERA_STREAM_MODE          = "${CAMERA_STREAM_MODE}"
  CAMERA_STREAM_TOKEN_TTL     = "${CAMERA_STREAM_TOKEN_TTL}"
  CAMERA_CONNECT_TIMEOUT_MS   = "${CAMERA_CONNECT_TIMEOUT_MS}"
  CAMERA_VENDOR_DEFAULT       = "${CAMERA_VENDOR_DEFAULT}"
}

backend_secret_arns = {
  DATABASE_URL = "${DATABASE_URL_ARN}"
  JWT_SECRET   = "${JWT_SECRET_ARN}"
  MAIL_HOST    = "${MAIL_HOST_ARN}"
  MAIL_PORT    = "${MAIL_PORT_ARN}"
  MAIL_USER    = "${MAIL_USER_ARN}"
  MAIL_PASS    = "${MAIL_PASS_ARN}"
}

extra_ssm_parameter_arns = []
push_topic_arns          = ["*"]

db_name                  = "appdb"
db_username              = "appadmin"
db_password              = "${DB_MASTER_PASSWORD}"
db_engine_version        = "16.3"
db_instance_class        = "db.t4g.micro"
db_allocated_storage     = 20
db_max_allocated_storage = 40
db_multi_az              = false
db_backup_retention_days = 0
db_deletion_protection   = false
db_skip_final_snapshot   = true
db_enable_performance_insights = false

media_bucket_name          = "${MEDIA_BUCKET_NAME}"
media_bucket_force_destroy = false
activity_retention_days    = 30

logs_retention_days     = 30
alb_deletion_protection = true

tags = {
  Owner      = "techuser"
  CostCenter = "condo-saas"
  Compliance = "lgpd"
}
TFVARS

echo "[OK] arquivo gerado: ${OUT_FILE}"
echo "[INFO] próximos comandos:" 
echo "  cd infra/terraform/aws-ecs-alb"
echo "  terraform init"
echo "  terraform plan"
echo "  terraform apply"

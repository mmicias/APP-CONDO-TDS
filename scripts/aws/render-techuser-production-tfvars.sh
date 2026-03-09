#!/usr/bin/env bash
set -euo pipefail

AWS_REGION="${AWS_REGION:-us-east-1}"
PROJECT_NAME="${PROJECT_NAME:-app-condo-darly}"
ENVIRONMENT="${ENVIRONMENT:-prod}"

APP_DOMAIN="${APP_DOMAIN:-app.techuser.com.br}"
API_DOMAIN="${API_DOMAIN:-api.techuser.com.br}"
ROUTE53_ZONE_ID="${ROUTE53_ZONE_ID:-}"
CERTIFICATE_ARN="${CERTIFICATE_ARN:-}"
SSM_PREFIX="${SSM_PREFIX:-/${PROJECT_NAME}/${ENVIRONMENT}/backend}"

BACKEND_IMAGE_TAG="${BACKEND_IMAGE_TAG:?Defina BACKEND_IMAGE_TAG}"
FRONTEND_IMAGE_TAG="${FRONTEND_IMAGE_TAG:?Defina FRONTEND_IMAGE_TAG}"
ENABLE_MORADOR_MODULE="${ENABLE_MORADOR_MODULE:-true}"
ENABLE_CAMERA_MODULE="${ENABLE_CAMERA_MODULE:-false}"
CAMERA_GATEWAY_BASE_URL="${CAMERA_GATEWAY_BASE_URL:-}"
CAMERA_STREAM_MODE="${CAMERA_STREAM_MODE:-hls}"
CAMERA_STREAM_TOKEN_TTL="${CAMERA_STREAM_TOKEN_TTL:-60s}"
CAMERA_CONNECT_TIMEOUT_MS="${CAMERA_CONNECT_TIMEOUT_MS:-5000}"
CAMERA_VENDOR_DEFAULT="${CAMERA_VENDOR_DEFAULT:-intelbras}"
OUT_FILE="${OUT_FILE:-infra/terraform/aws-ecs-alb/terraform.prod.tfvars}"

if [ -z "${DB_MASTER_PASSWORD:-}" ]; then
  echo "Erro: defina DB_MASTER_PASSWORD no ambiente antes de executar." >&2
  exit 1
fi

ACCOUNT_ID="$(aws sts get-caller-identity --query Account --output text)"
MEDIA_BUCKET_NAME="${MEDIA_BUCKET_NAME:-${PROJECT_NAME}-${ENVIRONMENT}-midias-${ACCOUNT_ID}}"

get_ssm_arn() {
  aws ssm get-parameter \
    --region "$AWS_REGION" \
    --name "${SSM_PREFIX}/$1" \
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
vpc_cidr           = "10.40.0.0/16"
single_nat_gateway = false

app_domain                 = "${APP_DOMAIN}"
api_domain                 = "${API_DOMAIN}"
certificate_arn            = "${CERTIFICATE_ARN}"
create_route53_records     = false
create_app_route53_record  = false
create_api_route53_record  = true
route53_zone_id            = "${ROUTE53_ZONE_ID}"

backend_container_image  = "${BACKEND_IMAGE}"
frontend_container_image = "${FRONTEND_IMAGE}"

backend_desired_count  = 2
frontend_desired_count = 2

enable_morador_module = ${ENABLE_MORADOR_MODULE}

cors_origin  = "https://${APP_DOMAIN}"
frontend_url = "https://${APP_DOMAIN}"

backend_extra_environment = {
  MAIL_MODE                   = "smtp"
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

db_name                       = "appdb"
db_username                   = "appadmin"
db_password                   = "${DB_MASTER_PASSWORD}"
db_engine_version             = "16.3"
db_instance_class             = "db.t4g.medium"
db_allocated_storage          = 50
db_max_allocated_storage      = 200
db_multi_az                   = true
db_backup_retention_days      = 7
db_deletion_protection        = true
db_skip_final_snapshot        = false
db_enable_performance_insights = true

media_bucket_name          = "${MEDIA_BUCKET_NAME}"
media_bucket_force_destroy = false
activity_retention_days    = 60

logs_retention_days     = 30
alb_deletion_protection = true

tags = {
  Owner      = "techuser"
  CostCenter = "condo-saas"
  Compliance = "lgpd"
}
TFVARS

echo "[OK] arquivo gerado: ${OUT_FILE}"

#!/usr/bin/env bash
set -euo pipefail

# Gera infra/terraform/aws-amplify-frontend/terraform.tfvars para deploy no Amplify.
# Segurança: não grava github_access_token no arquivo.
# Use: export TF_VAR_github_access_token='...'

AWS_REGION="${AWS_REGION:-us-east-1}"
PROJECT_NAME="${PROJECT_NAME:-app-condo-darly}"
ENVIRONMENT="${ENVIRONMENT:-staging}"
REPOSITORY_URL="${REPOSITORY_URL:-https://github.com/TECHUSER-TECHNOLOGY/APP-CONDO-DARLY}"
BRANCH_NAME="${BRANCH_NAME:-main}"
BRANCH_STAGE="${BRANCH_STAGE:-${ENVIRONMENT^^}}"

VITE_API_URL="${VITE_API_URL:-https://api.techuser.com.br}"
VITE_ENABLE_THEME_TOGGLE="${VITE_ENABLE_THEME_TOGGLE:-true}"
VITE_ENABLE_ESTOQUE_MODULE="${VITE_ENABLE_ESTOQUE_MODULE:-true}"
VITE_ENABLE_CAMERA_MODULE="${VITE_ENABLE_CAMERA_MODULE:-false}"
VITE_ENABLE_MORADOR_PORTAL="${VITE_ENABLE_MORADOR_PORTAL:-true}"
VITE_ENABLE_MORADOR_MODULE="${VITE_ENABLE_MORADOR_MODULE:-true}"
VITE_WHATSAPP_GRUPO_MORADORES="${VITE_WHATSAPP_GRUPO_MORADORES:-}"
VITE_WHATSAPP_CASA_PLAN="${VITE_WHATSAPP_CASA_PLAN:-}"
VITE_WEATHER_LAT="${VITE_WEATHER_LAT:--23.5425}"
VITE_WEATHER_LON="${VITE_WEATHER_LON:--46.3108}"
VITE_WEATHER_LOCATION_LABEL="${VITE_WEATHER_LOCATION_LABEL:-Suzano/SP}"

CUSTOM_DOMAIN_NAME="${CUSTOM_DOMAIN_NAME:-techuser.com.br}"
CUSTOM_DOMAIN_PREFIX="${CUSTOM_DOMAIN_PREFIX:-app}"

ENABLE_AUTO_BUILD="${ENABLE_AUTO_BUILD:-true}"
ENABLE_PULL_REQUEST_PREVIEW="${ENABLE_PULL_REQUEST_PREVIEW:-false}"

OUT_FILE="${OUT_FILE:-infra/terraform/aws-amplify-frontend/terraform.tfvars}"

cat > "$OUT_FILE" <<TFVARS
aws_region   = "${AWS_REGION}"
project_name = "${PROJECT_NAME}"
environment  = "${ENVIRONMENT}"

repository_url = "${REPOSITORY_URL}"
branch_name    = "${BRANCH_NAME}"
branch_stage   = "${BRANCH_STAGE}"

vite_api_url               = "${VITE_API_URL}"
vite_enable_theme_toggle   = ${VITE_ENABLE_THEME_TOGGLE}
vite_enable_estoque_module = ${VITE_ENABLE_ESTOQUE_MODULE}
vite_enable_camera_module  = ${VITE_ENABLE_CAMERA_MODULE}
vite_enable_morador_portal = ${VITE_ENABLE_MORADOR_PORTAL}
vite_enable_morador_module = ${VITE_ENABLE_MORADOR_MODULE}
vite_whatsapp_grupo_moradores = "${VITE_WHATSAPP_GRUPO_MORADORES}"
vite_whatsapp_casa_plan       = "${VITE_WHATSAPP_CASA_PLAN}"
vite_weather_lat             = "${VITE_WEATHER_LAT}"
vite_weather_lon             = "${VITE_WEATHER_LON}"
vite_weather_location_label  = "${VITE_WEATHER_LOCATION_LABEL}"

custom_domain_name   = "${CUSTOM_DOMAIN_NAME}"
custom_domain_prefix = "${CUSTOM_DOMAIN_PREFIX}"

enable_auto_build           = ${ENABLE_AUTO_BUILD}
enable_pull_request_preview = ${ENABLE_PULL_REQUEST_PREVIEW}

tags = {
  Owner      = "techuser"
  CostCenter = "condo-saas"
  Compliance = "lgpd"
}
TFVARS

echo "[OK] arquivo gerado: ${OUT_FILE}"
echo "[INFO] defina token antes do apply:"
echo "  export TF_VAR_github_access_token='SEU_TOKEN_GITHUB'"
echo "[INFO] próximos comandos:"
echo "  cd infra/terraform/aws-amplify-frontend"
echo "  terraform init"
echo "  terraform plan"
echo "  terraform apply"

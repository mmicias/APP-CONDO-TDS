#!/usr/bin/env bash
set -euo pipefail

# Deploy completo para staging:
# 1) build/push backend (+frontend opcional) no ECR
# 2) sync das imagens no terraform.tfvars
# 3) terraform apply
# 4) prisma migrate deploy
# 5) seed/upsert admin
# 6) smoke test (health + login)

AWS_REGION="${AWS_REGION:-us-east-1}"
PROJECT_NAME="${PROJECT_NAME:-app-condo-darly}"
ENVIRONMENT="${ENVIRONMENT:-staging}"
TF_DIR="${TF_DIR:-infra/terraform/aws-ecs-alb}"
TFVARS_FILE="${TFVARS_FILE:-${TF_DIR}/terraform.tfvars}"
ECS_CLUSTER="${ECS_CLUSTER:-${PROJECT_NAME}-${ENVIRONMENT}-cluster}"
ECS_SERVICE_BACKEND="${ECS_SERVICE_BACKEND:-${PROJECT_NAME}-${ENVIRONMENT}-backend-svc}"
ECS_SERVICE_FRONTEND="${ECS_SERVICE_FRONTEND:-${PROJECT_NAME}-${ENVIRONMENT}-frontend-svc}"
DEPLOY_FRONTEND_ECS="${DEPLOY_FRONTEND_ECS:-true}"
BUILD_FRONTEND_IMAGE="${BUILD_FRONTEND_IMAGE:-$DEPLOY_FRONTEND_ECS}"

IMAGE_TAG="${IMAGE_TAG:-staging-$(date +%Y%m%d%H%M%S)}"
ENABLE_MORADOR_MODULE="${ENABLE_MORADOR_MODULE:-true}"

VITE_API_URL="${VITE_API_URL:-https://api.techuser.com.br}"
VITE_ENABLE_MORADOR_PORTAL="${VITE_ENABLE_MORADOR_PORTAL:-true}"
VITE_ENABLE_MORADOR_MODULE="${VITE_ENABLE_MORADOR_MODULE:-true}"
VITE_ENABLE_THEME_TOGGLE="${VITE_ENABLE_THEME_TOGGLE:-true}"
VITE_ENABLE_ESTOQUE_MODULE="${VITE_ENABLE_ESTOQUE_MODULE:-true}"
VITE_ENABLE_CAMERA_MODULE="${VITE_ENABLE_CAMERA_MODULE:-false}"
VITE_WHATSAPP_GRUPO_MORADORES="${VITE_WHATSAPP_GRUPO_MORADORES:-https://chat.whatsapp.com/}"
VITE_WHATSAPP_CASA_PLAN="${VITE_WHATSAPP_CASA_PLAN:-https://wa.me/5511000000000}"
VITE_WEATHER_LAT="${VITE_WEATHER_LAT:--23.5425}"
VITE_WEATHER_LON="${VITE_WEATHER_LON:--46.3108}"
VITE_WEATHER_LOCATION_LABEL="${VITE_WEATHER_LOCATION_LABEL:-Suzano/SP}"

ADMIN_EMAIL="${ADMIN_EMAIL:-admin@condo.com}"
ADMIN_PASSWORD="${ADMIN_PASSWORD:-Admin@12345678}"
TENANT_ID="${TENANT_ID:-tenant-default}"
RUN_ADMIN_SEED="${RUN_ADMIN_SEED:-true}"
RUN_DEMO_ACCESS_SEED="${RUN_DEMO_ACCESS_SEED:-true}"
RUN_TERRAFORM="${RUN_TERRAFORM:-true}"
RUN_SMOKE_TEST="${RUN_SMOKE_TEST:-true}"
LOGIN_PORTAL="${LOGIN_PORTAL:-ADMIN}"
LOGIN_ENDPOINT="${LOGIN_ENDPOINT:-${VITE_API_URL}/auth/login}"
HEALTH_ENDPOINT="${HEALTH_ENDPOINT:-${VITE_API_URL}/health}"

DEMO_MORADOR_EMAIL="${DEMO_MORADOR_EMAIL:-marina.moradora@condo.com}"
DEMO_MORADOR_PASSWORD="${DEMO_MORADOR_PASSWORD:-Morador@123}"
DEMO_ZELADOR_PASSWORD="${DEMO_ZELADOR_PASSWORD:-Zelador@123}"

require_cmd() {
  command -v "$1" >/dev/null 2>&1 || {
    echo "Erro: comando obrigatorio nao encontrado: $1" >&2
    exit 1
  }
}

for cmd in aws jq awk grep curl docker; do
  require_cmd "$cmd"
done

if [ "$RUN_TERRAFORM" = "true" ]; then
  require_cmd terraform
fi

AWS_ACCOUNT_ID="${AWS_ACCOUNT_ID:-$(aws sts get-caller-identity --query Account --output text)}"
if [ -z "$AWS_ACCOUNT_ID" ] || [ "$AWS_ACCOUNT_ID" = "None" ]; then
  echo "Erro: nao foi possivel obter AWS_ACCOUNT_ID via STS." >&2
  exit 1
fi

echo "== Deploy staging end-to-end =="
echo "AWS_REGION=$AWS_REGION"
echo "AWS_ACCOUNT_ID=$AWS_ACCOUNT_ID"
echo "PROJECT_NAME=$PROJECT_NAME"
echo "IMAGE_TAG=$IMAGE_TAG"
echo "TFVARS_FILE=$TFVARS_FILE"
echo

echo "== 1) build/push ECR =="
build_out="$(
  AWS_REGION="$AWS_REGION" \
  AWS_ACCOUNT_ID="$AWS_ACCOUNT_ID" \
  PROJECT_NAME="$PROJECT_NAME" \
  IMAGE_TAG="$IMAGE_TAG" \
  VITE_API_URL="$VITE_API_URL" \
  VITE_ENABLE_MORADOR_PORTAL="$VITE_ENABLE_MORADOR_PORTAL" \
  VITE_ENABLE_MORADOR_MODULE="$VITE_ENABLE_MORADOR_MODULE" \
  VITE_ENABLE_THEME_TOGGLE="$VITE_ENABLE_THEME_TOGGLE" \
  VITE_ENABLE_ESTOQUE_MODULE="$VITE_ENABLE_ESTOQUE_MODULE" \
  VITE_ENABLE_CAMERA_MODULE="$VITE_ENABLE_CAMERA_MODULE" \
  VITE_WHATSAPP_GRUPO_MORADORES="$VITE_WHATSAPP_GRUPO_MORADORES" \
  VITE_WHATSAPP_CASA_PLAN="$VITE_WHATSAPP_CASA_PLAN" \
  VITE_WEATHER_LAT="$VITE_WEATHER_LAT" \
  VITE_WEATHER_LON="$VITE_WEATHER_LON" \
  VITE_WEATHER_LOCATION_LABEL="$VITE_WEATHER_LOCATION_LABEL" \
  BUILD_FRONTEND_IMAGE="$BUILD_FRONTEND_IMAGE" \
  ./scripts/aws/build-and-push-ecr.sh
)"
echo "$build_out"

BACKEND_IMAGE="$(awk -F= '/^BACKEND_IMAGE=/{print $2}' <<<"$build_out")"
FRONTEND_IMAGE="$(awk -F= '/^FRONTEND_IMAGE=/{print $2}' <<<"$build_out")"

if [ -z "$BACKEND_IMAGE" ]; then
  echo "Erro: falha ao capturar BACKEND_IMAGE do build." >&2
  exit 1
fi
if [ "$DEPLOY_FRONTEND_ECS" = "true" ] && [ -z "$FRONTEND_IMAGE" ]; then
  echo "Erro: falha ao capturar FRONTEND_IMAGE do build com DEPLOY_FRONTEND_ECS=true." >&2
  exit 1
fi

echo "== 2) sync terraform.tfvars =="
AWS_REGION="$AWS_REGION" \
PROJECT_NAME="$PROJECT_NAME" \
TFVARS_FILE="$TFVARS_FILE" \
SYNC_FRONTEND_IMAGE="$DEPLOY_FRONTEND_ECS" \
./scripts/aws/sync-ecs-image-tfvars.sh

echo "== 3) terraform apply =="
if [ "$RUN_TERRAFORM" = "true" ]; then
  (
    cd "$TF_DIR"
    terraform init
    terraform plan
    terraform apply -auto-approve
  )
else
  echo "[skip] RUN_TERRAFORM=false"
fi

echo "== 4) deploy ECS services =="
AWS_REGION="$AWS_REGION" \
ECS_CLUSTER="$ECS_CLUSTER" \
ECS_SERVICE_BACKEND="$ECS_SERVICE_BACKEND" \
ECS_SERVICE_FRONTEND="$ECS_SERVICE_FRONTEND" \
BACKEND_IMAGE="$BACKEND_IMAGE" \
FRONTEND_IMAGE="$FRONTEND_IMAGE" \
ENABLE_MORADOR_MODULE="$ENABLE_MORADOR_MODULE" \
DEPLOY_FRONTEND_ECS="$DEPLOY_FRONTEND_ECS" \
./scripts/aws/deploy-ecs-services.sh

echo "== 5) migrations backend =="
AWS_REGION="$AWS_REGION" \
ECS_CLUSTER="$ECS_CLUSTER" \
ECS_SERVICE_BACKEND="$ECS_SERVICE_BACKEND" \
BACKEND_IMAGE="$BACKEND_IMAGE" \
./scripts/aws/run-backend-migrations.sh

if [ "$RUN_ADMIN_SEED" = "true" ]; then
  echo "== 6) seed/upsert admin =="
  AWS_REGION="$AWS_REGION" \
  ECS_CLUSTER="$ECS_CLUSTER" \
  ECS_SERVICE_BACKEND="$ECS_SERVICE_BACKEND" \
  ADMIN_EMAIL="$ADMIN_EMAIL" \
  ADMIN_PASSWORD="$ADMIN_PASSWORD" \
  TENANT_ID="$TENANT_ID" \
  ./scripts/aws/seed-admin-user.sh
else
  echo "[skip] RUN_ADMIN_SEED=false"
fi

if [ "$RUN_DEMO_ACCESS_SEED" = "true" ]; then
  echo "== 7) seed de acessos demo =="
  AWS_REGION="$AWS_REGION" \
  ECS_CLUSTER="$ECS_CLUSTER" \
  ECS_SERVICE_BACKEND="$ECS_SERVICE_BACKEND" \
  TENANT_ID="$TENANT_ID" \
  DEMO_MORADOR_EMAIL="$DEMO_MORADOR_EMAIL" \
  DEMO_MORADOR_PASSWORD="$DEMO_MORADOR_PASSWORD" \
  DEMO_ZELADOR_PASSWORD="$DEMO_ZELADOR_PASSWORD" \
  ./scripts/aws/seed-demo-access.sh
else
  echo "[skip] RUN_DEMO_ACCESS_SEED=false"
fi

if [ "$RUN_SMOKE_TEST" = "true" ]; then
  echo "== 8) smoke test health =="
  health_http="$(curl -sS -o /tmp/health.out -w "%{http_code}" "$HEALTH_ENDPOINT" || true)"
  cat /tmp/health.out || true
  echo
  if [ "$health_http" != "200" ]; then
    echo "Erro: healthcheck falhou (HTTP $health_http)." >&2
    exit 1
  fi

  echo "== 9) smoke test login admin =="
  login_payload="$(jq -nc \
    --arg email "$ADMIN_EMAIL" \
    --arg password "$ADMIN_PASSWORD" \
    --arg portal "$LOGIN_PORTAL" \
    '{email:$email,password:$password,portal:$portal}')"
  login_http="$(curl -sS -o /tmp/login.out -w "%{http_code}" \
    -H "Content-Type: application/json" \
    -d "$login_payload" \
    "$LOGIN_ENDPOINT" || true)"
  cat /tmp/login.out || true
  echo
  if [ "$login_http" != "200" ]; then
    echo "Erro: login admin falhou (HTTP $login_http)." >&2
    exit 1
  fi
else
  echo "[skip] RUN_SMOKE_TEST=false"
fi

echo
echo "[OK] deploy staging concluido com sucesso."
echo "BACKEND_IMAGE=$BACKEND_IMAGE"
if [ "$DEPLOY_FRONTEND_ECS" = "true" ]; then
  echo "FRONTEND_IMAGE=$FRONTEND_IMAGE"
fi

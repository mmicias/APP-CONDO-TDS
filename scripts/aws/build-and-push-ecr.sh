#!/usr/bin/env bash
set -euo pipefail

: "${AWS_REGION:?AWS_REGION is required}"
: "${AWS_ACCOUNT_ID:?AWS_ACCOUNT_ID is required}"
: "${PROJECT_NAME:?PROJECT_NAME is required}"
: "${IMAGE_TAG:?IMAGE_TAG is required}"
VITE_ENABLE_MORADOR_PORTAL="${VITE_ENABLE_MORADOR_PORTAL:-true}"
VITE_ENABLE_MORADOR_MODULE="${VITE_ENABLE_MORADOR_MODULE:-true}"
VITE_ENABLE_THEME_TOGGLE="${VITE_ENABLE_THEME_TOGGLE:-true}"
VITE_ENABLE_ESTOQUE_MODULE="${VITE_ENABLE_ESTOQUE_MODULE:-true}"
VITE_ENABLE_CAMERA_MODULE="${VITE_ENABLE_CAMERA_MODULE:-false}"
VITE_WHATSAPP_GRUPO_MORADORES="${VITE_WHATSAPP_GRUPO_MORADORES:-}"
VITE_WHATSAPP_CASA_PLAN="${VITE_WHATSAPP_CASA_PLAN:-}"
VITE_WEATHER_LAT="${VITE_WEATHER_LAT:--23.5425}"
VITE_WEATHER_LON="${VITE_WEATHER_LON:--46.3108}"
VITE_WEATHER_LOCATION_LABEL="${VITE_WEATHER_LOCATION_LABEL:-Suzano/SP}"
BUILD_BACKEND_IMAGE="${BUILD_BACKEND_IMAGE:-true}"
BUILD_FRONTEND_IMAGE="${BUILD_FRONTEND_IMAGE:-true}"

if [ "$BUILD_FRONTEND_IMAGE" = "true" ]; then
  : "${VITE_API_URL:?VITE_API_URL is required when BUILD_FRONTEND_IMAGE=true}"
fi

if [ "$IMAGE_TAG" = "None" ] || [ -z "${IMAGE_TAG// }" ]; then
  echo "Erro: IMAGE_TAG invalido (None/vazio)." >&2
  exit 1
fi

BACKEND_REPO_NAME="${PROJECT_NAME}/backend"
FRONTEND_REPO_NAME="${PROJECT_NAME}/frontend"
BACKEND_IMAGE="${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/${BACKEND_REPO_NAME}:${IMAGE_TAG}"
FRONTEND_IMAGE="${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/${FRONTEND_REPO_NAME}:${IMAGE_TAG}"

ensure_repo() {
  local repo_name="$1"
  if ! aws ecr describe-repositories --repository-names "$repo_name" --region "$AWS_REGION" >/dev/null 2>&1; then
    aws ecr create-repository \
      --repository-name "$repo_name" \
      --image-scanning-configuration scanOnPush=true \
      --image-tag-mutability IMMUTABLE \
      --region "$AWS_REGION" >/dev/null
  fi
}

echo "[aws] garantindo repositorios ECR"
if [ "$BUILD_BACKEND_IMAGE" = "true" ]; then
  ensure_repo "$BACKEND_REPO_NAME"
fi
if [ "$BUILD_FRONTEND_IMAGE" = "true" ]; then
  ensure_repo "$FRONTEND_REPO_NAME"
fi

echo "[aws] login no ECR"
aws ecr get-login-password --region "$AWS_REGION" | \
  docker login --username AWS --password-stdin "${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com"

if [ "$BUILD_BACKEND_IMAGE" = "true" ]; then
  echo "[docker] build/push backend: ${BACKEND_IMAGE}"
  docker build -t "$BACKEND_IMAGE" ./backend
  docker push "$BACKEND_IMAGE"
  echo "BACKEND_IMAGE=${BACKEND_IMAGE}"
else
  echo "[skip] BUILD_BACKEND_IMAGE=false"
fi

if [ "$BUILD_FRONTEND_IMAGE" = "true" ]; then
  echo "[docker] build/push frontend: ${FRONTEND_IMAGE}"
  docker build \
    --build-arg "VITE_API_URL=${VITE_API_URL}" \
    --build-arg "VITE_ENABLE_MORADOR_PORTAL=${VITE_ENABLE_MORADOR_PORTAL}" \
    --build-arg "VITE_ENABLE_MORADOR_MODULE=${VITE_ENABLE_MORADOR_MODULE}" \
    --build-arg "VITE_ENABLE_THEME_TOGGLE=${VITE_ENABLE_THEME_TOGGLE}" \
    --build-arg "VITE_ENABLE_ESTOQUE_MODULE=${VITE_ENABLE_ESTOQUE_MODULE}" \
    --build-arg "VITE_ENABLE_CAMERA_MODULE=${VITE_ENABLE_CAMERA_MODULE}" \
    --build-arg "VITE_WHATSAPP_GRUPO_MORADORES=${VITE_WHATSAPP_GRUPO_MORADORES}" \
    --build-arg "VITE_WHATSAPP_CASA_PLAN=${VITE_WHATSAPP_CASA_PLAN}" \
    --build-arg "VITE_WEATHER_LAT=${VITE_WEATHER_LAT}" \
    --build-arg "VITE_WEATHER_LON=${VITE_WEATHER_LON}" \
    --build-arg "VITE_WEATHER_LOCATION_LABEL=${VITE_WEATHER_LOCATION_LABEL}" \
    -t "$FRONTEND_IMAGE" \
    ./frontend
  docker push "$FRONTEND_IMAGE"
  echo "FRONTEND_IMAGE=${FRONTEND_IMAGE}"
else
  echo "[skip] BUILD_FRONTEND_IMAGE=false"
fi

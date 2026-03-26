#!/usr/bin/env bash
set -euo pipefail

# Sincroniza backend_container_image/frontend_container_image no terraform.tfvars
# usando a tag mais recente publicada no ECR.

AWS_REGION="${AWS_REGION:-us-east-1}"
PROJECT_NAME="${PROJECT_NAME:-app-condo-darly}"
TFVARS_FILE="${TFVARS_FILE:-infra/terraform/aws-ecs-alb/terraform.tfvars}"
SYNC_FRONTEND_IMAGE="${SYNC_FRONTEND_IMAGE:-true}"

require_cmd() {
  command -v "$1" >/dev/null 2>&1 || {
    echo "Erro: comando obrigatorio nao encontrado: $1" >&2
    exit 1
  }
}

for cmd in aws awk sed grep cp mktemp mv; do
  require_cmd "$cmd"
done

if [ ! -f "$TFVARS_FILE" ]; then
  echo "Erro: arquivo nao encontrado: $TFVARS_FILE" >&2
  exit 1
fi

ACCOUNT_ID="$(aws sts get-caller-identity --query Account --output text)"
if [ -z "$ACCOUNT_ID" ] || [ "$ACCOUNT_ID" = "None" ]; then
  echo "Erro: nao foi possivel obter ACCOUNT_ID via STS." >&2
  exit 1
fi

latest_tag() {
  local repo_name="$1"
  aws ecr describe-images \
    --region "$AWS_REGION" \
    --repository-name "$repo_name" \
    --query "sort_by(imageDetails[?imageTags!=null], &imagePushedAt)[-1].imageTags[0]" \
    --output text
}

BACKEND_TAG="$(latest_tag "${PROJECT_NAME}/backend")"
FRONTEND_TAG=""
if [ "$SYNC_FRONTEND_IMAGE" = "true" ]; then
  FRONTEND_TAG="$(latest_tag "${PROJECT_NAME}/frontend")"
fi

if [ -z "$BACKEND_TAG" ] || [ "$BACKEND_TAG" = "None" ]; then
  echo "Erro: nenhuma tag valida encontrada no ECR para ${PROJECT_NAME}/backend." >&2
  exit 1
fi

if [ "$SYNC_FRONTEND_IMAGE" = "true" ] && { [ -z "$FRONTEND_TAG" ] || [ "$FRONTEND_TAG" = "None" ]; }; then
  echo "Erro: nenhuma tag valida encontrada no ECR para ${PROJECT_NAME}/frontend." >&2
  exit 1
fi

BACKEND_IMAGE="${ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/${PROJECT_NAME}/backend:${BACKEND_TAG}"
FRONTEND_IMAGE="${ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/${PROJECT_NAME}/frontend:${FRONTEND_TAG}"

tmp_file="$(mktemp)"
trap 'rm -f "$tmp_file"' EXIT

awk -v b="$BACKEND_IMAGE" -v f="$FRONTEND_IMAGE" -v sync_frontend="$SYNC_FRONTEND_IMAGE" '
BEGIN { seen_backend=0; seen_frontend=0 }
/^backend_container_image[[:space:]]*=/ {
  print "backend_container_image  = \"" b "\""
  seen_backend=1
  next
}
/^frontend_container_image[[:space:]]*=/ {
  if (sync_frontend == "true") {
    print "frontend_container_image = \"" f "\""
  } else {
    print
  }
  seen_frontend=1
  next
}
{ print }
END {
  if (!seen_backend) print "backend_container_image  = \"" b "\""
  if (sync_frontend == "true" && !seen_frontend) print "frontend_container_image = \"" f "\""
}
' "$TFVARS_FILE" > "$tmp_file"

cp "$TFVARS_FILE" "${TFVARS_FILE}.bak.$(date +%Y%m%d%H%M%S)"
mv "$tmp_file" "$TFVARS_FILE"

echo "[OK] tfvars atualizado: $TFVARS_FILE"
echo "[OK] backend_container_image  = \"$BACKEND_IMAGE\""
if [ "$SYNC_FRONTEND_IMAGE" = "true" ]; then
  echo "[OK] frontend_container_image = \"$FRONTEND_IMAGE\""
else
  echo "[skip] SYNC_FRONTEND_IMAGE=false"
fi

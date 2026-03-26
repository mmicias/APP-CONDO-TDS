#!/usr/bin/env bash
set -euo pipefail

: "${AWS_REGION:?AWS_REGION is required}"
: "${ECS_CLUSTER:?ECS_CLUSTER is required}"
: "${ECS_SERVICE_BACKEND:?ECS_SERVICE_BACKEND is required}"
: "${BACKEND_IMAGE:?BACKEND_IMAGE is required}"

ENABLE_MORADOR_MODULE="${ENABLE_MORADOR_MODULE:-true}"
DEPLOY_FRONTEND_ECS="${DEPLOY_FRONTEND_ECS:-true}"

if [ "$DEPLOY_FRONTEND_ECS" = "true" ]; then
  : "${ECS_SERVICE_FRONTEND:?ECS_SERVICE_FRONTEND is required when DEPLOY_FRONTEND_ECS=true}"
  : "${FRONTEND_IMAGE:?FRONTEND_IMAGE is required when DEPLOY_FRONTEND_ECS=true}"
fi

ensure_cmd() {
  local cmd="$1"
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "Erro: comando obrigatorio nao encontrado: $cmd" >&2
    exit 1
  fi
}

validate_image_ref() {
  local image_ref="$1"
  local label="$2"

  if [ -z "$image_ref" ]; then
    echo "Erro: ${label} vazio." >&2
    exit 1
  fi

  if [[ "$image_ref" =~ [[:space:]] ]]; then
    echo "Erro: ${label} invalido (contem espacos): ${image_ref}" >&2
    exit 1
  fi

  if [[ "$image_ref" == *":" ]] || [[ "$image_ref" == *":None" ]]; then
    echo "Erro: ${label} invalido (tag ausente ou None): ${image_ref}" >&2
    exit 1
  fi
}

register_from_service() {
  local service_name="$1"
  local container_name="$2"
  local new_image="$3"
  local out_file="$4"

  local task_def_arn
  task_def_arn=$(aws ecs describe-services \
    --cluster "$ECS_CLUSTER" \
    --services "$service_name" \
    --query 'services[0].taskDefinition' \
    --output text \
    --region "$AWS_REGION")

  aws ecs describe-task-definition \
    --task-definition "$task_def_arn" \
    --query 'taskDefinition' \
    --output json \
    --region "$AWS_REGION" > "$out_file"

  jq --arg container "$container_name" --arg image "$new_image" '
    .containerDefinitions |= map(if .name == $container then .image = $image else . end)
    | del(
        .taskDefinitionArn,
        .revision,
        .status,
        .requiresAttributes,
        .compatibilities,
        .registeredAt,
        .registeredBy
      )
  ' "$out_file" > "${out_file}.next"

  mv "${out_file}.next" "$out_file"
}

ensure_cmd aws
ensure_cmd jq
validate_image_ref "$BACKEND_IMAGE" "BACKEND_IMAGE"
if [ "$DEPLOY_FRONTEND_ECS" = "true" ]; then
  validate_image_ref "$FRONTEND_IMAGE" "FRONTEND_IMAGE"
fi

tmp_backend="$(mktemp)"
tmp_frontend=""
if [ "$DEPLOY_FRONTEND_ECS" = "true" ]; then
  tmp_frontend="$(mktemp)"
  trap 'rm -f "$tmp_backend" "$tmp_frontend"' EXIT
else
  trap 'rm -f "$tmp_backend"' EXIT
fi

echo "[ecs] gerando nova task definition do backend"
register_from_service "$ECS_SERVICE_BACKEND" "backend" "$BACKEND_IMAGE" "$tmp_backend"

# Atualiza/insere ENABLE_MORADOR_MODULE na task definition backend
jq --arg value "$ENABLE_MORADOR_MODULE" '
  .containerDefinitions |= map(
    if .name == "backend" then
      .environment = (
        ((.environment // [])
          | map(select(.name != "ENABLE_MORADOR_MODULE")))
        + [{"name":"ENABLE_MORADOR_MODULE","value":$value}]
      )
    else . end
  )
' "$tmp_backend" > "${tmp_backend}.next"
mv "${tmp_backend}.next" "$tmp_backend"

BACKEND_TASK_DEF_ARN=$(aws ecs register-task-definition \
  --cli-input-json "file://${tmp_backend}" \
  --query 'taskDefinition.taskDefinitionArn' \
  --output text \
  --region "$AWS_REGION")

FRONTEND_TASK_DEF_ARN=""
if [ "$DEPLOY_FRONTEND_ECS" = "true" ]; then
  echo "[ecs] gerando nova task definition do frontend"
  register_from_service "$ECS_SERVICE_FRONTEND" "frontend" "$FRONTEND_IMAGE" "$tmp_frontend"

  FRONTEND_TASK_DEF_ARN=$(aws ecs register-task-definition \
    --cli-input-json "file://${tmp_frontend}" \
    --query 'taskDefinition.taskDefinitionArn' \
    --output text \
    --region "$AWS_REGION")
fi

echo "[ecs] atualizando services"
aws ecs update-service \
  --cluster "$ECS_CLUSTER" \
  --service "$ECS_SERVICE_BACKEND" \
  --task-definition "$BACKEND_TASK_DEF_ARN" \
  --force-new-deployment \
  --region "$AWS_REGION" >/dev/null

if [ "$DEPLOY_FRONTEND_ECS" = "true" ]; then
  aws ecs update-service \
    --cluster "$ECS_CLUSTER" \
    --service "$ECS_SERVICE_FRONTEND" \
    --task-definition "$FRONTEND_TASK_DEF_ARN" \
    --force-new-deployment \
    --region "$AWS_REGION" >/dev/null
fi

echo "[ecs] aguardando estabilizacao"
if [ "$DEPLOY_FRONTEND_ECS" = "true" ]; then
  aws ecs wait services-stable \
    --cluster "$ECS_CLUSTER" \
    --services "$ECS_SERVICE_BACKEND" "$ECS_SERVICE_FRONTEND" \
    --region "$AWS_REGION"
else
  aws ecs wait services-stable \
    --cluster "$ECS_CLUSTER" \
    --services "$ECS_SERVICE_BACKEND" \
    --region "$AWS_REGION"
fi

echo "BACKEND_TASK_DEF_ARN=${BACKEND_TASK_DEF_ARN}"
if [ "$DEPLOY_FRONTEND_ECS" = "true" ]; then
  echo "FRONTEND_TASK_DEF_ARN=${FRONTEND_TASK_DEF_ARN}"
fi

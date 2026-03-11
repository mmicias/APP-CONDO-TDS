#!/usr/bin/env bash
set -euo pipefail

AWS_REGION="${AWS_REGION:-us-east-1}"
PROJECT_NAME="${PROJECT_NAME:-app-condo-darly}"
ENVIRONMENT="${ENVIRONMENT:-staging}"
ECS_CLUSTER="${ECS_CLUSTER:-${PROJECT_NAME}-${ENVIRONMENT}-cluster}"
ECS_SERVICE_BACKEND="${ECS_SERVICE_BACKEND:-${PROJECT_NAME}-${ENVIRONMENT}-backend-svc}"
ECS_SERVICE_FRONTEND="${ECS_SERVICE_FRONTEND:-${PROJECT_NAME}-${ENVIRONMENT}-frontend-svc}"
MANAGE_ECS_FRONTEND="${MANAGE_ECS_FRONTEND:-false}"
RDS_INSTANCE_ID="${RDS_INSTANCE_ID:-${PROJECT_NAME}-${ENVIRONMENT}-postgres}"
STOP_RDS="${STOP_RDS:-true}"
WAIT_ECS="${WAIT_ECS:-true}"
SSM_OPS_PREFIX="${SSM_OPS_PREFIX:-/${PROJECT_NAME}/${ENVIRONMENT}/ops}"

require_cmd() {
  command -v "$1" >/dev/null 2>&1 || {
    echo "Erro: comando obrigatório não encontrado: $1" >&2
    exit 1
  }
}

for cmd in aws jq; do
  require_cmd "$cmd"
done

save_ssm_value() {
  local name="$1"
  local value="$2"
  aws ssm put-parameter \
    --region "$AWS_REGION" \
    --name "${SSM_OPS_PREFIX}/${name}" \
    --type String \
    --value "$value" \
    --overwrite >/dev/null
}

get_desired_count() {
  local service_name="$1"
  aws ecs describe-services \
    --region "$AWS_REGION" \
    --cluster "$ECS_CLUSTER" \
    --services "$service_name" \
    --query 'services[0].desiredCount' \
    --output text
}

echo "== Suspend staging =="
echo "AWS_REGION=$AWS_REGION"
echo "ECS_CLUSTER=$ECS_CLUSTER"
echo "ECS_SERVICE_BACKEND=$ECS_SERVICE_BACKEND"
echo "ECS_SERVICE_FRONTEND=$ECS_SERVICE_FRONTEND"
echo "MANAGE_ECS_FRONTEND=$MANAGE_ECS_FRONTEND"
echo "RDS_INSTANCE_ID=$RDS_INSTANCE_ID"
echo

backend_desired="$(get_desired_count "$ECS_SERVICE_BACKEND")"
echo "[INFO] desired atual backend: $backend_desired"
save_ssm_value "backend_desired_count" "$backend_desired"
if [ "$MANAGE_ECS_FRONTEND" = "true" ]; then
  frontend_desired="$(get_desired_count "$ECS_SERVICE_FRONTEND")"
  echo "[INFO] desired atual frontend: $frontend_desired"
  save_ssm_value "frontend_desired_count" "$frontend_desired"
fi
echo "[OK] desired counts salvos em ${SSM_OPS_PREFIX}/"

aws ecs update-service \
  --region "$AWS_REGION" \
  --cluster "$ECS_CLUSTER" \
  --service "$ECS_SERVICE_BACKEND" \
  --desired-count 0 >/dev/null

if [ "$MANAGE_ECS_FRONTEND" = "true" ]; then
  aws ecs update-service \
    --region "$AWS_REGION" \
    --cluster "$ECS_CLUSTER" \
    --service "$ECS_SERVICE_FRONTEND" \
    --desired-count 0 >/dev/null
fi

echo "[OK] ECS escalado para 0."

if [ "$WAIT_ECS" = "true" ]; then
  if [ "$MANAGE_ECS_FRONTEND" = "true" ]; then
    aws ecs wait services-stable \
      --region "$AWS_REGION" \
      --cluster "$ECS_CLUSTER" \
      --services "$ECS_SERVICE_BACKEND" "$ECS_SERVICE_FRONTEND"
  else
    aws ecs wait services-stable \
      --region "$AWS_REGION" \
      --cluster "$ECS_CLUSTER" \
      --services "$ECS_SERVICE_BACKEND"
  fi
  echo "[OK] ECS estabilizado."
fi

if [ "$STOP_RDS" = "true" ]; then
  rds_status="$(aws rds describe-db-instances \
    --region "$AWS_REGION" \
    --db-instance-identifier "$RDS_INSTANCE_ID" \
    --query 'DBInstances[0].DBInstanceStatus' \
    --output text 2>/dev/null || true)"

  if [ -z "$rds_status" ] || [ "$rds_status" = "None" ]; then
    echo "[WARN] Instância RDS não encontrada: $RDS_INSTANCE_ID"
  elif [ "$rds_status" = "stopped" ] || [ "$rds_status" = "stopping" ]; then
    echo "[INFO] RDS já está em estado $rds_status."
  else
    aws rds stop-db-instance \
      --region "$AWS_REGION" \
      --db-instance-identifier "$RDS_INSTANCE_ID" >/dev/null
    echo "[OK] Solicitação de parada enviada ao RDS."
  fi
else
  echo "[skip] STOP_RDS=false"
fi

echo
echo "[OK] Suspensão de staging concluída."
echo "Observação: ALB, NAT Gateway, IP público e outros recursos de rede continuam gerando custo."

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
START_RDS="${START_RDS:-true}"
WAIT_RDS="${WAIT_RDS:-true}"
WAIT_ECS="${WAIT_ECS:-true}"
SSM_OPS_PREFIX="${SSM_OPS_PREFIX:-/${PROJECT_NAME}/${ENVIRONMENT}/ops}"
DEFAULT_BACKEND_DESIRED="${DEFAULT_BACKEND_DESIRED:-1}"
DEFAULT_FRONTEND_DESIRED="${DEFAULT_FRONTEND_DESIRED:-1}"

require_cmd() {
  command -v "$1" >/dev/null 2>&1 || {
    echo "Erro: comando obrigatório não encontrado: $1" >&2
    exit 1
  }
}

for cmd in aws; do
  require_cmd "$cmd"
done

read_ssm_value() {
  local name="$1"
  local default_value="$2"
  aws ssm get-parameter \
    --region "$AWS_REGION" \
    --name "${SSM_OPS_PREFIX}/${name}" \
    --query 'Parameter.Value' \
    --output text 2>/dev/null || echo "$default_value"
}

echo "== Resume staging =="
echo "AWS_REGION=$AWS_REGION"
echo "ECS_CLUSTER=$ECS_CLUSTER"
echo "ECS_SERVICE_BACKEND=$ECS_SERVICE_BACKEND"
echo "ECS_SERVICE_FRONTEND=$ECS_SERVICE_FRONTEND"
echo "MANAGE_ECS_FRONTEND=$MANAGE_ECS_FRONTEND"
echo "RDS_INSTANCE_ID=$RDS_INSTANCE_ID"
echo

if [ "$START_RDS" = "true" ]; then
  rds_status="$(aws rds describe-db-instances \
    --region "$AWS_REGION" \
    --db-instance-identifier "$RDS_INSTANCE_ID" \
    --query 'DBInstances[0].DBInstanceStatus' \
    --output text 2>/dev/null || true)"

  if [ -z "$rds_status" ] || [ "$rds_status" = "None" ]; then
    echo "[WARN] Instância RDS não encontrada: $RDS_INSTANCE_ID"
  elif [ "$rds_status" = "available" ] || [ "$rds_status" = "starting" ]; then
    echo "[INFO] RDS já está em estado $rds_status."
  else
    aws rds start-db-instance \
      --region "$AWS_REGION" \
      --db-instance-identifier "$RDS_INSTANCE_ID" >/dev/null
    echo "[OK] Solicitação de inicialização enviada ao RDS."
  fi

  if [ "$WAIT_RDS" = "true" ] && [ -n "$rds_status" ] && [ "$rds_status" != "None" ]; then
    aws rds wait db-instance-available \
      --region "$AWS_REGION" \
      --db-instance-identifier "$RDS_INSTANCE_ID"
    echo "[OK] RDS disponível."
  fi
else
  echo "[skip] START_RDS=false"
fi

backend_desired="$(read_ssm_value "backend_desired_count" "$DEFAULT_BACKEND_DESIRED")"
echo "[INFO] restaurando backend desired=$backend_desired"
aws ecs update-service \
  --region "$AWS_REGION" \
  --cluster "$ECS_CLUSTER" \
  --service "$ECS_SERVICE_BACKEND" \
  --desired-count "$backend_desired" >/dev/null

if [ "$MANAGE_ECS_FRONTEND" = "true" ]; then
  frontend_desired="$(read_ssm_value "frontend_desired_count" "$DEFAULT_FRONTEND_DESIRED")"
  echo "[INFO] restaurando frontend desired=$frontend_desired"
  aws ecs update-service \
    --region "$AWS_REGION" \
    --cluster "$ECS_CLUSTER" \
    --service "$ECS_SERVICE_FRONTEND" \
    --desired-count "$frontend_desired" >/dev/null
fi

echo "[OK] ECS desired count restaurado."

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

echo
echo "[OK] Retomada de staging concluída."

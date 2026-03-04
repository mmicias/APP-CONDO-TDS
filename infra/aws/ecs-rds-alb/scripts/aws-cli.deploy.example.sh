#!/usr/bin/env bash
set -euo pipefail

# =========================
# AWS CLI Deploy Example
# ECS + ALB unico + RDS + SSM
# =========================

AWS_REGION="sa-east-1"
ENV="staging"
APP="app-condo-darly"

VPC_ID="vpc-xxxxxxxx"
SUBNET_1="subnet-aaaaaaa"
SUBNET_2="subnet-bbbbbbb"

SG_ECS_FRONTEND="sg-ecs-frontend"
SG_ECS_BACKEND="sg-ecs-backend"

API_HOST="api.seudominio.com"
LISTENER_HTTPS_ARN="arn:aws:elasticloadbalancing:${AWS_REGION}:123456789012:listener/app/alb-main/xxx/111"

ECS_CLUSTER="${APP}-${ENV}-cluster"
ECS_SERVICE_BACKEND="${APP}-${ENV}-backend-svc"
ECS_SERVICE_FRONTEND="${APP}-${ENV}-frontend-svc"

# 1) Criar target groups
TG_BACKEND_ARN=$(aws elbv2 create-target-group \
  --name "${APP}-${ENV}-tg-back" \
  --protocol HTTP --port 3001 \
  --target-type ip \
  --vpc-id "${VPC_ID}" \
  --health-check-path "/health" \
  --health-check-protocol HTTP \
  --query 'TargetGroups[0].TargetGroupArn' --output text \
  --region "${AWS_REGION}" 2>/dev/null || true)

if [[ -z "${TG_BACKEND_ARN}" ]]; then
  TG_BACKEND_ARN=$(aws elbv2 describe-target-groups \
    --names "${APP}-${ENV}-tg-back" \
    --query 'TargetGroups[0].TargetGroupArn' --output text \
    --region "${AWS_REGION}")
fi

TG_FRONTEND_ARN=$(aws elbv2 create-target-group \
  --name "${APP}-${ENV}-tg-front" \
  --protocol HTTP --port 80 \
  --target-type ip \
  --vpc-id "${VPC_ID}" \
  --health-check-path "/health" \
  --health-check-protocol HTTP \
  --query 'TargetGroups[0].TargetGroupArn' --output text \
  --region "${AWS_REGION}" 2>/dev/null || true)

if [[ -z "${TG_FRONTEND_ARN}" ]]; then
  TG_FRONTEND_ARN=$(aws elbv2 describe-target-groups \
    --names "${APP}-${ENV}-tg-front" \
    --query 'TargetGroups[0].TargetGroupArn' --output text \
    --region "${AWS_REGION}")
fi

# 2) Listener HTTPS: default frontend + regra host api -> backend
aws elbv2 modify-listener \
  --listener-arn "${LISTENER_HTTPS_ARN}" \
  --default-actions "Type=forward,TargetGroupArn=${TG_FRONTEND_ARN}" \
  --region "${AWS_REGION}"

aws elbv2 create-rule \
  --listener-arn "${LISTENER_HTTPS_ARN}" \
  --priority 10 \
  --conditions "Field=host-header,HostHeaderConfig={Values=[${API_HOST}]}" \
  --actions "Type=forward,TargetGroupArn=${TG_BACKEND_ARN}" \
  --region "${AWS_REGION}" || true

# 3) Registrar task definitions
BACKEND_TASK_ARN=$(aws ecs register-task-definition \
  --cli-input-json file://infra/aws/ecs-rds-alb/taskdef-backend.ecs.json \
  --query 'taskDefinition.taskDefinitionArn' --output text \
  --region "${AWS_REGION}")

FRONTEND_TASK_ARN=$(aws ecs register-task-definition \
  --cli-input-json file://infra/aws/ecs-rds-alb/taskdef-frontend.ecs.json \
  --query 'taskDefinition.taskDefinitionArn' --output text \
  --region "${AWS_REGION}")

# 4) Criar/atualizar serviços ECS
aws ecs create-service \
  --cluster "${ECS_CLUSTER}" \
  --service-name "${ECS_SERVICE_BACKEND}" \
  --task-definition "${BACKEND_TASK_ARN}" \
  --desired-count 2 \
  --launch-type FARGATE \
  --network-configuration "awsvpcConfiguration={subnets=[${SUBNET_1},${SUBNET_2}],securityGroups=[${SG_ECS_BACKEND}],assignPublicIp=DISABLED}" \
  --load-balancers "targetGroupArn=${TG_BACKEND_ARN},containerName=backend,containerPort=3001" \
  --region "${AWS_REGION}" || \
aws ecs update-service --cluster "${ECS_CLUSTER}" --service "${ECS_SERVICE_BACKEND}" --task-definition "${BACKEND_TASK_ARN}" --force-new-deployment --region "${AWS_REGION}"

aws ecs create-service \
  --cluster "${ECS_CLUSTER}" \
  --service-name "${ECS_SERVICE_FRONTEND}" \
  --task-definition "${FRONTEND_TASK_ARN}" \
  --desired-count 2 \
  --launch-type FARGATE \
  --network-configuration "awsvpcConfiguration={subnets=[${SUBNET_1},${SUBNET_2}],securityGroups=[${SG_ECS_FRONTEND}],assignPublicIp=DISABLED}" \
  --load-balancers "targetGroupArn=${TG_FRONTEND_ARN},containerName=frontend,containerPort=80" \
  --region "${AWS_REGION}" || \
aws ecs update-service --cluster "${ECS_CLUSTER}" --service "${ECS_SERVICE_FRONTEND}" --task-definition "${FRONTEND_TASK_ARN}" --force-new-deployment --region "${AWS_REGION}"

# 5) Status
aws ecs describe-services --cluster "${ECS_CLUSTER}" --services "${ECS_SERVICE_BACKEND}" "${ECS_SERVICE_FRONTEND}" --region "${AWS_REGION}"

echo "Deploy CLI finalizado."

#!/usr/bin/env bash
set -euo pipefail

: "${AWS_REGION:?AWS_REGION is required}"
: "${ECS_CLUSTER:?ECS_CLUSTER is required}"
: "${ECS_SERVICE_BACKEND:?ECS_SERVICE_BACKEND is required}"
: "${ADMIN_EMAIL:?ADMIN_EMAIL is required}"
: "${ADMIN_PASSWORD:?ADMIN_PASSWORD is required}"

TENANT_ID="${TENANT_ID:-tenant-default}"
ADMIN_NAME="${ADMIN_NAME:-Administrador Geral}"
ADMIN_CPF="${ADMIN_CPF:-000.000.000-00}"
ADMIN_APTO="${ADMIN_APTO:-00}"
ADMIN_BLOCO="${ADMIN_BLOCO:-Adm}"

require_cmd() {
  command -v "$1" >/dev/null 2>&1 || {
    echo "Erro: comando obrigatorio nao encontrado: $1" >&2
    exit 1
  }
}

for cmd in aws jq; do
  require_cmd "$cmd"
done

service_json="$(aws ecs describe-services \
  --region "$AWS_REGION" \
  --cluster "$ECS_CLUSTER" \
  --services "$ECS_SERVICE_BACKEND" \
  --output json)"

service_status="$(jq -r '.services[0].status // empty' <<<"$service_json")"
if [ -z "$service_status" ] || [ "$service_status" = "INACTIVE" ]; then
  echo "Erro: servico backend ECS nao encontrado ou inativo: $ECS_SERVICE_BACKEND" >&2
  jq -c '.failures // []' <<<"$service_json" >&2 || true
  exit 1
fi

task_definition_arn="$(jq -r '.services[0].taskDefinition // empty' <<<"$service_json")"
subnets_json="$(jq -c '.services[0].networkConfiguration.awsvpcConfiguration.subnets // []' <<<"$service_json")"
security_groups_json="$(jq -c '.services[0].networkConfiguration.awsvpcConfiguration.securityGroups // []' <<<"$service_json")"
assign_public_ip="$(jq -r '.services[0].networkConfiguration.awsvpcConfiguration.assignPublicIp // "DISABLED"' <<<"$service_json")"

if [ -z "$task_definition_arn" ] || [ "$subnets_json" = "[]" ] || [ "$security_groups_json" = "[]" ]; then
  echo "Erro: configuracao de service ECS incompleta para seed admin." >&2
  exit 1
fi

network_configuration="$(jq -nc \
  --argjson subnets "$subnets_json" \
  --argjson securityGroups "$security_groups_json" \
  --arg assignPublicIp "$assign_public_ip" \
  '{awsvpcConfiguration:{subnets:$subnets,securityGroups:$securityGroups,assignPublicIp:$assignPublicIp}}')"

seed_command='node prisma/seed.js'

overrides="$(jq -nc \
  --arg cmd "$seed_command" \
  --arg email "$ADMIN_EMAIL" \
  --arg password "$ADMIN_PASSWORD" \
  --arg tenant "$TENANT_ID" \
  --arg name "$ADMIN_NAME" \
  --arg cpf "$ADMIN_CPF" \
  --arg apto "$ADMIN_APTO" \
  --arg bloco "$ADMIN_BLOCO" \
  '{
    containerOverrides: [
      {
        name: "backend",
        command: ["sh", "-lc", $cmd],
        environment: [
          {"name":"SEED_ADMIN_EMAIL","value":$email},
          {"name":"SEED_ADMIN_PASSWORD","value":$password},
          {"name":"SEED_TENANT_ID","value":$tenant},
          {"name":"SEED_ADMIN_NOME","value":$name},
          {"name":"SEED_ADMIN_CPF","value":$cpf},
          {"name":"SEED_ADMIN_APTO","value":$apto},
          {"name":"SEED_ADMIN_BLOCO","value":$bloco}
        ]
      }
    ]
  }')"

echo "[ecs] executando seed do admin em task one-off"
run_task_output="$(aws ecs run-task \
  --region "$AWS_REGION" \
  --cluster "$ECS_CLUSTER" \
  --launch-type FARGATE \
  --task-definition "$task_definition_arn" \
  --network-configuration "$network_configuration" \
  --overrides "$overrides" \
  --count 1 \
  --output json)"

task_arn="$(jq -r '.tasks[0].taskArn // empty' <<<"$run_task_output")"
if [ -z "$task_arn" ]; then
  echo "Erro: falha ao iniciar task de seed admin." >&2
  jq -c '.failures // []' <<<"$run_task_output" >&2 || true
  exit 1
fi

aws ecs wait tasks-stopped \
  --region "$AWS_REGION" \
  --cluster "$ECS_CLUSTER" \
  --tasks "$task_arn"

task_desc="$(aws ecs describe-tasks \
  --region "$AWS_REGION" \
  --cluster "$ECS_CLUSTER" \
  --tasks "$task_arn" \
  --output json)"

exit_code="$(jq -r '.tasks[0].containers[] | select(.name=="backend") | .exitCode // empty' <<<"$task_desc")"
stop_reason="$(jq -r '.tasks[0].stoppedReason // "sem motivo informado"' <<<"$task_desc")"
container_reason="$(jq -r '.tasks[0].containers[] | select(.name=="backend") | .reason // "sem reason"' <<<"$task_desc")"

if [ -z "$exit_code" ] || [ "$exit_code" != "0" ]; then
  echo "Erro: seed admin falhou (exitCode=${exit_code:-n/a})." >&2
  echo "Task stop reason: $stop_reason" >&2
  echo "Container reason: $container_reason" >&2
  exit 1
fi

echo "[ecs] seed admin aplicado com sucesso (${ADMIN_EMAIL})"

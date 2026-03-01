#!/usr/bin/env bash
set -euo pipefail

: "${AWS_REGION:?AWS_REGION is required}"
: "${ECS_CLUSTER:?ECS_CLUSTER is required}"
: "${ECS_SERVICE_BACKEND:?ECS_SERVICE_BACKEND is required}"
: "${BACKEND_IMAGE:?BACKEND_IMAGE is required}"

ensure_cmd() {
  local cmd="$1"
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "Erro: comando obrigatorio nao encontrado: $cmd" >&2
    exit 1
  fi
}

ensure_cmd aws
ensure_cmd jq

tmp_task_def="$(mktemp)"
service_desc="$(aws ecs describe-services \
  --cluster "$ECS_CLUSTER" \
  --services "$ECS_SERVICE_BACKEND" \
  --region "$AWS_REGION" \
  --output json)"

trap 'rm -f "$tmp_task_def" "$tmp_task_def.next"' EXIT

service_status="$(jq -r '.services[0].status // empty' <<<"$service_desc")"
if [ -z "$service_status" ] || [ "$service_status" = "INACTIVE" ]; then
  echo "Erro: servico backend ECS nao encontrado ou inativo: $ECS_SERVICE_BACKEND" >&2
  jq -c '.failures // []' <<<"$service_desc" >&2 || true
  exit 1
fi

service_task_def_arn="$(jq -r '.services[0].taskDefinition // empty' <<<"$service_desc")"
if [ -z "$service_task_def_arn" ]; then
  echo "Erro: task definition do servico backend nao encontrada." >&2
  exit 1
fi

subnets_json="$(jq -c '.services[0].networkConfiguration.awsvpcConfiguration.subnets // []' <<<"$service_desc")"
security_groups_json="$(jq -c '.services[0].networkConfiguration.awsvpcConfiguration.securityGroups // []' <<<"$service_desc")"
assign_public_ip="$(jq -r '.services[0].networkConfiguration.awsvpcConfiguration.assignPublicIp // "DISABLED"' <<<"$service_desc")"

if [ "$subnets_json" = "[]" ] || [ "$security_groups_json" = "[]" ]; then
  echo "Erro: configuracao de rede do servico backend incompleta (subnets/security groups)." >&2
  exit 1
fi

aws ecs describe-task-definition \
  --task-definition "$service_task_def_arn" \
  --query 'taskDefinition' \
  --output json \
  --region "$AWS_REGION" > "$tmp_task_def"

jq --arg image "$BACKEND_IMAGE" '
  .containerDefinitions |= map(if .name == "backend" then .image = $image else . end)
  | del(
      .taskDefinitionArn,
      .revision,
      .status,
      .requiresAttributes,
      .compatibilities,
      .registeredAt,
      .registeredBy
    )
' "$tmp_task_def" > "$tmp_task_def.next"
mv "$tmp_task_def.next" "$tmp_task_def"

echo "[ecs] registrando task definition temporaria para migracao"
migration_task_def_arn="$(aws ecs register-task-definition \
  --cli-input-json "file://${tmp_task_def}" \
  --query 'taskDefinition.taskDefinitionArn' \
  --output text \
  --region "$AWS_REGION")"

network_configuration="$(jq -nc \
  --argjson subnets "$subnets_json" \
  --argjson securityGroups "$security_groups_json" \
  --arg assignPublicIp "$assign_public_ip" \
  '{awsvpcConfiguration:{subnets:$subnets,securityGroups:$securityGroups,assignPublicIp:$assignPublicIp}}')"

overrides="$(jq -nc '{
  containerOverrides: [
    {
      name: "backend",
      command: ["sh", "-c", "npx prisma migrate deploy"]
    }
  ]
}')"

echo "[ecs] executando prisma migrate deploy em task one-off"
run_task_output="$(aws ecs run-task \
  --cluster "$ECS_CLUSTER" \
  --launch-type FARGATE \
  --task-definition "$migration_task_def_arn" \
  --network-configuration "$network_configuration" \
  --overrides "$overrides" \
  --count 1 \
  --region "$AWS_REGION" \
  --output json)"

task_arn="$(jq -r '.tasks[0].taskArn // empty' <<<"$run_task_output")"
if [ -z "$task_arn" ]; then
  echo "Erro: falha ao iniciar task de migracao." >&2
  jq -c '.failures // []' <<<"$run_task_output" >&2 || true
  exit 1
fi

aws ecs wait tasks-stopped \
  --cluster "$ECS_CLUSTER" \
  --tasks "$task_arn" \
  --region "$AWS_REGION"

task_desc="$(aws ecs describe-tasks \
  --cluster "$ECS_CLUSTER" \
  --tasks "$task_arn" \
  --region "$AWS_REGION" \
  --output json)"

exit_code="$(jq -r '.tasks[0].containers[] | select(.name == "backend") | .exitCode // empty' <<<"$task_desc")"
stop_reason="$(jq -r '.tasks[0].stoppedReason // "sem motivo informado"' <<<"$task_desc")"
container_reason="$(jq -r '.tasks[0].containers[] | select(.name == "backend") | .reason // "sem reason"' <<<"$task_desc")"

if [ -z "$exit_code" ] || [ "$exit_code" != "0" ]; then
  echo "Erro: prisma migrate deploy falhou (exitCode=${exit_code:-n/a})." >&2
  echo "Task stop reason: $stop_reason" >&2
  echo "Container reason: $container_reason" >&2
  exit 1
fi

echo "[ecs] migrations aplicadas com sucesso"

# Evita acumulo de revisoes temporarias para migracao.
aws ecs deregister-task-definition \
  --task-definition "$migration_task_def_arn" \
  --region "$AWS_REGION" >/dev/null || true

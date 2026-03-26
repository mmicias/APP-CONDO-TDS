#!/usr/bin/env bash
set -euo pipefail

: "${AWS_REGION:?AWS_REGION is required}"
: "${ECS_CLUSTER:?ECS_CLUSTER is required}"
: "${ECS_SERVICE_BACKEND:?ECS_SERVICE_BACKEND is required}"

TENANT_ID="${TENANT_ID:-tenant-default}"
TENANT_SLUG="${TENANT_SLUG:-terra-do-sol}"
TENANT_NAME="${TENANT_NAME:-Condominio Terra do Sol}"

DEMO_MORADOR_EMAIL="${DEMO_MORADOR_EMAIL:-marina.moradora@condo.com}"
DEMO_MORADOR_PASSWORD="${DEMO_MORADOR_PASSWORD:-Morador@123}"
DEMO_MORADOR_NAME="${DEMO_MORADOR_NAME:-Marina Lopes}"
DEMO_MORADOR_CPF="${DEMO_MORADOR_CPF:-123.456.789-10}"
DEMO_MORADOR_APTO="${DEMO_MORADOR_APTO:-101}"
DEMO_MORADOR_BLOCO="${DEMO_MORADOR_BLOCO:-Bloco A}"
DEMO_MORADOR_PHONE_E164="${DEMO_MORADOR_PHONE_E164:-+5511999000001}"

DEMO_MORADOR2_EMAIL="${DEMO_MORADOR2_EMAIL:-carlos.morador@condo.com}"
DEMO_MORADOR2_PASSWORD="${DEMO_MORADOR2_PASSWORD:-$DEMO_MORADOR_PASSWORD}"
DEMO_MORADOR2_NAME="${DEMO_MORADOR2_NAME:-Carlos Eduardo}"
DEMO_MORADOR2_CPF="${DEMO_MORADOR2_CPF:-234.567.890-11}"
DEMO_MORADOR2_APTO="${DEMO_MORADOR2_APTO:-202}"
DEMO_MORADOR2_BLOCO="${DEMO_MORADOR2_BLOCO:-Bloco B}"
DEMO_MORADOR2_PHONE_E164="${DEMO_MORADOR2_PHONE_E164:-+5511999000002}"

DEMO_ZELADOR_EMAIL="${DEMO_ZELADOR_EMAIL:-zelador-001@zelador.local}"
DEMO_ZELADOR_PASSWORD="${DEMO_ZELADOR_PASSWORD:-Zelador@123}"
DEMO_ZELADOR_NAME="${DEMO_ZELADOR_NAME:-Joao Ferreira}"
DEMO_ZELADOR_MATRICULA="${DEMO_ZELADOR_MATRICULA:-ZELADOR-001}"
DEMO_ZELADOR_BLOCO="${DEMO_ZELADOR_BLOCO:-Equipe Interna}"

json_get() {
  local expr="$1"
  node -e '
    const fs = require("fs");
    const expr = process.argv[1];
    const data = JSON.parse(fs.readFileSync(0, "utf8"));
    let result;
    try {
      result = Function("data", "return " + expr)(data);
    } catch {
      result = "";
    }
    if (typeof result === "undefined" || result === null) {
      process.stdout.write("");
    } else if (typeof result === "string") {
      process.stdout.write(result);
    } else {
      process.stdout.write(JSON.stringify(result));
    }
  ' "$expr"
}

require_cmd() {
  command -v "$1" >/dev/null 2>&1 || {
    echo "Erro: comando obrigatorio nao encontrado: $1" >&2
    exit 1
  }
}

for cmd in aws node base64; do
  require_cmd "$cmd"
done

service_json="$(aws ecs describe-services \
  --region "$AWS_REGION" \
  --cluster "$ECS_CLUSTER" \
  --services "$ECS_SERVICE_BACKEND" \
  --output json)"

service_status="$(json_get 'data.services?.[0]?.status || ""' <<<"$service_json")"
if [ -z "$service_status" ] || [ "$service_status" = "INACTIVE" ]; then
  echo "Erro: servico backend ECS nao encontrado ou inativo: $ECS_SERVICE_BACKEND" >&2
  json_get 'data.failures || []' <<<"$service_json" >&2 || true
  exit 1
fi

task_definition_arn="$(json_get 'data.services?.[0]?.taskDefinition || ""' <<<"$service_json")"
subnets_json="$(json_get 'data.services?.[0]?.networkConfiguration?.awsvpcConfiguration?.subnets || []' <<<"$service_json")"
security_groups_json="$(json_get 'data.services?.[0]?.networkConfiguration?.awsvpcConfiguration?.securityGroups || []' <<<"$service_json")"
assign_public_ip="$(json_get 'data.services?.[0]?.networkConfiguration?.awsvpcConfiguration?.assignPublicIp || "DISABLED"' <<<"$service_json")"

if [ -z "$task_definition_arn" ] || [ "$subnets_json" = "[]" ] || [ "$security_groups_json" = "[]" ]; then
  echo "Erro: configuracao de service ECS incompleta para seed demo." >&2
  exit 1
fi

network_configuration="$(SUBNETS_JSON="$subnets_json" SECURITY_GROUPS_JSON="$security_groups_json" ASSIGN_PUBLIC_IP="$assign_public_ip" node -e '
  const subnets = JSON.parse(process.env.SUBNETS_JSON || "[]");
  const securityGroups = JSON.parse(process.env.SECURITY_GROUPS_JSON || "[]");
  const assignPublicIp = process.env.ASSIGN_PUBLIC_IP || "DISABLED";
  process.stdout.write(JSON.stringify({
    awsvpcConfiguration: { subnets, securityGroups, assignPublicIp },
  }));
')"

read -r -d '' seed_js <<'NODE' || true
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

function env(name, fallback = '') {
  const value = String(process.env[name] || '').trim();
  return value || fallback;
}

async function upsertUser(data) {
  return prisma.user.upsert({
    where: {
      tenantId_email: {
        tenantId: data.tenantId,
        email: data.email,
      },
    },
    update: {
      tenantId: data.tenantId,
      nome: data.nome,
      password: data.passwordHash,
      cpf: data.cpf,
      role: data.role,
      apto: data.apto,
      bloco: data.bloco,
      phoneE164: data.phoneE164 || null,
      phoneVerifiedAt: data.phoneE164 ? new Date() : null,
    },
    create: {
      tenantId: data.tenantId,
      email: data.email,
      nome: data.nome,
      password: data.passwordHash,
      cpf: data.cpf,
      role: data.role,
      apto: data.apto,
      bloco: data.bloco,
      phoneE164: data.phoneE164 || null,
      phoneVerifiedAt: data.phoneE164 ? new Date() : null,
    },
  });
}

async function main() {
  const tenantId = env('TENANT_ID', 'tenant-default');
  const tenantSlug = env('TENANT_SLUG', 'terra-do-sol');
  const tenantName = env('TENANT_NAME', 'Condominio Terra do Sol');

  await prisma.condominio.upsert({
    where: { id: tenantId },
    update: {
      slug: tenantSlug,
      nome: tenantName,
      ativo: true,
    },
    create: {
      id: tenantId,
      slug: tenantSlug,
      nome: tenantName,
      ativo: true,
    },
  });

  const [moradorHash, morador2Hash, zeladorHash] = await Promise.all([
    bcrypt.hash(env('DEMO_MORADOR_PASSWORD', 'Morador@123'), 10),
    bcrypt.hash(env('DEMO_MORADOR2_PASSWORD', env('DEMO_MORADOR_PASSWORD', 'Morador@123')), 10),
    bcrypt.hash(env('DEMO_ZELADOR_PASSWORD', 'Zelador@123'), 10),
  ]);

  const moradora = await upsertUser({
    tenantId,
    email: env('DEMO_MORADOR_EMAIL', 'marina.moradora@condo.com'),
    nome: env('DEMO_MORADOR_NAME', 'Marina Lopes'),
    cpf: env('DEMO_MORADOR_CPF', '123.456.789-10'),
    role: 'MORADOR',
    apto: env('DEMO_MORADOR_APTO', '101'),
    bloco: env('DEMO_MORADOR_BLOCO', 'Bloco A'),
    passwordHash: moradorHash,
    phoneE164: env('DEMO_MORADOR_PHONE_E164', '+5511999000001'),
  });

  const segundoMorador = await upsertUser({
    tenantId,
    email: env('DEMO_MORADOR2_EMAIL', 'carlos.morador@condo.com'),
    nome: env('DEMO_MORADOR2_NAME', 'Carlos Eduardo'),
    cpf: env('DEMO_MORADOR2_CPF', '234.567.890-11'),
    role: 'MORADOR',
    apto: env('DEMO_MORADOR2_APTO', '202'),
    bloco: env('DEMO_MORADOR2_BLOCO', 'Bloco B'),
    passwordHash: morador2Hash,
    phoneE164: env('DEMO_MORADOR2_PHONE_E164', '+5511999000002'),
  });

  const zelador = await upsertUser({
    tenantId,
    email: env('DEMO_ZELADOR_EMAIL', 'zelador-001@zelador.local'),
    nome: env('DEMO_ZELADOR_NAME', 'Joao Ferreira'),
    cpf: env('DEMO_ZELADOR_MATRICULA', 'ZELADOR-001'),
    role: 'ZELADOR',
    apto: tenantName,
    bloco: env('DEMO_ZELADOR_BLOCO', 'Equipe Interna'),
    passwordHash: zeladorHash,
  });

  console.log('Demo access users created/updated:', JSON.stringify({
    tenantId,
    moradora: moradora.email,
    segundoMorador: segundoMorador.email,
    zelador: zelador.email,
  }));
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
NODE

seed_js_b64="$(printf '%s' "$seed_js" | base64 | tr -d '\n')"
seed_command="cd /app && printf '%s' \"\$SEED_JS_B64\" | base64 -d > ./seed-demo-access.js && node ./seed-demo-access.js"

overrides="$(
  CMD="$seed_command" \
  SEED_JS_B64="$seed_js_b64" \
  TENANT_ID="$TENANT_ID" \
  TENANT_SLUG="$TENANT_SLUG" \
  TENANT_NAME="$TENANT_NAME" \
  DEMO_MORADOR_EMAIL="$DEMO_MORADOR_EMAIL" \
  DEMO_MORADOR_PASSWORD="$DEMO_MORADOR_PASSWORD" \
  DEMO_MORADOR_NAME="$DEMO_MORADOR_NAME" \
  DEMO_MORADOR_CPF="$DEMO_MORADOR_CPF" \
  DEMO_MORADOR_APTO="$DEMO_MORADOR_APTO" \
  DEMO_MORADOR_BLOCO="$DEMO_MORADOR_BLOCO" \
  DEMO_MORADOR_PHONE_E164="$DEMO_MORADOR_PHONE_E164" \
  DEMO_MORADOR2_EMAIL="$DEMO_MORADOR2_EMAIL" \
  DEMO_MORADOR2_PASSWORD="$DEMO_MORADOR2_PASSWORD" \
  DEMO_MORADOR2_NAME="$DEMO_MORADOR2_NAME" \
  DEMO_MORADOR2_CPF="$DEMO_MORADOR2_CPF" \
  DEMO_MORADOR2_APTO="$DEMO_MORADOR2_APTO" \
  DEMO_MORADOR2_BLOCO="$DEMO_MORADOR2_BLOCO" \
  DEMO_MORADOR2_PHONE_E164="$DEMO_MORADOR2_PHONE_E164" \
  DEMO_ZELADOR_EMAIL="$DEMO_ZELADOR_EMAIL" \
  DEMO_ZELADOR_PASSWORD="$DEMO_ZELADOR_PASSWORD" \
  DEMO_ZELADOR_NAME="$DEMO_ZELADOR_NAME" \
  DEMO_ZELADOR_MATRICULA="$DEMO_ZELADOR_MATRICULA" \
  DEMO_ZELADOR_BLOCO="$DEMO_ZELADOR_BLOCO" \
  node - <<'NODE'
const envMap = {
  SEED_JS_B64: process.env.SEED_JS_B64,
  TENANT_ID: process.env.TENANT_ID,
  TENANT_SLUG: process.env.TENANT_SLUG,
  TENANT_NAME: process.env.TENANT_NAME,
  DEMO_MORADOR_EMAIL: process.env.DEMO_MORADOR_EMAIL,
  DEMO_MORADOR_PASSWORD: process.env.DEMO_MORADOR_PASSWORD,
  DEMO_MORADOR_NAME: process.env.DEMO_MORADOR_NAME,
  DEMO_MORADOR_CPF: process.env.DEMO_MORADOR_CPF,
  DEMO_MORADOR_APTO: process.env.DEMO_MORADOR_APTO,
  DEMO_MORADOR_BLOCO: process.env.DEMO_MORADOR_BLOCO,
  DEMO_MORADOR_PHONE_E164: process.env.DEMO_MORADOR_PHONE_E164,
  DEMO_MORADOR2_EMAIL: process.env.DEMO_MORADOR2_EMAIL,
  DEMO_MORADOR2_PASSWORD: process.env.DEMO_MORADOR2_PASSWORD,
  DEMO_MORADOR2_NAME: process.env.DEMO_MORADOR2_NAME,
  DEMO_MORADOR2_CPF: process.env.DEMO_MORADOR2_CPF,
  DEMO_MORADOR2_APTO: process.env.DEMO_MORADOR2_APTO,
  DEMO_MORADOR2_BLOCO: process.env.DEMO_MORADOR2_BLOCO,
  DEMO_MORADOR2_PHONE_E164: process.env.DEMO_MORADOR2_PHONE_E164,
  DEMO_ZELADOR_EMAIL: process.env.DEMO_ZELADOR_EMAIL,
  DEMO_ZELADOR_PASSWORD: process.env.DEMO_ZELADOR_PASSWORD,
  DEMO_ZELADOR_NAME: process.env.DEMO_ZELADOR_NAME,
  DEMO_ZELADOR_MATRICULA: process.env.DEMO_ZELADOR_MATRICULA,
  DEMO_ZELADOR_BLOCO: process.env.DEMO_ZELADOR_BLOCO,
};

const environment = Object.entries(envMap).map(([name, value]) => ({ name, value: value || '' }));
const overrides = {
  containerOverrides: [
    {
      name: 'backend',
      command: ['sh', '-lc', process.env.CMD || ''],
      environment,
    },
  ],
};

process.stdout.write(JSON.stringify(overrides));
NODE
)"

echo "[ecs] executando seed de acesso demo em task one-off"
run_task_output="$(aws ecs run-task \
  --region "$AWS_REGION" \
  --cluster "$ECS_CLUSTER" \
  --launch-type FARGATE \
  --task-definition "$task_definition_arn" \
  --network-configuration "$network_configuration" \
  --overrides "$overrides" \
  --count 1 \
  --output json)"

task_arn="$(json_get 'data.tasks?.[0]?.taskArn || ""' <<<"$run_task_output")"
if [ -z "$task_arn" ]; then
  echo "Erro: falha ao iniciar task de seed demo." >&2
  json_get 'data.failures || []' <<<"$run_task_output" >&2 || true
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

exit_code="$(json_get '(data.tasks?.[0]?.containers || []).find((item) => item.name === "backend")?.exitCode ?? ""' <<<"$task_desc")"
stop_reason="$(json_get 'data.tasks?.[0]?.stoppedReason || "sem motivo informado"' <<<"$task_desc")"
container_reason="$(json_get '(data.tasks?.[0]?.containers || []).find((item) => item.name === "backend")?.reason || "sem reason"' <<<"$task_desc")"

if [ -z "$exit_code" ] || [ "$exit_code" != "0" ]; then
  echo "Erro: seed demo falhou (exitCode=${exit_code:-n/a})." >&2
  echo "Task stop reason: $stop_reason" >&2
  echo "Container reason: $container_reason" >&2
  exit 1
fi

echo "[ecs] seed demo aplicado com sucesso (${DEMO_MORADOR_EMAIL})"

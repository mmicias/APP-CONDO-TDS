#!/usr/bin/env bash
set -euo pipefail

# CloudShell deploy helper for:
# 1) ECS/ALB/RDS/API (Terraform)
# 2) Amplify frontend (Terraform)
#
# Usage:
#   ./cloudshell-deploy-techuser.sh ecs
#   ./cloudshell-deploy-techuser.sh amplify
#   ./cloudshell-deploy-techuser.sh all

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

PHASE="${1:-all}"

AWS_REGION="${AWS_REGION:-us-east-1}"
PROJECT_NAME="${PROJECT_NAME:-app-condo-darly}"
ENVIRONMENT="${ENVIRONMENT:-staging}"
ROOT_DOMAIN="${ROOT_DOMAIN:-techuser.com.br}"
APP_DOMAIN="${APP_DOMAIN:-app.techuser.com.br}"
API_DOMAIN="${API_DOMAIN:-api.techuser.com.br}"
SSM_PREFIX="${SSM_PREFIX:-/app-condo-darly/staging/backend}"
TF_PLUGIN_CACHE_DIR="${TF_PLUGIN_CACHE_DIR:-/tmp/tf-plugin-cache}"
AUTO_APPROVE="${AUTO_APPROVE:-true}"

log() { echo "[INFO] $*"; }
ok() { echo "[OK] $*"; }
warn() { echo "[WARN] $*"; }
die() { echo "[ERRO] $*" >&2; exit 1; }

require_cmd() {
  command -v "$1" >/dev/null 2>&1 || die "comando obrigatório não encontrado: $1"
}

terraform_apply() {
  if [ "$AUTO_APPROVE" = "true" ]; then
    terraform apply -auto-approve
  else
    terraform apply
  fi
}

upsert_tfvar_number() {
  local key="$1"
  local value="$2"
  local file="$3"
  if grep -Eq "^${key}[[:space:]]*=" "$file"; then
    sed -i -E "s#^(${key}[[:space:]]*=[[:space:]]*).*\$#\1${value}#" "$file"
  else
    echo "${key} = ${value}" >> "$file"
  fi
}

install_terraform_if_needed() {
  export TF_PLUGIN_CACHE_DIR
  mkdir -p "$TF_PLUGIN_CACHE_DIR" "$HOME/bin"
  export PATH="$HOME/bin:$PATH"

  if command -v terraform >/dev/null 2>&1; then
    ok "terraform já instalado: $(terraform version | head -n1)"
    return
  fi

  require_cmd curl
  require_cmd unzip

  local tf_version="1.8.5"
  log "Instalando Terraform ${tf_version} em ~/bin"
  curl -fsSL -o /tmp/terraform.zip \
    "https://releases.hashicorp.com/terraform/${tf_version}/terraform_${tf_version}_linux_amd64.zip"
  unzip -oq /tmp/terraform.zip -d "$HOME/bin"
  ok "terraform instalado: $(terraform version | head -n1)"
}

get_account_id() {
  aws sts get-caller-identity --query Account --output text
}

resolve_zone_id() {
  aws route53 list-hosted-zones-by-name \
    --dns-name "$ROOT_DOMAIN" \
    --query "HostedZones[?Name=='${ROOT_DOMAIN}.']|[0].Id" \
    --output text | sed 's#^/hostedzone/##'
}

resolve_cert_arn() {
  aws acm list-certificates \
    --region "$AWS_REGION" \
    --certificate-statuses ISSUED \
    --query "CertificateSummaryList[?DomainName=='${ROOT_DOMAIN}' || DomainName=='*.${ROOT_DOMAIN}' || DomainName=='${APP_DOMAIN}' || DomainName=='${API_DOMAIN}']|[0].CertificateArn" \
    --output text
}

check_ssm_params() {
  local missing=0
  for key in DATABASE_URL JWT_SECRET MAIL_HOST MAIL_PORT MAIL_USER MAIL_PASS; do
    if ! aws ssm get-parameter --region "$AWS_REGION" --name "${SSM_PREFIX}/${key}" >/dev/null 2>&1; then
      warn "SSM ausente: ${SSM_PREFIX}/${key}"
      missing=1
    fi
  done
  [ "$missing" -eq 0 ] || die "existem parâmetros SSM obrigatórios ausentes"
}

latest_ecr_tag() {
  local repo="$1"
  aws ecr describe-images \
    --region "$AWS_REGION" \
    --repository-name "$repo" \
    --query "sort_by(imageDetails[?imageTags!=null], &imagePushedAt)[-1].imageTags[0]" \
    --output text 2>/dev/null || true
}

ensure_db_password() {
  if [ -n "${DB_MASTER_PASSWORD:-}" ]; then
    return
  fi

  if [ -t 0 ]; then
    read -rsp "Digite DB_MASTER_PASSWORD: " DB_MASTER_PASSWORD
    echo
    export DB_MASTER_PASSWORD
  fi

  [ -n "${DB_MASTER_PASSWORD:-}" ] || die "defina DB_MASTER_PASSWORD no ambiente"
}

phase_ecs() {
  require_cmd aws
  require_cmd sed
  install_terraform_if_needed

  local account_id
  account_id="$(get_account_id)"
  [ -n "$account_id" ] || die "não foi possível obter ACCOUNT_ID"
  ok "ACCOUNT_ID=${account_id}"

  local route53_zone_id
  route53_zone_id="$(resolve_zone_id)"
  [ -n "$route53_zone_id" ] && [ "$route53_zone_id" != "None" ] || die "hosted zone não encontrada para ${ROOT_DOMAIN}"
  ok "ROUTE53_ZONE_ID=${route53_zone_id}"

  local cert_arn
  cert_arn="$(resolve_cert_arn)"
  [ -n "$cert_arn" ] && [ "$cert_arn" != "None" ] || die "certificado ACM ISSUED não encontrado"
  ok "CERTIFICATE_ARN=${cert_arn}"

  check_ssm_params
  ok "SSM obrigatório validado"

  local backend_tag frontend_tag
  backend_tag="$(latest_ecr_tag "${PROJECT_NAME}/backend")"
  frontend_tag="$(latest_ecr_tag "${PROJECT_NAME}/frontend")"
  [ -n "$backend_tag" ] && [ "$backend_tag" != "None" ] || backend_tag="bootstrap"
  [ -n "$frontend_tag" ] && [ "$frontend_tag" != "None" ] || frontend_tag="bootstrap"
  ok "BACKEND_TAG=${backend_tag}"
  ok "FRONTEND_TAG=${frontend_tag}"

  ensure_db_password

  export AWS_REGION PROJECT_NAME ENVIRONMENT APP_DOMAIN API_DOMAIN SSM_PREFIX
  export ROUTE53_ZONE_ID="$route53_zone_id"
  export CERTIFICATE_ARN="$cert_arn"
  export BACKEND_IMAGE_TAG="$backend_tag"
  export FRONTEND_IMAGE_TAG="$frontend_tag"

  ./scripts/aws/render-techuser-staging-tfvars.sh

  local tf_dir="infra/terraform/aws-ecs-alb"
  cd "$tf_dir"
  terraform init

  if aws ecr describe-repositories --region "$AWS_REGION" --repository-names "${PROJECT_NAME}/backend" >/dev/null 2>&1; then
    terraform state show aws_ecr_repository.backend >/dev/null 2>&1 || terraform import aws_ecr_repository.backend "${PROJECT_NAME}/backend"
  fi
  if aws ecr describe-repositories --region "$AWS_REGION" --repository-names "${PROJECT_NAME}/frontend" >/dev/null 2>&1; then
    terraform state show aws_ecr_repository.frontend >/dev/null 2>&1 || terraform import aws_ecr_repository.frontend "${PROJECT_NAME}/frontend"
  fi

  if [ "$backend_tag" != "bootstrap" ] && [ "$frontend_tag" != "bootstrap" ]; then
    upsert_tfvar_number "backend_desired_count" "1" terraform.tfvars
    upsert_tfvar_number "frontend_desired_count" "1" terraform.tfvars
  fi

  terraform plan
  terraform_apply

  if [ "$backend_tag" = "bootstrap" ] || [ "$frontend_tag" = "bootstrap" ]; then
    warn "Imagens não encontradas no ECR (tag bootstrap). Publique imagens e execute novamente."
    cd "$SCRIPT_DIR"
    return
  fi

  local ecs_cluster ecs_backend_service backend_image
  ecs_cluster="$(terraform output -raw ecs_cluster_name)"
  ecs_backend_service="$(terraform output -raw backend_service_name)"
  backend_image="${account_id}.dkr.ecr.${AWS_REGION}.amazonaws.com/${PROJECT_NAME}/backend:${backend_tag}"

  AWS_REGION="$AWS_REGION" \
  ECS_CLUSTER="$ecs_cluster" \
  ECS_SERVICE_BACKEND="$ecs_backend_service" \
  BACKEND_IMAGE="$backend_image" \
  "$SCRIPT_DIR/scripts/aws/run-backend-migrations.sh"

  log "Aguardando API responder em https://${API_DOMAIN}/health"
  local code=""
  for _ in $(seq 1 30); do
    code="$(curl -s -o /tmp/api-health.json -w "%{http_code}" "https://${API_DOMAIN}/health" || true)"
    if [ "$code" = "200" ]; then
      ok "API saudável em https://${API_DOMAIN}/health"
      cat /tmp/api-health.json
      cd "$SCRIPT_DIR"
      return
    fi
    sleep 10
  done

  die "API não respondeu 200 em https://${API_DOMAIN}/health"
}

phase_amplify() {
  require_cmd aws
  install_terraform_if_needed
  require_cmd terraform

  : "${TF_VAR_github_access_token:?defina TF_VAR_github_access_token antes de executar a fase amplify}"

  export AWS_REGION PROJECT_NAME ENVIRONMENT
  export REPOSITORY_URL="${REPOSITORY_URL:-https://github.com/MuriloMicias/APP-CONDO-DARLY}"
  export BRANCH_NAME="${BRANCH_NAME:-main}"
  export BRANCH_STAGE="${BRANCH_STAGE:-PRODUCTION}"
  export VITE_API_URL="${VITE_API_URL:-https://${API_DOMAIN}}"
  export VITE_ENABLE_MORADOR_PORTAL="${VITE_ENABLE_MORADOR_PORTAL:-true}"
  export VITE_ENABLE_MORADOR_MODULE="${VITE_ENABLE_MORADOR_MODULE:-true}"
  export CUSTOM_DOMAIN_NAME="${CUSTOM_DOMAIN_NAME:-${ROOT_DOMAIN}}"
  export CUSTOM_DOMAIN_PREFIX="${CUSTOM_DOMAIN_PREFIX:-app}"

  ./scripts/aws/render-techuser-amplify-tfvars.sh

  local tf_dir="infra/terraform/aws-amplify-frontend"
  cd "$tf_dir"
  terraform init
  terraform plan
  terraform_apply

  local app_id branch_name
  app_id="$(terraform output -raw amplify_app_id)"
  branch_name="$(terraform output -raw amplify_branch_name)"
  aws amplify start-job \
    --region "$AWS_REGION" \
    --app-id "$app_id" \
    --branch-name "$branch_name" \
    --job-type RELEASE >/dev/null

  ok "Deploy Amplify disparado"
  echo "Amplify default domain: https://$(terraform output -raw amplify_default_domain)"
  echo "Amplify branch URL: $(terraform output -raw amplify_branch_web_url)"
  echo "Custom app URL: https://${APP_DOMAIN}"
  cd "$SCRIPT_DIR"
}

case "$PHASE" in
  ecs)
    phase_ecs
    ;;
  amplify)
    phase_amplify
    ;;
  all)
    phase_ecs
    phase_amplify
    ;;
  *)
    cat >&2 <<EOF
Uso: $0 [ecs|amplify|all]
  ecs      Provisiona/atualiza API (ECS/ALB/RDS) e valida /health
  amplify  Provisiona/atualiza frontend no Amplify
  all      Executa ecs e depois amplify
EOF
    exit 1
    ;;
esac

ok "Fluxo finalizado: ${PHASE}"

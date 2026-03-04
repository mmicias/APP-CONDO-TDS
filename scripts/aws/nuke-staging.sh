#!/usr/bin/env bash
set -u -o pipefail

# Destrói ambiente staging do projeto na AWS (escopo app-condo-darly).
# Uso:
#   CONFIRM_DESTROY=NUKE_APP_CONDO_DARLY_STAGING \
#   AWS_REGION=us-east-1 \
#   ROOT_DOMAIN=techuser.com.br \
#   APP_DOMAIN=app.techuser.com.br \
#   API_DOMAIN=api.techuser.com.br \
#   SSM_PREFIX=/app-condo-darly/staging/backend \
#   bash scripts/aws/nuke-staging.sh

confirm="${CONFIRM_DESTROY:-}"
if [ "$confirm" != "NUKE_APP_CONDO_DARLY_STAGING" ]; then
  echo "ERRO: confirme com CONFIRM_DESTROY=NUKE_APP_CONDO_DARLY_STAGING" >&2
  exit 1
fi

AWS_REGION="${AWS_REGION:-us-east-1}"
PROJECT_NAME="${PROJECT_NAME:-app-condo-darly}"
ENVIRONMENT="${ENVIRONMENT:-staging}"
ROOT_DOMAIN="${ROOT_DOMAIN:-techuser.com.br}"
APP_DOMAIN="${APP_DOMAIN:-app.techuser.com.br}"
API_DOMAIN="${API_DOMAIN:-api.techuser.com.br}"
SSM_PREFIX="${SSM_PREFIX:-/app-condo-darly/staging/backend}"
DELETE_HOSTED_ZONE="${DELETE_HOSTED_ZONE:-false}"

for cmd in aws terraform sed; do
  command -v "$cmd" >/dev/null 2>&1 || {
    echo "ERRO: comando obrigatório não encontrado: $cmd" >&2
    exit 1
  }
done

echo "== NUKE STAGING =="
echo "AWS_REGION=${AWS_REGION}"
echo "PROJECT_NAME=${PROJECT_NAME}"
echo "ENVIRONMENT=${ENVIRONMENT}"
echo "ROOT_DOMAIN=${ROOT_DOMAIN}"
echo "APP_DOMAIN=${APP_DOMAIN}"
echo "API_DOMAIN=${API_DOMAIN}"
echo "SSM_PREFIX=${SSM_PREFIX}"
echo "DELETE_HOSTED_ZONE=${DELETE_HOSTED_ZONE}"
echo

# 1) Terraform destroy (Amplify + ECS stack)
for tfdir in infra/terraform/aws-amplify-frontend infra/terraform/aws-ecs-alb; do
  if [ -d "$tfdir" ]; then
    echo "[INFO] destroy em $tfdir"
    (
      cd "$tfdir" || exit 0
      terraform init -input=false >/dev/null 2>&1 || true
      terraform destroy -auto-approve || true
    )
  fi
done

# 2) Amplify apps residuais por nome
for app_id in $(aws amplify list-apps --region "$AWS_REGION" \
  --query "apps[?contains(name, '${PROJECT_NAME}-${ENVIRONMENT}')].appId" --output text 2>/dev/null || true); do
  [ -z "$app_id" ] && continue
  [ "$app_id" = "None" ] && continue
  echo "[INFO] deletando Amplify app residual: $app_id"
  aws amplify delete-app --region "$AWS_REGION" --app-id "$app_id" >/dev/null 2>&1 || true
done

# 3) ECR
for repo in "${PROJECT_NAME}/backend" "${PROJECT_NAME}/frontend"; do
  echo "[INFO] deletando ECR repo: $repo"
  aws ecr delete-repository --region "$AWS_REGION" --repository-name "$repo" --force >/dev/null 2>&1 || true
done

# 4) SSM mínimos
ssm_names=(DATABASE_URL JWT_SECRET MAIL_HOST MAIL_PORT MAIL_USER MAIL_PASS)
for k in "${ssm_names[@]}"; do
  aws ssm delete-parameter --region "$AWS_REGION" --name "${SSM_PREFIX}/${k}" >/dev/null 2>&1 || true
done

# 5) ACM certs do domínio
for cert_arn in $(aws acm list-certificates --region "$AWS_REGION" \
  --query "CertificateSummaryList[?DomainName=='${ROOT_DOMAIN}' || DomainName=='*.${ROOT_DOMAIN}' || DomainName=='${APP_DOMAIN}' || DomainName=='${API_DOMAIN}'].CertificateArn" \
  --output text 2>/dev/null || true); do
  [ -z "$cert_arn" ] && continue
  [ "$cert_arn" = "None" ] && continue
  echo "[INFO] deletando ACM cert: $cert_arn"
  aws acm delete-certificate --region "$AWS_REGION" --certificate-arn "$cert_arn" >/dev/null 2>&1 || true
done

# 6) Route53 app/api records
hz_raw="$(aws route53 list-hosted-zones-by-name --dns-name "$ROOT_DOMAIN" \
  --query "HostedZones[?Name=='${ROOT_DOMAIN}.']|[0].Id" --output text 2>/dev/null || true)"
HZ_ID="${hz_raw#/hostedzone/}"
if [ -n "$HZ_ID" ] && [ "$HZ_ID" != "None" ]; then
  for rec_name in "$APP_DOMAIN" "$API_DOMAIN"; do
    for rec_type in A AAAA CNAME; do
      rr_json="$(aws route53 list-resource-record-sets --hosted-zone-id "$HZ_ID" \
        --query "ResourceRecordSets[?Name=='${rec_name}.' && Type=='${rec_type}']|[0]" \
        --output json 2>/dev/null || true)"

      if [ -n "$rr_json" ] && [ "$rr_json" != "null" ]; then
        echo "[INFO] removendo Route53 ${rec_type} ${rec_name}"
        aws route53 change-resource-record-sets --hosted-zone-id "$HZ_ID" --change-batch "{\"Changes\":[{\"Action\":\"DELETE\",\"ResourceRecordSet\":${rr_json}}]}" >/dev/null 2>&1 || true
      fi
    done
  done

  if [ "$DELETE_HOSTED_ZONE" = "true" ]; then
    # só deleta se restarem apenas NS e SOA
    extra_count="$(aws route53 list-resource-record-sets --hosted-zone-id "$HZ_ID" \
      --query "length(ResourceRecordSets[?Type!='NS' && Type!='SOA'])" --output text 2>/dev/null || echo 1)"
    if [ "$extra_count" = "0" ]; then
      echo "[INFO] deletando hosted zone $HZ_ID"
      aws route53 delete-hosted-zone --id "$HZ_ID" >/dev/null 2>&1 || true
    else
      echo "[WARN] hosted zone não removida: ainda há registros além de NS/SOA"
    fi
  fi
fi

echo
echo "[OK] cleanup concluído (com tolerância a recursos já ausentes)."

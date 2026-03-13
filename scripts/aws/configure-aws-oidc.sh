#!/usr/bin/env bash
set -euo pipefail

: "${AWS_REGION:?Defina AWS_REGION antes de executar o script}"
: "${AWS_ROLE_TO_ASSUME:?Defina AWS_ROLE_TO_ASSUME antes de executar o script}"
: "${ACTIONS_ID_TOKEN_REQUEST_TOKEN:?GitHub OIDC indisponível. Verifique permissions.id-token: write no workflow}"
: "${ACTIONS_ID_TOKEN_REQUEST_URL:?GitHub OIDC indisponível. Verifique permissions.id-token: write no workflow}"
: "${GITHUB_ENV:?GITHUB_ENV ausente}"

AWS_STS_AUDIENCE="${AWS_STS_AUDIENCE:-sts.amazonaws.com}"
AWS_ROLE_SESSION_NAME="${AWS_ROLE_SESSION_NAME:-GitHubActions-${GITHUB_RUN_ID:-manual}-${GITHUB_RUN_ATTEMPT:-1}}"
AWS_ROLE_DURATION_SECONDS="${AWS_ROLE_DURATION_SECONDS:-3600}"

resolve_role_arn() {
  local raw_role="$1"

  if [[ "$raw_role" == arn:aws:iam::*:role/* ]]; then
    printf '%s\n' "$raw_role"
    return 0
  fi

  if [ -z "${AWS_ACCOUNT_ID:-}" ]; then
    echo "AWS_ROLE_TO_ASSUME não está em formato ARN e AWS_ACCOUNT_ID não foi informado para compor o ARN." >&2
    return 1
  fi

  raw_role="${raw_role#role/}"
  printf 'arn:aws:iam::%s:role/%s\n' "${AWS_ACCOUNT_ID}" "${raw_role}"
}

AWS_ROLE_ARN="$(resolve_role_arn "${AWS_ROLE_TO_ASSUME}")"

OIDC_RESPONSE="$(
  curl -fsSL \
    -H "Authorization: bearer ${ACTIONS_ID_TOKEN_REQUEST_TOKEN}" \
    "${ACTIONS_ID_TOKEN_REQUEST_URL}&audience=${AWS_STS_AUDIENCE}"
)"

OIDC_TOKEN="$(
  printf '%s' "${OIDC_RESPONSE}" \
    | node -e "let data='';process.stdin.on('data',chunk=>data+=chunk);process.stdin.on('end',()=>{const parsed=JSON.parse(data);process.stdout.write(parsed.value||'')});"
)"

if [ -z "${OIDC_TOKEN}" ]; then
  echo "Falha ao obter token OIDC do GitHub Actions." >&2
  exit 1
fi

read -r AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY AWS_SESSION_TOKEN AWS_CREDENTIAL_EXPIRATION <<<"$(
  aws sts assume-role-with-web-identity \
    --role-arn "${AWS_ROLE_ARN}" \
    --role-session-name "${AWS_ROLE_SESSION_NAME}" \
    --web-identity-token "${OIDC_TOKEN}" \
    --duration-seconds "${AWS_ROLE_DURATION_SECONDS}" \
    --query 'Credentials.[AccessKeyId,SecretAccessKey,SessionToken,Expiration]' \
    --output text
)"

if [ -z "${AWS_ACCESS_KEY_ID}" ] || [ -z "${AWS_SECRET_ACCESS_KEY}" ] || [ -z "${AWS_SESSION_TOKEN}" ]; then
  echo "Falha ao assumir role AWS via OIDC." >&2
  exit 1
fi

echo "::add-mask::${AWS_ACCESS_KEY_ID}"
echo "::add-mask::${AWS_SECRET_ACCESS_KEY}"
echo "::add-mask::${AWS_SESSION_TOKEN}"

export AWS_ACCESS_KEY_ID
export AWS_SECRET_ACCESS_KEY
export AWS_SESSION_TOKEN
export AWS_DEFAULT_REGION="${AWS_REGION}"
export AWS_REGION
export AWS_CREDENTIAL_EXPIRATION
export AWS_ROLE_ARN

{
  echo "AWS_ACCESS_KEY_ID=${AWS_ACCESS_KEY_ID}"
  echo "AWS_SECRET_ACCESS_KEY=${AWS_SECRET_ACCESS_KEY}"
  echo "AWS_SESSION_TOKEN=${AWS_SESSION_TOKEN}"
  echo "AWS_DEFAULT_REGION=${AWS_REGION}"
  echo "AWS_REGION=${AWS_REGION}"
  echo "AWS_CREDENTIAL_EXPIRATION=${AWS_CREDENTIAL_EXPIRATION}"
  echo "AWS_ROLE_ARN=${AWS_ROLE_ARN}"
} >> "${GITHUB_ENV}"

aws sts get-caller-identity --output json >/dev/null

#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

: "${AWS_REGION:?AWS_REGION is required}"
: "${BUCKET_NAME:?BUCKET_NAME is required}"

PREFIX="${PREFIX:-investor}"
DELETE_REMOTE="${DELETE_REMOTE:-false}"

python3 scripts/generate_investor_cost_report.py >/dev/null

SYNC_ARGS=(
  s3 sync
  docs/relatorios
  "s3://${BUCKET_NAME}/${PREFIX}/"
  --region "$AWS_REGION"
  --exclude "*.md"
)

if [ "$DELETE_REMOTE" = "true" ]; then
  SYNC_ARGS+=(--delete)
fi

aws "${SYNC_ARGS[@]}"

cat <<EOF
S3 sync concluído.

Bucket: s3://${BUCKET_NAME}/${PREFIX}/
Index sugerido: s3://${BUCKET_NAME}/${PREFIX}/index.html

Próximo passo recomendado:
1. Publicar esse prefixo via CloudFront ou AWS Amplify Hosting
2. Se usar CloudFront, definir default root object = index.html
3. Se usar domínio próprio, apontar Route 53 para a distribuição
EOF

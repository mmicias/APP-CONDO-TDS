#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

: "${AWS_REGION:?AWS_REGION is required}"
: "${BUCKET_NAME:?BUCKET_NAME is required}"

PREFIX="${PREFIX:-presentations}"
DELETE_REMOTE="${DELETE_REMOTE:-false}"

python3 scripts/generate_investor_cost_report.py >/dev/null
python3 scripts/generate_client_value_presentation.py >/dev/null
python3 scripts/generate_resident_value_presentation.py >/dev/null
python3 scripts/generate_commercial_pricing_proposals.py >/dev/null
python3 scripts/generate_terra_do_sol_materials.py >/dev/null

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
S3 sync de apresentações concluído.

Bucket: s3://${BUCKET_NAME}/${PREFIX}/
Entrada sugerida central única: s3://${BUCKET_NAME}/${PREFIX}/central-apresentacoes-techuser.html
Entrada sugerida propostas comerciais: s3://${BUCKET_NAME}/${PREFIX}/central-propostas-comerciais-techuser.html
Entrada sugerida cliente: s3://${BUCKET_NAME}/${PREFIX}/central-cliente-techuser.html
Entrada sugerida morador: s3://${BUCKET_NAME}/${PREFIX}/central-morador-techuser.html
Entrada sugerida investidor: s3://${BUCKET_NAME}/${PREFIX}/index.html
Entrada sugerida Terra do Sol: s3://${BUCKET_NAME}/${PREFIX}/central-terra-do-sol-techuser.html

Próximo passo recomendado:
1. Invalidar o CloudFront, se houver distribuição
2. Validar os materiais HTML e PDF publicados
3. Apontar o subdomínio apropriado para a distribuição
EOF

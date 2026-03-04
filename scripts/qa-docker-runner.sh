#!/usr/bin/env bash
set -euo pipefail

ENV_FILE="${ENV_FILE:-.env.test}"
COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.test.yml}"
RUNNER_IMAGE="${RUNNER_IMAGE:-node:20-alpine}"
QA_COMMAND="${QA_COMMAND:-./scripts/qa-predeploy.sh}"

API_URL="${API_URL:-http://backend:3001}"
FRONT_URL="${FRONT_URL:-http://frontend:5173}"
FRONT_HOST_HEADER="${FRONT_HOST_HEADER:-localhost:5173}"
FRONT_EXPECTED_CODES="${FRONT_EXPECTED_CODES:-200,403}"
WAIT_TIMEOUT_SEC="${WAIT_TIMEOUT_SEC:-240}"

if ! command -v docker >/dev/null 2>&1; then
  echo "Erro: docker nao encontrado." >&2
  exit 1
fi

backend_container_id="$(docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" ps -q backend)"
if [ -z "$backend_container_id" ]; then
  echo "Erro: container backend nao encontrado. Suba o ambiente antes (make test-up)." >&2
  exit 1
fi

network_name="$(docker inspect -f '{{range $name, $_ := .NetworkSettings.Networks}}{{println $name}}{{end}}' "$backend_container_id" | head -n 1 | tr -d '[:space:]')"
if [ -z "$network_name" ]; then
  echo "Erro: nao foi possivel determinar rede do backend." >&2
  exit 1
fi

echo "== QA Docker Runner =="
echo "network: $network_name"
echo "runner image: $RUNNER_IMAGE"
echo "command: $QA_COMMAND"
echo "API_URL: $API_URL"
echo "FRONT_URL: $FRONT_URL"
echo "FRONT_HOST_HEADER: $FRONT_HOST_HEADER"
echo "FRONT_EXPECTED_CODES: $FRONT_EXPECTED_CODES"

docker run --rm \
  --network "$network_name" \
  -v "$PWD":/workspace \
  -w /workspace \
  -e API_URL="$API_URL" \
  -e FRONT_URL="$FRONT_URL" \
  -e FRONT_HOST_HEADER="$FRONT_HOST_HEADER" \
  -e FRONT_EXPECTED_CODES="$FRONT_EXPECTED_CODES" \
  -e WAIT_TIMEOUT_SEC="$WAIT_TIMEOUT_SEC" \
  -e ADMIN_EMAIL="${ADMIN_EMAIL:-admin@condo.com}" \
  -e ADMIN_PASSWORD="${ADMIN_PASSWORD:-admin123}" \
  -e ENABLE_MORADOR_MODULE="${ENABLE_MORADOR_MODULE:-true}" \
  "$RUNNER_IMAGE" \
  sh -lc "apk add --no-cache bash curl ripgrep >/dev/null && $QA_COMMAND"

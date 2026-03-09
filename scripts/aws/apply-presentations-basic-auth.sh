#!/usr/bin/env bash
set -euo pipefail

: "${AWS_REGION:?Defina AWS_REGION}"
: "${DISTRIBUTION_ID:?Defina DISTRIBUTION_ID}"

MODE="${MODE:-enable}"
FUNCTION_NAME="${FUNCTION_NAME:-presentations-basic-auth}"
REALM="${REALM:-TechUser Presentations}"
TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

function_exists() {
  aws cloudfront describe-function \
    --name "$FUNCTION_NAME" \
    --stage DEVELOPMENT \
    --region "$AWS_REGION" \
    >/dev/null 2>&1
}

create_or_update_function() {
  : "${BASIC_AUTH_USER:?Defina BASIC_AUTH_USER para habilitar auth}"
  : "${BASIC_AUTH_PASSWORD:?Defina BASIC_AUTH_PASSWORD para habilitar auth}"

  local expected
  expected="Basic $(printf '%s:%s' "$BASIC_AUTH_USER" "$BASIC_AUTH_PASSWORD" | base64 | tr -d '\n')"

  local realm_value
  realm_value=$(printf 'Basic realm="%s"' "$REALM")

  cat > "$TMP_DIR/function.js" <<JS
function handler(event) {
  var request = event.request;
  var headers = request.headers || {};
  var expected = ${expected@Q};
  var realm = ${realm_value@Q};
  if (!headers.authorization || headers.authorization.value !== expected) {
    return {
      statusCode: 401,
      statusDescription: 'Unauthorized',
      headers: {
        'www-authenticate': { value: realm },
        'cache-control': { value: 'no-store' }
      }
    };
  }
  return request;
}
JS

  if function_exists; then
    local etag
    etag="$(aws cloudfront describe-function \
      --name "$FUNCTION_NAME" \
      --stage DEVELOPMENT \
      --region "$AWS_REGION" \
      --query 'ETag' \
      --output text)"

    aws cloudfront update-function \
      --name "$FUNCTION_NAME" \
      --if-match "$etag" \
      --function-config "Comment=Basic auth gate for presentations,Runtime=cloudfront-js-1.0" \
      --function-code "fileb://$TMP_DIR/function.js" \
      --region "$AWS_REGION" \
      >/dev/null
  else
    aws cloudfront create-function \
      --name "$FUNCTION_NAME" \
      --function-config "Comment=Basic auth gate for presentations,Runtime=cloudfront-js-1.0" \
      --function-code "fileb://$TMP_DIR/function.js" \
      --region "$AWS_REGION" \
      >/dev/null
  fi

  local publish_etag function_arn
  publish_etag="$(aws cloudfront describe-function \
    --name "$FUNCTION_NAME" \
    --stage DEVELOPMENT \
    --region "$AWS_REGION" \
    --query 'ETag' \
    --output text)"

  function_arn="$(aws cloudfront publish-function \
    --name "$FUNCTION_NAME" \
    --if-match "$publish_etag" \
    --region "$AWS_REGION" \
    --query 'FunctionSummary.FunctionMetadata.FunctionARN' \
    --output text)"

  printf '%s' "$function_arn"
}

update_distribution() {
  local function_arn="$1"
  local dist_json="$TMP_DIR/dist.json"
  local dist_cfg="$TMP_DIR/dist-config.json"
  local updated_cfg="$TMP_DIR/dist-config-updated.json"
  local etag

  aws cloudfront get-distribution-config \
    --id "$DISTRIBUTION_ID" \
    --region "$AWS_REGION" \
    > "$dist_json"

  etag="$(jq -r '.ETag' "$dist_json")"
  jq '.DistributionConfig' "$dist_json" > "$dist_cfg"

  if [[ "$MODE" == "enable" ]]; then
    jq \
      --arg functionArn "$function_arn" \
      '
      .DefaultCacheBehavior.FunctionAssociations = (
        ((.DefaultCacheBehavior.FunctionAssociations // {Quantity:0,Items:[]}).Items // [])
        | map(select(.EventType != "viewer-request"))
        | . + [{EventType:"viewer-request",FunctionARN:$functionArn}]
        | {Quantity:length,Items:.}
      )
      ' "$dist_cfg" > "$updated_cfg"
  else
    jq \
      --arg functionArn "$function_arn" \
      '
      .DefaultCacheBehavior.FunctionAssociations = (
        ((.DefaultCacheBehavior.FunctionAssociations // {Quantity:0,Items:[]}).Items // [])
        | map(select(.FunctionARN != $functionArn))
        | if length == 0 then {Quantity:0} else {Quantity:length,Items:.} end
      )
      ' "$dist_cfg" > "$updated_cfg"
  fi

  aws cloudfront update-distribution \
    --id "$DISTRIBUTION_ID" \
    --if-match "$etag" \
    --distribution-config "file://$updated_cfg" \
    --region "$AWS_REGION" \
    >/dev/null
}

main() {
  local function_arn
  if [[ "$MODE" == "enable" ]]; then
    function_arn="$(create_or_update_function)"
    update_distribution "$function_arn"
    echo "Basic auth habilitado na distribuicao $DISTRIBUTION_ID com function $FUNCTION_NAME"
  elif [[ "$MODE" == "disable" ]]; then
    if function_exists; then
      function_arn="$(aws cloudfront describe-function \
        --name "$FUNCTION_NAME" \
        --stage LIVE \
        --region "$AWS_REGION" \
        --query 'FunctionSummary.FunctionMetadata.FunctionARN' \
        --output text 2>/dev/null || aws cloudfront describe-function \
        --name "$FUNCTION_NAME" \
        --stage DEVELOPMENT \
        --region "$AWS_REGION" \
        --query 'FunctionSummary.FunctionMetadata.FunctionARN' \
        --output text)"
      update_distribution "$function_arn"
      echo "Basic auth removido da distribuicao $DISTRIBUTION_ID"
    else
      echo "Function $FUNCTION_NAME nao existe; nada para remover"
    fi
  else
    echo "MODE invalido: $MODE. Use enable ou disable." >&2
    exit 1
  fi
}

main "$@"

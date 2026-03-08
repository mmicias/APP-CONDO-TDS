#!/usr/bin/env bash
set -euo pipefail

AWS_REGION="${AWS_REGION:-us-east-1}"
AMPLIFY_APP_ID="${AMPLIFY_APP_ID:?Defina AMPLIFY_APP_ID}"
AMPLIFY_BRANCH="${AMPLIFY_BRANCH:-main}"
AMPLIFY_JOB_TYPE="${AMPLIFY_JOB_TYPE:-RELEASE}"
WAIT_FOR_COMPLETION="${WAIT_FOR_COMPLETION:-true}"
POLL_INTERVAL_SEC="${POLL_INTERVAL_SEC:-15}"
MAX_POLLS="${MAX_POLLS:-80}"

JOB_ID=$(aws amplify start-job \
  --region "$AWS_REGION" \
  --app-id "$AMPLIFY_APP_ID" \
  --branch-name "$AMPLIFY_BRANCH" \
  --job-type "$AMPLIFY_JOB_TYPE" \
  --query 'jobSummary.jobId' \
  --output text)

WEB_URL=$(aws amplify get-branch \
  --region "$AWS_REGION" \
  --app-id "$AMPLIFY_APP_ID" \
  --branch-name "$AMPLIFY_BRANCH" \
  --query 'branch.webUrl' \
  --output text 2>/dev/null || true)

JOB_ARN=$(aws amplify get-job \
  --region "$AWS_REGION" \
  --app-id "$AMPLIFY_APP_ID" \
  --branch-name "$AMPLIFY_BRANCH" \
  --job-id "$JOB_ID" \
  --query 'job.summary.jobArn' \
  --output text 2>/dev/null || true)

printf 'AMPLIFY_APP_ID=%s\n' "$AMPLIFY_APP_ID"
printf 'AMPLIFY_BRANCH=%s\n' "$AMPLIFY_BRANCH"
printf 'AMPLIFY_JOB_ID=%s\n' "$JOB_ID"
if [ -n "$JOB_ARN" ] && [ "$JOB_ARN" != "None" ]; then
  printf 'AMPLIFY_JOB_ARN=%s\n' "$JOB_ARN"
fi
if [ -n "$WEB_URL" ] && [ "$WEB_URL" != "None" ]; then
  printf 'AMPLIFY_WEB_URL=%s\n' "$WEB_URL"
fi

if [ "$WAIT_FOR_COMPLETION" != "true" ]; then
  exit 0
fi

for ((i=1; i<=MAX_POLLS; i++)); do
  STATUS=$(aws amplify get-job \
    --region "$AWS_REGION" \
    --app-id "$AMPLIFY_APP_ID" \
    --branch-name "$AMPLIFY_BRANCH" \
    --job-id "$JOB_ID" \
    --query 'job.summary.status' \
    --output text)

  printf 'AMPLIFY_JOB_STATUS=%s\n' "$STATUS"

  case "$STATUS" in
    SUCCEED|PROVISIONING|RUNNING|PENDING)
      if [ "$STATUS" = "SUCCEED" ]; then
        exit 0
      fi
      sleep "$POLL_INTERVAL_SEC"
      ;;
    FAILED|CANCELLING|CANCELLED)
      echo "Deploy do Amplify falhou com status: $STATUS"
      aws amplify get-job \
        --region "$AWS_REGION" \
        --app-id "$AMPLIFY_APP_ID" \
        --branch-name "$AMPLIFY_BRANCH" \
        --job-id "$JOB_ID" \
        --output json
      exit 1
      ;;
    *)
      echo "Status inesperado do Amplify: $STATUS"
      aws amplify get-job \
        --region "$AWS_REGION" \
        --app-id "$AMPLIFY_APP_ID" \
        --branch-name "$AMPLIFY_BRANCH" \
        --job-id "$JOB_ID" \
        --output json
      exit 1
      ;;
  esac
done

echo "Timeout aguardando o deploy do Amplify concluir"
aws amplify get-job \
  --region "$AWS_REGION" \
  --app-id "$AMPLIFY_APP_ID" \
  --branch-name "$AMPLIFY_BRANCH" \
  --job-id "$JOB_ID" \
  --output json
exit 1

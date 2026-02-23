#!/usr/bin/env bash
set -euo pipefail

AWS_REGION="sa-east-1"
KMS_KEY_ID="alias/aws/ssm"
BASE="/app-condo-darly/prod/backend"

# Substitua valores antes de executar
aws ssm put-parameter --name "${BASE}/DATABASE_URL" --type SecureString --value "postgresql://app:CHANGEME@rds-endpoint:5432/appdb" --overwrite --key-id "${KMS_KEY_ID}" --region "${AWS_REGION}"
aws ssm put-parameter --name "${BASE}/JWT_SECRET" --type SecureString --value "CHANGE_ME_SUPER_SECRET" --overwrite --key-id "${KMS_KEY_ID}" --region "${AWS_REGION}"
aws ssm put-parameter --name "${BASE}/MAIL_HOST" --type SecureString --value "smtp.seuprovedor.com" --overwrite --key-id "${KMS_KEY_ID}" --region "${AWS_REGION}"
aws ssm put-parameter --name "${BASE}/MAIL_PORT" --type SecureString --value "587" --overwrite --key-id "${KMS_KEY_ID}" --region "${AWS_REGION}"
aws ssm put-parameter --name "${BASE}/MAIL_USER" --type SecureString --value "no-reply@seudominio.com" --overwrite --key-id "${KMS_KEY_ID}" --region "${AWS_REGION}"
aws ssm put-parameter --name "${BASE}/MAIL_PASS" --type SecureString --value "CHANGE_ME_MAIL_PASS" --overwrite --key-id "${KMS_KEY_ID}" --region "${AWS_REGION}"

echo "SSM bootstrap concluido."

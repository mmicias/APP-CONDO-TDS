# SSM / Secrets Manager Map - app-condo-darly

## Backend (Parameter Store suggested paths)
- `/app-condo-darly/prod/backend/DATABASE_URL`
- `/app-condo-darly/prod/backend/JWT_SECRET`
- `/app-condo-darly/prod/backend/MAIL_HOST`
- `/app-condo-darly/prod/backend/MAIL_PORT`
- `/app-condo-darly/prod/backend/MAIL_USER`
- `/app-condo-darly/prod/backend/MAIL_PASS`

## Non-secret envs (task definition)
- `NODE_ENV=production`
- `PORT=3001`
- `TRUST_PROXY=1`
- `ENABLE_SWAGGER=false`
- `CORS_ORIGIN=https://app.seudominio.com`

## Frontend
- Build-time env in CI/CD:
  - `VITE_API_URL=https://api.seudominio.com`

## Notes
- Use `SecureString` for all secret values.
- Scope IAM policy to `arn:aws:ssm:<REGION>:<ACCOUNT_ID>:parameter/app-condo-darly/prod/backend/*`.
- Rotate `JWT_SECRET` and DB credentials on a defined schedule.

# SSM / Secrets Manager Map - app-condo-darly

## Backend (Parameter Store suggested paths)
- `/app-condo-darly/<env>/backend/DATABASE_URL`
- `/app-condo-darly/<env>/backend/JWT_SECRET`
- `/app-condo-darly/<env>/backend/MAIL_HOST`
- `/app-condo-darly/<env>/backend/MAIL_PORT`
- `/app-condo-darly/<env>/backend/MAIL_USER`
- `/app-condo-darly/<env>/backend/MAIL_PASS`

## Non-secret envs (task definition)
- `NODE_ENV=production`
- `PORT=3001`
- `TRUST_PROXY=1`
- `ENABLE_SWAGGER=false`
- `ENABLE_MORADOR_MODULE=false` (Onda 1)
- `CORS_ORIGIN=https://app.seudominio.com`
- `FRONTEND_URL=https://app.seudominio.com`

## Frontend (build-time env in CI/CD)
- `VITE_API_URL=https://api.seudominio.com`
- `VITE_ENABLE_MORADOR_PORTAL=false` (Onda 1)
- `VITE_ENABLE_MORADOR_MODULE=false` (Onda 1)

## Notes
- Use `SecureString` for all secret values.
- Scope IAM policy to `arn:aws:ssm:<REGION>:<ACCOUNT_ID>:parameter/app-condo-darly/<env>/backend/*`.
- Rotate `JWT_SECRET` and DB credentials on a defined schedule.

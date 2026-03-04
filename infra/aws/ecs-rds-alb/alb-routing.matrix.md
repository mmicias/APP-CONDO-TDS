# ALB Matrix - app-condo-darly (ECS + RDS)

## DNS
- `app.seudominio.com` -> ALB principal (A/ALIAS)
- `api.seudominio.com` -> ALB principal (A/ALIAS)

## ACM
- Certificado unico cobrindo:
  - `app.seudominio.com`
  - `api.seudominio.com`

## Listener/Target Groups (ALB unico)
- Listener HTTP 80:
  - redirect 301 para HTTPS 443
- Listener HTTPS 443:
  - Regra `Host=api.seudominio.com` -> `tg-app-condo-darly-backend`
  - Regra default -> `tg-app-condo-darly-frontend`

## Target groups
- `tg-app-condo-darly-frontend`
  - Protocol: HTTP
  - Port: 80
  - Health check path: `/health`
  - Success codes: `200`
- `tg-app-condo-darly-backend`
  - Protocol: HTTP
  - Port: 3001
  - Health check path: `/health`
  - Success codes: `200`

## Security Groups
- `sg-alb`: inbound 80/443 from internet, outbound para `sg-frontend` e `sg-backend`
- `sg-frontend`: inbound 80 somente de `sg-alb`
- `sg-backend`: inbound 3001 somente de `sg-alb`
- `sg-rds`: inbound 5432 somente de `sg-backend`

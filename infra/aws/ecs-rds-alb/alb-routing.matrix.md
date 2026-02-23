# ALB Matrix - app-condo-darly (ECS + RDS)

## DNS
- `app.seudominio.com` -> ALB frontend (A/ALIAS)
- `api.seudominio.com` -> ALB backend (A/ALIAS)

## ACM
- Certificados:
  - `app.seudominio.com`
  - `api.seudominio.com`

## Listener/Target Group (frontend ALB)
- Listener: HTTPS 443
- Rule default: forward -> `tg-app-condo-darly-frontend`
- Target group:
  - Protocol: HTTP
  - Port: 80
  - Health check path: `/health`
  - Success codes: `200`

## Listener/Target Group (backend ALB)
- Listener: HTTPS 443
- Rule default: forward -> `tg-app-condo-darly-backend`
- Target group:
  - Protocol: HTTP
  - Port: 3001
  - Health check path: `/docs`
  - Success codes: `200-399`

## Security Groups
- `sg-alb-frontend`: inbound 443 from Internet, outbound to `sg-ecs-frontend`
- `sg-ecs-frontend`: inbound 80 only from `sg-alb-frontend`
- `sg-alb-backend`: inbound 443 from Internet (or only CDN/WAF), outbound to `sg-ecs-backend`
- `sg-ecs-backend`: inbound 3001 only from `sg-alb-backend`, outbound to `sg-rds`
- `sg-rds`: inbound 5432 only from `sg-ecs-backend`

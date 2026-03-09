app-condo-darly/
├── Makefile
├── docker-compose.yml
├── docker-compose.dev.yml
├── .env.example
├── .env.dev.example
├── backend/
│   ├── Dockerfile
│   ├── Dockerfile.dev
│   ├── .env.example
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   └── src/
│       ├── main.ts
│       ├── app.module.ts
│       ├── database/
│       └── modules/
├── frontend/
│   ├── Dockerfile
│   ├── Dockerfile.dev
│   ├── nginx.conf
│   ├── .env.example
│   └── src/
│       ├── App.tsx
│       ├── pages/
│       ├── services/
│       └── context/
├── docs/
│   ├── architecture.md
│   ├── camera-module-spec.md
│   ├── camera-module-qa-plan.md
│   ├── diagrams.html
│   ├── qa-local.md
│   ├── aws-deploy.md
│   └── structure.md
├── scripts/
│   └── qa-local.sh
└── infra/
    ├── aws/
    └── terraform/

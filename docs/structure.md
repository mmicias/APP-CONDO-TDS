app-condo-darly/
├── Makefile
├── README.md
├── docker-compose.yml
├── docker-compose.dev.yml
├── docker-compose.test.yml
├── amplify.yml
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── seed.ts
│   │   ├── seed.js
│   │   └── migrations/
│   └── src/
│       ├── app.module.ts
│       ├── common/
│       ├── database/
│       └── modules/
│           ├── anuncios/
│           ├── areas/
│           ├── auth/
│           ├── cameras/
│           ├── comunicados/
│           ├── condominios/
│           ├── estoque/
│           ├── lazer/
│           ├── morador/
│           ├── ocorrencias/
│           ├── ouvidoria/
│           ├── servicos-agendados/
│           ├── telefones-uteis/
│           ├── tranparencia/
│           ├── users/
│           ├── whatsapp-grupo/
│           └── zeladoria/
├── frontend/
│   ├── src/
│   │   ├── App.tsx
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── components/
│   │   └── utils/
│   ├── capacitor.config.json
│   └── vite.config.ts
├── docs/
│   ├── architecture.md
│   ├── current-status.md
│   ├── microservices-evolution.md
│   ├── aws-deploy.md
│   ├── mobile.md
│   ├── qa-local.md
│   ├── camera-module-spec.md
│   ├── camera-module-qa-plan.md
│   ├── camera-gateway-contract.md
│   ├── relatorios/
│   └── apresentacoes/
├── scripts/
│   ├── aws/
│   ├── load/
│   ├── mobile/
│   ├── qa-*.sh
│   └── generate_*.py
├── .github/
│   └── workflows/
│       ├── ci-qa.yml
│       ├── security-baseline.yml
│       ├── aws-deploy-ecs.yml
│       ├── aws-deploy-amplify-frontend.yml
│       ├── aws-deploy-ecs-production.yml
│       ├── aws-deploy-amplify-frontend-production.yml
│       ├── mobile-build-android-staging.yml
│       ├── publish-presentations.yml
│       └── presentations-basic-auth.yml
└── infra/
    ├── aws/
    └── terraform/
        ├── aws-amplify-frontend/
        └── aws-ecs-alb/

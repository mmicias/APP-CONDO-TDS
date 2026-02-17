condominio-app/
├── docker-compose.yml           # Roda tudo com 'docker-compose up'
├── .env                         # Variáveis sensíveis (DB_PASSWORD, JWT_SECRET)
├── backend/
│   ├── Dockerfile
│   ├── src/
│   │   ├── main.ts              # Setup inicial (Healthcheck & Swagger)
│   │   ├── modules/
│   │   │   ├── auth/            # Módulo de Autenticação (JWT)
│   │   │   │   ├── auth.service.ts
│   │   │   │   ├── auth.controller.ts
│   │   │   │   └── auth.module.ts
│   │   │   └── users/           # Módulo de Usuários (Moradores/Admin)
│   │   │       ├── user.entity.ts
│   │   │       └── users.service.ts
├── frontend/
│   ├── src/
│   │   ├── services/
│   │   │   └── api.ts           # Configuração do Axios
│   │   ├── context/
│   │   │   └── AuthContext.tsx  # Estado Global do Login
│   │   ├── pages/
│   │   │   └── Login.tsx        # O formulário moderno
│   │   └── App.tsx              # Gerenciador de rotas
└── infra/
    └── terraform/
        └── main.tf              # Script para subir na Hostinger
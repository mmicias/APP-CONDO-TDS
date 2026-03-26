# Homologação DEV Local - 2026-03-22

## Escopo

Validação local dos perfis prioritários antes de qualquer promoção para `staging`:

- `ADMIN`
- `MORADOR`
- `ZELADOR`

Base usada:

- ambiente `DEV` via Docker
- migrations aplicadas
- seed de demo aplicada

## Preparação executada

- `make dev-up`
- `make dev-migrate`
- `make dev-seed`

Seed confirmada com credenciais de demo:

- `admin@condo.com` / `admin123`
- `marina.moradora@condo.com` / `Morador@123`
- `ZELADOR-001` / `Zelador@123`

## Validação executada

Rodadas concluídas:

- `make qa` -> `PASS=95 FAIL=0`
- `make qa-lazer` -> `PASS=52 FAIL=0`
- `make qa-ui` -> `PASS=89 FAIL=0`
- `make qa-ui-login` -> `PASS=109 FAIL=0`
- `make qa-onda1` -> `PASS=56 FAIL=0`

## Achado importante corrigido nesta rodada

Foi identificado um bloqueio funcional real:

- `GET /condominios/current` respondia `403` para `MORADOR`
- `GET /condominios/current` respondia `403` para `ZELADOR`

Impacto:

- a página `Meu Condomínio` do morador perdia o contexto do condomínio ativo
- o dashboard do zelador também dependia desse contexto e ficava degradado

Correção aplicada:

- liberação de leitura do condomínio atual para `MORADOR` e `ZELADOR` em [backend/src/modules/condominios/condominios.controller.ts](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/backend/src/modules/condominios/condominios.controller.ts#L20)
- reforço do `qa-local` para validar `condominios/current` para `ADMIN`, `MORADOR` e `ZELADOR` em [scripts/qa-local.sh](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/scripts/qa-local.sh#L147)

Resultado após a correção:

- `MORADOR` -> `200`
- `ZELADOR` -> `200`
- rerun de `make qa` passou com `PASS=95 FAIL=0`

## Achado manual do ADMIN corrigido

Na primeira passada manual do `ADMIN`, apareceram dois ajustes de experiência:

- os cards de resumo do dashboard precisavam tratar `Ocorrências` como entrada única do módulo, sem duplicar navegação por status
- o botão `Voltar` das telas administrativas seguia o histórico sequencial do navegador em vez de retornar ao dashboard

Correção aplicada:

- consolidação dos cards do dashboard em uma entrada única de `Ocorrências`, com resumo por status dentro do card, em [frontend/src/pages/Dashboard.tsx](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/frontend/src/pages/Dashboard.tsx#L254)
- ajuste do helper de navegação para suportar retorno direto ao dashboard em [frontend/src/utils/navigation.ts](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/frontend/src/utils/navigation.ts#L1)
- adoção do retorno direto nas telas administrativas e compartilhadas do fluxo do `ADMIN`

Validação após a correção:

- `make qa-ui` -> `PASS=89 FAIL=0`
- `frontend: npm run build` -> ok

## Status por perfil

### ADMIN

Status: aprovado em validação técnica local

Cobertura confirmada:

- login
- entrada correta por portal
- dashboard
- usuários
- comunicados
- anúncios
- ocorrências
- zeladoria
- contatos e links
- lazer

### MORADOR

Status: aprovado em validação técnica local

Cobertura confirmada:

- login
- entrada correta por portal
- sessão/cookie/logout
- `Meu Condomínio`
- avisos do morador
- contatos e links
- lazer / áreas comuns
- ocorrências
- WhatsApp / solicitações relacionadas ao condomínio

### ZELADOR

Status: aprovado em validação técnica local

Cobertura confirmada:

- login
- entrada correta por portal
- contatos e links
- tarefas de zeladoria
- rotinas/checklist com evidência
- solicitações
- lazer / reservas do condomínio
- SSE dos fluxos operacionais

## Pendências antes de staging

Ainda vale fazer manualmente no navegador local:

- passada visual completa em mobile
- navegação real das telas por perfil com o roteiro de demo
- validação curta de microcopy final

Roteiro recomendado:

- `docs/homologacao-manual-dev.md`

## Rodada adicional de smoke test local

Data da rodada:

- `2026-03-22`

Endpoints confirmados nesta passada:

- `GET /health` -> `200`
- `GET /docs` -> `200`
- login por API funcionando para `ADMIN`, `MORADOR`, `ZELADOR`, `SINDICO_PROFISSIONAL` e `SUPER_ADMIN`
- `GET /auth/profile` funcionando nos 5 perfis
- `GET /condominios/current` funcionando para `ADMIN`, `MORADOR`, `ZELADOR` e `SINDICO_PROFISSIONAL`
- `GET /ocorrencias` funcionando para `ADMIN`, `MORADOR`, `ZELADOR` e `SINDICO_PROFISSIONAL`
- `GET /ouvidoria/meus-pedidos` funcionando para `MORADOR`
- `GET /ouvidoria` funcionando para `SINDICO_PROFISSIONAL`
- `GET /condominios/admin` funcionando para `SUPER_ADMIN`
- frontend local respondendo em `http://127.0.0.1:5173` nas rotas `/`, `/operacional/login`, `/morador/login`, `/administrativo/login`, `/plataforma/login`, `/meu-condominio`, `/morador/minha-unidade`, `/morador/mural`, `/morador/comunidade`, `/morador/contatos`, `/lazer` e `/regimento-interno`

### Achado novo desta rodada

Foi confirmada uma inconsistência entre o código local atual e o runtime que está respondendo no backend local:

- o source atual já define um mapa operacional mais alinhado ao Terra do Sol em [backend/src/modules/zeladoria/constants/locais-condominio.ts](/home/mmicias/Techuser/Projetos/APP_Condomínio/app-condo-darly/backend/src/modules/zeladoria/constants/locais-condominio.ts)
- porém a API ativa em `GET /lazer/locais-condominio` ainda devolveu a lista antiga com itens como `Salão de Festas 1`, `Salão de Festas 2`, `Coworking`, `Redário`, `Horta Vertical` e `Compartimento de Gás 1/2/3`
- `GET /lazer/areas-comuns?includeInactive=true` também não refletiu o seed esperado mais novo da `Piscina`, retornando somente `Churrasqueira`, `Salão de festas` e uma área QA inativa

Evidência de ambiente:

- `backend/dist` está pertencendo a `nobody:nogroup`, impedindo `npm run start:dev` de recompilar localmente
- a tentativa de subir um backend novo em watch falhou com `EACCES` ao limpar `backend/dist/prisma`

Leitura prática:

- o frontend que está rodando em `5173` reflete o código novo
- a API disponível em `3001` está saudável e autenticando corretamente
- mas essa API não parece estar servindo integralmente o código backend mais recente desta branch

Impacto para homologação:

- a rodada atual vale como smoke test de disponibilidade e autenticação
- ela não vale ainda como homologação final fiel do estado mais novo do backend
- antes de fechar a homologação funcional do Terra do Sol, é necessário alinhar o runtime do backend com o source atual e reaplicar a seed mais nova

### Situação após realinhamento do ambiente

O runtime local foi realinhado com sucesso usando o fluxo do próprio projeto:

- `make dev-up`
- `make dev-migrate`
- `make dev-seed`

Resultado confirmado depois do rebuild do compose:

- `GET /health` continuou saudável
- frontend Docker respondeu em `http://127.0.0.1:5173`
- `GET /lazer/areas-comuns?includeInactive=true` passou a refletir o seed novo com:
  - `Churrasqueira` com metadados completos
  - `Salão de festas` com metadados completos
  - `Piscina` como área `PISCINA`, sem reserva e com capacidade/orientações
- `GET /lazer/locais-condominio` passou a refletir o mapa operacional novo do Terra do Sol, sem os resíduos antigos como `Coworking`, `Redário`, `Horta Vertical` e os dois salões duplicados

Leitura final da rodada:

- o bloqueio encontrado era de ambiente/runtime defasado
- o código atual da branch está coerente com a API e com o seed depois do rebuild do stack DEV
- a homologação manual pode seguir a partir do frontend em `localhost:5173` com muito mais confiança

## Conclusão

O ambiente `DEV local` está tecnicamente consistente para seguir evoluindo sem subir para `staging` ainda.

No momento:

- backend local está saudável
- seed de demo está utilizável
- perfis prioritários estão validados tecnicamente
- entrada dos portais e fluxos Onda1 estão validados
- a principal lacuna funcional encontrada nesta rodada já foi corrigida

Recomendação:

- continuar fechamento em `DEV`
- fazer a homologação manual final por perfil
- promover para `staging` apenas depois dessa passada visual/funcional curta

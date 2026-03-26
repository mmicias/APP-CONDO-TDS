# Checklist Final de Deploy da Demo

## Objetivo

Padronizar a promoção da demo do `Condomínio Terra do Sol` para `staging` e, depois, para `prod`, com ordem de execução clara, checagens mínimas e rollback curto.

## Escopo

Usar esta checklist quando a entrega envolver qualquer um dos itens abaixo:

- ajustes do portal do morador
- mudanças de regra de negócio em backend
- mudanças de frontend web
- atualização de flags da demo
- geração de APK Android de `staging`

## Pré-check local obrigatório

Antes de qualquer deploy:

1. garantir que a branch `dev` está pronta para PR em `main`
2. garantir que a documentação manual de teste está coerente
3. rodar:

```bash
make qa-predeploy
```

Critério de saída:

- `PASS=14 FAIL=0`
- sem erro de build no frontend
- sem erro de `tsc` no backend

Se o ambiente isolado estiver indisponível, usar:

```bash
make qa-predeploy-docker
```

## Ordem correta por tipo de mudança

### Backend apenas

Executar:

1. `CI QA`
2. `Staging | ECS App Deploy`
3. homologação curta em `staging`

### Frontend web apenas

Executar:

1. `CI QA`
2. `Staging | ECS App Deploy`
3. homologação curta em `staging`

### Full-stack web

Executar nesta ordem:

1. `CI QA`
2. `Staging | ECS App Deploy`
3. homologação curta em `staging`

### Mobile Android

Quando a versão web/API de `staging` já estiver aprovada:

1. `Staging | Android App Build`
2. instalar APK gerado
3. validar login, tenant e navegação principal em dispositivo real

## Variáveis e flags críticas

Conferir no environment do GitHub antes do deploy:

- `API_URL`
- `AWS_REGION`
- `AWS_ACCOUNT_ID`
- `PROJECT_NAME`
- `VITE_ENABLE_MORADOR_MODULE`
- `VITE_ENABLE_MORADOR_PORTAL`
- `VITE_ENABLE_THEME_TOGGLE`
- `VITE_ENABLE_ESTOQUE_MODULE`
- `VITE_ENABLE_CAMERA_MODULE`
- `VITE_WHATSAPP_GRUPO_MORADORES`
- `VITE_WHATSAPP_CASA_PLAN`
- `VITE_WEATHER_LAT`
- `VITE_WEATHER_LON`
- `VITE_WEATHER_LOCATION_LABEL`

Regra prática para demo atual:

- `VITE_ENABLE_CAMERA_MODULE=false`, salvo quando houver gateway real disponível
- OTP por telefone só deve ser ativado se fizer parte do roteiro da apresentação
- frontend público congelado em ECS/ALB
- trilha do Amplify congelada antes da demo

## Sequência recomendada para a demo

### Subida em staging

1. garantir `CI QA` verde em `dev`
2. abrir PR de `dev` para `main`
3. aguardar `CI QA` e `Security Baseline` no PR
4. fazer merge em `main`
5. deixar o deploy de `staging` rodar via workflow do PR mergeado
6. executar `Staging | Android App Build` apenas se houver rodada mobile
7. validar roteiro da demo em `staging`

### Subida em produção

Pré-condições:

- mesma revisão já aprovada em `staging`
- confirmação funcional do roteiro crítico
- aprovação explícita para `prod`

Executar:

1. `Production | ECS App Deploy`
3. smoke test rápido

## Smoke test pós-deploy

Executar pelo menos:

1. login `ADMIN`
2. login `MORADOR`
3. portal do morador
4. ocorrências
5. ouvidoria
6. áreas comuns e reservas
7. troca de condomínio para `SINDICO_PROFISSIONAL`, quando fizer parte do roteiro

Referências de apoio:

- `docs/homologacao-funcional.md`
- `docs/homologacao-manual-dev.md`
- `docs/demo.md`
- `docs/legacy/migration/github-actions-new-repo-bootstrap.md`

## Freeze atual

Antes da demo, manter:

- `app.tds.techuser.com.br` servido pelo ALB/ECS
- `api.tds.techuser.com.br` servido pelo ALB/ECS
- workflow do Amplify apenas como trilha pausada de investigação

## Rollback curto

Se o problema for apenas frontend:

1. reexecutar `Staging | ECS App Deploy` com a última imagem aprovada
2. confirmar que `app.tds.techuser.com.br` continua apontando para o ALB

Se o problema for backend ou full-stack:

1. identificar a imagem anterior aprovada
2. reexecutar o deploy ECS com a `image_tag` anterior
3. validar `/health`
4. validar login e fluxo crítico

Se o incidente for só de custo/operação em `staging`:

1. usar `Staging | Suspend and Resume`
2. ou usar:

```bash
bash scripts/aws/stop-staging.sh
```

Para retomar:

```bash
bash scripts/aws/start-staging.sh
```

## Critério de pronto para deploy

Pode subir quando todos os itens abaixo estiverem verdadeiros:

- QA local atualizado e verde
- docs de homologação coerentes com o comportamento atual
- flags da demo conferidas
- ordem de deploy definida conforme o tipo de mudança
- rollback conhecido antes da publicação

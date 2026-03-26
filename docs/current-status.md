# Status Atual da Solução

## Resumo executivo

O `app-condo-darly` evoluiu de uma solução inicial para uma plataforma condominial modular com escopo operacional e administrativo ampliado.

Hoje a solução está em estágio de estabilização avançada para `staging`, com trilha de publicação, QA e documentação já consolidadas.

## O que está pronto

### Perfis

- Morador
- Zelador
- Síndico local
- Administrador
- Plataforma

### Domínios funcionais

- autenticação e onboarding
- multi-condomínio
- usuários
- comunicados
- anúncios
- ocorrências
- ouvidoria
- avisos do morador
- zeladoria
- rotinas zeladoria
- estoque
- serviços agendados
- lazer
- WhatsApp grupo
- câmeras em primeira fase

### Infra e entrega

- ECS para API
- ECS para frontend público da demo
- Android staging build
- S3 + CloudFront para apresentações
- OIDC GitHub -> AWS

## O que está estabilizado

- rotas de login separadas
- isolamento por condomínio
- fluxos administrativos principais
- QA pre-deploy completo
- materiais institucionais e comerciais
- `app.tds.techuser.com.br` e `api.tds.techuser.com.br` operando em ECS/ALB

## O que ainda depende de fechamento final

- rodada manual final completa em `staging`
- ambiente AWS de `prod`
- configuração operacional final de produção
- gateway local real do módulo de câmeras
- investigação dedicada da trilha Amplify, hoje fora da operação ativa

## Classificação do produto

Este produto já não deve ser tratado como MVP.

Classificação mais adequada:

- plataforma SaaS condominial modular
- multi-tenant
- web + mobile
- com domínios operacionais integrados

## Próximo marco recomendado

1. checklist funcional final em `staging`
2. configuração do ambiente `prod`
3. provisionamento da conta AWS de produção
4. go-live controlado

# Evolução para Microserviços

## Pergunta central

É viável transformar a solução em microserviços?

Sim, é viável.

Mas a recomendação técnica **agora** não é migrar imediatamente para microserviços. O melhor desenho no estágio atual é manter a solução como **monólito modular** e preparar fronteiras claras para extração futura.

## Por que não migrar agora

Hoje o produto já é robusto, mas a complexidade operacional ainda não justifica o custo completo de microserviços.

Impactos imediatos de uma migração prematura:

- aumento forte de complexidade de deploy
- observabilidade mais cara
- necessidade de contratos entre serviços
- latência entre domínios
- duplicação de autenticação, RBAC e contexto de tenant
- maior custo de manutenção e debugging

## Quando faria sentido migrar

A mudança começa a fazer sentido quando houver pelo menos dois ou mais destes fatores:

- times separados por domínio
- crescimento forte de carga por módulo
- necessidade de deploy independente por domínio
- integrações externas mais intensas
- requisito de isolamento operacional por domínio

## Fronteiras naturais de extração

Se a solução evoluir para microserviços, as melhores fronteiras atuais seriam:

### 1. Auth + Tenant

- autenticação
- troca de tenant
- catálogo de condomínios
- perfis e vínculos

### 2. Operação condominial

- ocorrências
- ouvidoria
- comunicados
- anúncios
- avisos do morador

### 3. Zeladoria

- tarefas
- rotinas
- checklist
- notificações operacionais

### 4. Lazer e reservas

- piscina
- reservas
- lembretes

### 5. Câmeras

- catálogo
- autorização de stream
- auditoria
- integração com gateway local

## Impacto técnico da migração

### Banco

Hoje o banco é central e coerente para monólito modular.

Com microserviços, você teria que decidir entre:

- banco por serviço
- ou banco compartilhado em transição

A migração correta tende a exigir:

- eventos de integração
- consistência eventual em alguns fluxos
- revisão de chaves e contratos por domínio

### Segurança

O impacto é alto.

Será necessário:

- autenticação central
- trust entre serviços
- propagação do contexto de `tenantId`
- política de autorização entre domínios

### Deploy

Hoje:

- API única em ECS
- frontend público da demo em ECS/ALB
- Amplify mantido como trilha pausada de investigação

Com microserviços:

- múltiplos serviços ECS/Lambda/Kubernetes
- mais pipelines
- versionamento de contratos

### Observabilidade

Você precisará de:

- tracing distribuído
- correlação de logs
- métricas por serviço
- alertas por domínio

## Recomendação técnica atual

Ficar em **monólito modular**.

Mas com disciplina de arquitetura:

- módulos isolados por domínio
- DTOs e contratos bem definidos
- eventos internos bem identificados
- documentação de fronteiras
- sem acoplamento indevido de banco entre módulos

## Recomendação de roadmap

### Agora

- estabilizar `staging`
- fechar `prod`
- go-live

### Próxima fase

- monitorar carga real e gargalos
- medir crescimento por módulo
- identificar se `câmeras` ou `zeladoria` justificam extração

### Só depois

- extrair primeiro um domínio de alto desacoplamento:
  - `câmeras`
  - ou `lazer`

## Conclusão

Sim, a solução é viável para microserviços.

Mas a melhor decisão agora é:

- não migrar ainda
- preparar a arquitetura para extração futura
- preservar velocidade, clareza e custo operacional controlado

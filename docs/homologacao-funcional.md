# Homologação Funcional

## Objetivo

Padronizar uma rodada curta de validação manual depois do `CI QA` e antes de:

- apresentação de demo
- deploy em `staging`
- promoção para `prod`
- entrega de APK de `staging`

Esta checklist não substitui o QA automatizado. Ela cobre a última milha funcional:

- experiência por perfil
- navegação principal
- coerência visual
- validação do `tenant`
- confiança para aprovar a versão

## Quando usar

Usar esta checklist:

1. depois que o `CI QA` estiver verde
2. depois do ambiente estar preparado com `seed`
3. depois do deploy em `staging`, quando houver mudança relevante

## Pré-requisitos

- ambiente local ou `staging` no ar
- backend saudável em `/health`
- `seed` de demo aplicada
- credenciais válidas por perfil
- flags de demo definidas conforme o roteiro
- em `DEV` local, usar como referência oficial `http://localhost:5173` para frontend e `http://localhost:3001` para backend

Referências:

- preparação da demo: `docs/demo.md`
- QA técnico: `docs/qa-local.md`
- fluxo DevOps: `docs/devops-flow.md`

## Critério de aprovação

Considerar a versão aprovada quando:

- login funciona para os perfis afetados
- o `tenant` correto aparece nas telas principais
- os fluxos centrais do perfil funcionam sem erro visível
- não há quebra visual importante em desktop ou mobile
- o roteiro de demo ou homologação pode ser executado sem improviso

## Smoke geral

- [ ] abrir a aplicação web
- [ ] validar tela de login e entradas por perfil
- [ ] validar logout
- [ ] validar que não há erro visível de carregamento
- [ ] validar que o condomínio ativo está coerente
- [ ] validar que a navegação principal responde bem em desktop e mobile

## ADMIN

Credencial de referência:

- `admin@condo.com` / `admin123`

Checklist:

- [ ] login no portal administrativo
- [ ] dashboard abre sem erro e mostra contexto do condomínio ativo
- [ ] bloco `Resumo Operacional` carrega corretamente
- [ ] módulo de usuários abre e lista perfis
- [ ] módulo de comunicados abre e lista/publica conteúdo
- [ ] módulo de anúncios abre e lista/publica conteúdo
- [ ] módulo de condomínio abre com dados do tenant ativo
- [ ] cadastro de áreas comuns permite definir tipo, localização, horário, capacidade, orientações e se aceita reserva
- [ ] cadastro de áreas comuns oferece modelos prontos para `Salão de festas`, `Churrasqueira` e `Piscina`
- [ ] apenas `Salão de festas` e `Churrasqueira` permanecem reserváveis por padrão inicial
- [ ] `Piscina` permanece como área informativa por padrão, sem reserva
- [ ] novas áreas comuns só entram como reserváveis quando `ADMIN` ou `SINDICO_PROFISSIONAL` marcarem essa opção
- [ ] locais operacionais padrão deixam de usar espaços genéricos antigos e ficam alinhados ao mapa básico do Terra do Sol
- [ ] módulo de telefones úteis abre e lista contatos
- [ ] módulo de lazer abre com áreas comuns e reservas
- [ ] módulo de estoque abre, quando a feature estiver habilitada
- [ ] módulo de serviços agendados abre
- [ ] módulo de ocorrências abre e lista itens
- [ ] módulo de zeladoria abre e mostra rotinas/checklist
- [ ] módulo de câmeras abre apenas se `VITE_ENABLE_CAMERA_MODULE=true`

## MORADOR

Credencial de referência:

- `marina.moradora@condo.com` / `Morador@123`

Checklist:

- [ ] login no portal do morador
- [ ] `Meu Condomínio` abre sem erro logo após o login
- [ ] `Meu Condomínio` funciona como portal principal do morador
- [ ] portal mostra apenas botões para cada tela principal do morador
- [ ] `Regimento Interno` abre dentro do app, sem depender de aba externa
- [ ] áreas comuns cadastradas pelo síndico aparecem como atalhos dinâmicos quando existirem
- [ ] cada área comum ativa abre uma página própria com as informações cadastradas
- [ ] a página detalhada `/morador/avisos` continua acessível pelos botões do portal
- [ ] fluxo `Piscina` mostra apenas status, recomendações e capacidade quando cadastrada
- [ ] fluxo `Reservas` mostra apenas áreas reserváveis, sem misturar piscina
- [ ] áreas informativas abrem sem agenda e mostram regras/localização/horário/capacidade quando existirem
- [ ] bloco `Comunidade` lista posts do mural comunitário
- [ ] `Comunidade` permite publicar achados e perdidos, doações e recados
- [ ] filtros e mudança de status dos posts funcionam sem erro
- [ ] bloco `Avisos da Unidade` permite registrar aviso
- [ ] bloco `Serviços e Contatos` mostra anúncios e canais úteis
- [ ] módulo de ocorrências abre e permite registrar item
- [ ] módulo de ouvidoria abre e mostra fluxo do morador
- [ ] módulo de lazer abre e mostra reservas/áreas
- [ ] layout fica navegável em largura mobile

## ZELADOR

Credencial de referência:

- `ZELADOR-001` / `Zelador@123`

Checklist:

- [ ] login no portal do zelador
- [ ] dashboard abre com hero e contexto operacional
- [ ] cards de `Leitura Rápida` carregam condomínio, piscina e suporte
- [ ] `Zeladoria` abre como entrada única do módulo
- [ ] visões internas de `Zeladoria` permitem alternar entre rotinas, histórico e solicitações
- [ ] `Estoque e Reabastecimento` abre quando a feature estiver habilitada
- [ ] `Solicitações do Zelador` abre quando estoque estiver desligado
- [ ] `Central de Ocorrências` abre sem erro
- [ ] `Agendamentos do Condomínio` abre sem erro
- [ ] bloco `Contatos e Serviços` renderiza sem quebra visual

## SÍNDICO PROFISSIONAL

Credencial de referência:

- `sindica@condo.com` / `Sindica@123`

Checklist:

- [ ] login no dashboard profissional
- [ ] visão consolidada da carteira carrega
- [ ] seletor de condomínio funciona
- [ ] troca de `tenant` atualiza o contexto sem inconsistência
- [ ] métricas por condomínio aparecem corretamente
- [ ] mural e blocos inferiores continuam funcionais após troca de tenant
- [ ] `Ocorrências` e `Ouvidoria` mantêm comportamento administrativo para `SINDICO_PROFISSIONAL`

## SUPER ADMIN

Credencial de referência:

- `plataforma@condo.com` / `Plataforma@123`

Checklist:

- [ ] login na entrada da plataforma
- [ ] catálogo global de condomínios abre
- [ ] listagem carrega sem erro
- [ ] navegação global da plataforma responde normalmente

## Mobile Web

Rodar pelo menos uma passada em largura reduzida:

- [ ] login continua utilizável
- [ ] hero principal não corta texto importante
- [ ] cards não estouram horizontalmente
- [ ] portal do morador continua utilizável em largura reduzida
- [ ] grade de atalhos do portal continua clicável e legível em largura reduzida
- [ ] formulário e listagem do bloco `Comunidade` continuam utilizáveis no mobile
- [ ] tela de `Reservas` continua utilizável sem depender de rolagem horizontal como caminho principal
- [ ] blocos de contatos e links úteis quebram texto corretamente
- [ ] CTAs continuam clicáveis sem sobreposição

## APK Android de staging

Quando houver build mobile:

- [ ] instalar artefato gerado no GitHub Actions
- [ ] validar login
- [ ] validar tenant
- [ ] validar navegação principal do fluxo afetado
- [ ] validar integração com backend de `staging`
- [ ] validar uma passada em dispositivo real

## Registro da homologação

Registrar no PR, issue ou release note:

- data
- ambiente validado
- perfil testado
- responsável pela homologação
- resultado: `aprovado`, `aprovado com ressalvas` ou `reprovado`
- evidências, quando necessário

Modelo curto:

```text
Homologação funcional:
- ambiente: staging
- perfis: ADMIN, MORADOR, ZELADOR
- responsável: <nome>
- resultado: aprovado
- observações: sem bloqueios
```

## Go / No-Go

Pode seguir para demo ou deploy quando:

- `CI QA` estiver verde
- checklist dos perfis afetados estiver concluída
- não existir bug bloqueante em login, tenant ou fluxo principal

Deve parar a promoção quando:

- o login falhar para um perfil crítico
- houver quebra visual forte em mobile ou desktop
- o `tenant` ativo estiver incorreto
- o mural comunitário do morador falhar ao listar ou publicar posts
- o fluxo principal do perfil estiver inconsistente

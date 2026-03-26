# Homologação Manual DEV Local

## Objetivo

Executar uma passada manual curta no navegador local, perfil por perfil, antes de promover qualquer versão para `staging`.

Este roteiro foi pensado para complementar:

- `docs/homologacao-funcional.md`
- `docs/relatorios/homologacao-dev-local-2026-03-22.md`

## Ambiente local

- stack oficial de homologação local: Docker Compose do projeto
- frontend: `http://localhost:5173`
- backend base: `http://localhost:3001`
- healthcheck do backend: `http://localhost:3001/health`
- swagger: `http://localhost:3001/docs`
- usar `5173` e `3001` como referência da rodada manual; evitar validar em portas paralelas temporárias

## Perfis e acessos

### ADMIN

- URL: `http://localhost:5173/operacional/login`
- usuário: `admin@condo.com`
- senha: `admin123`

### MORADOR

- URL: `http://localhost:5173/morador/login`
- usuário: `marina.moradora@condo.com`
- senha: `Morador@123`

### ZELADOR

- URL: `http://localhost:5173/operacional/login`
- matrícula: `ZELADOR-001`
- senha: `Zelador@123`

### SINDICO_PROFISSIONAL

- URL: `http://localhost:5173/administrativo/login`
- usuário: `sindica@condo.com`
- senha: `Sindica@123`

### SUPER_ADMIN

- URL: `http://localhost:5173/plataforma/login`
- usuário: `plataforma@condo.com`
- senha: `Plataforma@123`

## Roteiro rápido

Tempo sugerido:

- saúde da API: 1 minuto
- `ADMIN`: 5 a 7 minutos
- `MORADOR`: 5 a 7 minutos
- `ZELADOR`: 4 a 6 minutos
- `SINDICO_PROFISSIONAL`: 4 a 6 minutos
- `SUPER_ADMIN`: 3 a 5 minutos
- mobile visual: 3 minutos

## Controle de execução

Marcar com `x` conforme cada bloco for concluído:

- [ ] saúde da API validada
- [ ] `ADMIN` validado
- [ ] `MORADOR` validado
- [ ] `ZELADOR` validado
- [ ] `SINDICO_PROFISSIONAL` validado
- [ ] `SUPER_ADMIN` validado
- [ ] mobile visual validado
- [ ] homologação local concluída

## Saúde da API

### 1. Backend e documentação

- [ ] abrir `http://localhost:3001/health`
- [ ] confirmar retorno saudável da API
- [ ] abrir `http://localhost:3001/docs`
- [ ] confirmar carregamento da documentação Swagger

Esperado:

- [ ] `GET /health` responde sem erro
- [ ] o backend está acessível no ambiente local
- [ ] a documentação abre normalmente
- [ ] a homologação pode seguir para os testes por perfil

## ADMIN

### 1. Login

Credencial usada:

- `admin@condo.com / admin123`

- [ ] abrir `http://localhost:5173/operacional/login`
- [ ] confirmar que a tela operacional exibe os cards de `ADMIN` e `ZELADOR`
- [ ] selecionar o card `ADMIN`
- [ ] selecionar o condomínio `Condomínio Terra do Sol`
- [ ] entrar com `admin@condo.com / admin123`

Esperado:

- [ ] login concluído sem erro
- [ ] redirecionamento para dashboard administrativo
- [ ] contexto do condomínio ativo visível

Observação:

- `http://localhost:5173/administrativo/login` é a entrada do `SINDICO_PROFISSIONAL`, não do `ADMIN`

### 2. Dashboard

- [ ] validar hero do topo
- [ ] validar bloco `Resumo Operacional`
- [ ] validar atalhos principais

Esperado:

- [ ] cards carregam sem quebra visual
- [ ] sem erro aparente de carregamento
- [ ] dashboard mostra contexto do condomínio correto
- [ ] indicadores do painel aparecem como leitura rápida, sem competir com os atalhos do topo
- [ ] entradas de navegação ficam concentradas nos atalhos e módulos do dashboard

### 3. Fluxos principais

Abrir e validar rapidamente:

- [ ] `Usuários`
- [ ] `Comunicados`
- [ ] `Anúncios`
- [ ] `Condomínio`
- [ ] `Contatos e Links`
- [ ] `Lazer`
- [ ] `Ocorrências`
- [ ] `Zeladoria`
- [ ] `Serviços Agendados`

Esperado:

- [ ] telas abrem sem erro
- [ ] listagens carregam
- [ ] o botão `Voltar` retorna ao dashboard do `ADMIN`

### 4. Cadastro de Áreas Comuns

- [ ] abrir `Condomínio`
- [ ] localizar o bloco/cadastro de áreas comuns
- [ ] validar as áreas seed do Terra do Sol
- [ ] cadastrar uma área comum de teste com `nome`, `tipo`, `localização`, `horário`, `capacidade`, `orientações` e decisão de reserva

Esperado:

- [ ] o formulário oferece modelos prontos para `Salão de festas`, `Churrasqueira` e `Piscina`
- [ ] o seed local já traz `Salão de festas`, `Churrasqueira` e `Piscina`
- [ ] apenas `Salão de festas` e `Churrasqueira` começam como reserváveis por padrão inicial
- [ ] `Piscina` fica informativa, sem reserva
- [ ] novas áreas comuns só viram reserváveis quando `ADMIN` ou `SINDICO_PROFISSIONAL` marcarem essa opção
- [ ] após salvar, a área ativa passa a aparecer como atalho para o morador

## MORADOR

### 1. Login

Credencial usada:

- `marina.moradora@condo.com / Morador@123`

- [ ] abrir `http://localhost:5173/morador/login`
- [ ] entrar com `marina.moradora@condo.com / Morador@123`

Esperado:

- [ ] login concluído sem erro
- [ ] portal `Meu Condomínio` abre normalmente

### 2. Portal Inicial

- [ ] validar a tela inicial do morador após o login
- [ ] localizar os botões principais do portal
- [ ] abrir pelo menos 4 botões do portal

Esperado:

- [ ] o morador entra direto no portal principal em `Meu Condomínio`
- [ ] o portal mostra somente atalhos principais, sem virar página de conteúdo longo
- [ ] existem botões para `Minha Unidade`, `Reservas`, `Piscina`, `Mural de Avisos`, `Contatos`, `Achados e Perdidos`, `Classificados`, `Central de Ocorrências`, `Ouvidoria` e `Regimento Interno`
- [ ] áreas comuns cadastradas pelo síndico aparecem como atalhos dinâmicos quando existirem
- [ ] cada área comum ativa abre sua própria página no módulo de lazer
- [ ] o botão `Regimento Interno` abre dentro do app, sem depender de nova aba externa
- [ ] a tela inicial do morador fica enxuta, apenas com botões de acesso
- [ ] a navegação entra na rota correta sem depender de dashboard separado

### 2.1. Locais Operacionais do Condomínio

- [ ] acessar módulos operacionais que dependem de locais do condomínio
- [ ] validar seleção de locais em serviços agendados, zeladoria e fluxos similares

Esperado:

- [ ] a lista fixa não mostra mais espaços genéricos antigos como `Coworking`, `Redário` ou `Horta Vertical`
- [ ] os locais operacionais padrão ficam alinhados ao Terra do Sol, com itens como `Salão de festas`, `Churrasqueira`, `Piscina`, `Portaria`, `Estacionamento`, `Casa de bombas`, `Reservatório superior`, `Central de gás` e blocos
- [ ] áreas comuns cadastradas dinamicamente pelo síndico continuam aparecendo junto dos locais operacionais

### 3. Central Detalhada do Condomínio

Validar a página detalhada acessada pelos botões do portal:

- [ ] abrir `/morador/avisos`
- [ ] resumo do condomínio e contexto geral
- [ ] `Áreas e Reservas`
- [ ] `Achados e Perdidos e Comunidade`
- [ ] `Avisos da Unidade`
- [ ] `Serviços e Contatos`

Esperado:

- [ ] a tela detalhada abre sem substituir o portal inicial
- [ ] o resumo principal mostra condomínio, mural e contexto
- [ ] `Áreas e Reservas` mostra áreas e caminho para lazer
- [ ] `Achados e Perdidos e Comunidade` mostra posts demo de moradores
- [ ] a comunidade permite publicar `achados e perdidos`, `doações` e recados
- [ ] filtros por categoria e status funcionam sem recarregar com erro
- [ ] o próprio morador consegue encerrar um post publicado
- [ ] `Avisos da Unidade` permite registrar aviso
- [ ] `Serviços e Contatos` mostra anúncios e canais úteis

### 4. Fluxo específico da Comunidade

- [ ] localizar o bloco `Achados e Perdidos e Comunidade`
- [ ] confirmar que existem posts demo carregados
- [ ] publicar um post simples de teste em `Achados e perdidos`
- [ ] validar se o post aparece na listagem
- [ ] aplicar filtro por `Achados e perdidos`
- [ ] marcar o post como `Encerrado`

Esperado:

- [ ] post é salvo sem erro
- [ ] listagem atualiza corretamente
- [ ] filtros mantêm coerência de resultados
- [ ] status do post muda para `Encerrado`
- [ ] contexto do condomínio continua correto após publicar/filtrar

### 5. Piscina e Reservas

- [ ] abrir o botão `Piscina` no portal
- [ ] abrir o botão `Reservas` no portal
- [ ] abrir uma área reservável, como `Salão de festas` ou `Churrasqueira`

Esperado:

- [ ] `Piscina` mostra status de uso e recomendações, sem agenda de reserva
- [ ] `Piscina` mostra capacidade quando essa informação estiver cadastrada
- [ ] `Reservas` lista apenas áreas marcadas como reserváveis
- [ ] `Reservas` não mistura a piscina com áreas agendáveis
- [ ] áreas informativas mostram dados como localização, horário, capacidade e orientações
- [ ] áreas reserváveis mostram agenda e formulário de reserva

### 6. Fluxos principais

Abrir e validar rapidamente:

- [ ] `Central de Ocorrências`
- [ ] `Ouvidoria`
- [ ] `Lazer`

Esperado:

- [ ] telas abrem sem erro
- [ ] dados carregam
- [ ] sem inconsistência de tenant

## ZELADOR

### 1. Login

Credencial usada:

- `ZELADOR-001 / Zelador@123`

- [ ] abrir `http://localhost:5173/operacional/login`
- [ ] entrar com `ZELADOR-001 / Zelador@123`

Esperado:

- [ ] login concluído sem erro
- [ ] dashboard operacional abre normalmente

### 2. Dashboard

- [ ] validar hero do topo
- [ ] validar cards de `Leitura Rápida`
- [ ] validar bloco `Fluxos Principais`

Esperado:

- [ ] contexto do condomínio aparece
- [ ] status operacional carrega
- [ ] sem quebra visual importante

### 3. Fluxos principais

Abrir e validar rapidamente:

- [ ] `Zeladoria`
- [ ] `Central de Ocorrências`
- [ ] `Agendamentos do Condomínio`
- [ ] `Contatos e Serviços`

Esperado:

- [ ] `Zeladoria` concentra rotinas, histórico e solicitações da administração
- [ ] filtros/visões internas do módulo funcionam corretamente
- [ ] painel mantém coerência visual

## SINDICO_PROFISSIONAL

### 1. Login

Credencial usada:

- `sindica@condo.com / Sindica@123`

- [ ] abrir `http://localhost:5173/administrativo/login`
- [ ] entrar com `sindica@condo.com / Sindica@123`

Esperado:

- [ ] login concluído sem erro
- [ ] dashboard profissional abre normalmente
- [ ] carteira de condomínios fica disponível para navegação

### 2. Dashboard

- [ ] validar hero do topo
- [ ] validar seletor de condomínio
- [ ] validar métricas e blocos inferiores

Esperado:

- [ ] contexto consolidado aparece sem erro
- [ ] troca de condomínio atualiza o tenant visível
- [ ] dashboard permanece coerente após alternar entre condomínios

### 3. Fluxos principais

Abrir e validar rapidamente:

- [ ] trocar entre `Condomínio Terra do Sol` e `Condomínio Vila das Palmeiras`
- [ ] validar atualização dos indicadores
- [ ] validar atalhos e módulos após troca de tenant
- [ ] abrir `Ocorrências` e validar visão administrativa
- [ ] abrir `Ouvidoria` e validar listagem/resposta administrativa

Esperado:

- [ ] seletor funciona sem inconsistência
- [ ] o condomínio ativo muda corretamente
- [ ] a navegação continua funcional após a troca
- [ ] `SINDICO_PROFISSIONAL` enxerga fluxo administrativo nesses módulos, sem cair em visão limitada de morador

## SUPER_ADMIN

### 1. Login

Credencial usada:

- `plataforma@condo.com / Plataforma@123`

- [ ] abrir `http://localhost:5173/plataforma/login`
- [ ] entrar com `plataforma@condo.com / Plataforma@123`

Esperado:

- [ ] login concluído sem erro
- [ ] portal da plataforma abre normalmente
- [ ] catálogo global de condomínios fica visível

### 2. Catálogo da plataforma

- [ ] validar listagem principal
- [ ] validar carregamento dos condomínios
- [ ] validar navegação da plataforma

Esperado:

- [ ] listagem abre sem erro
- [ ] os condomínios aparecem no catálogo
- [ ] a navegação global responde normalmente

## Mobile visual

Rodar uma passada final no navegador com largura reduzida:

- [ ] `390px`
- [ ] `430px`

Validar:

- [ ] login continua utilizável
- [ ] `Meu Condomínio` continua utilizável em tela única
- [ ] portal do morador mantém grade de atalhos utilizável
- [ ] o bloco da comunidade continua acessível sem esforço
- [ ] hero não corta conteúdo importante
- [ ] cards não estouram horizontalmente
- [ ] botões continuam clicáveis
- [ ] formulário da comunidade não quebra no mobile
- [ ] tela de `Reservas` continua usável sem depender de rolagem horizontal como caminho principal
- [ ] blocos de contatos quebram texto corretamente

## Registro sugerido

Usar este modelo ao final:

```text
Homologação manual DEV local
- data: 2026-03-22
- perfis: ADMIN, MORADOR, ZELADOR, SINDICO_PROFISSIONAL, SUPER_ADMIN
- resultado: aprovado | aprovado com ressalvas | reprovado
- bloqueios: nenhum | listar
- observações: texto curto
```

## Go / No-Go local

Pode seguir para `staging` quando:

- roteiro acima rodar sem bloqueios
- login e tenant estiverem corretos
- não houver quebra visual importante
- fluxos centrais dos perfis validados estiverem coerentes

Não promover quando:

- algum perfil crítico falhar no login
- `Meu Condomínio` ou dashboard do zelador perder contexto
- o dashboard do síndico profissional falhar na troca de condomínio
- o catálogo do super admin abrir com erro
- a comunidade do morador falhar ao listar ou publicar posts
- dashboard administrativo abrir com erro funcional
- mobile estiver com quebra relevante de navegação

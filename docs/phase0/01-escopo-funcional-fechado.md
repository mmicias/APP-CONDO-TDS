# Fase 0 - Escopo Funcional Fechado (Admin x Zelador)

Data de consolidacao: 27/02/2026

## 1. Objetivo do escopo

Definir de forma fechada o comportamento dos modulos `Admin/Sindico` e `Zelador`, incluindo:
- formulario de solicitacao da tarefa
- fluxo de execucao
- notificacoes push obrigatorias
- segregacao total de modulos por perfil
- requisitos de seguranca e retencao de 30 dias

## 2. Perfis e atores

- `ADMIN` (Sindico/Administracao): cria, acompanha e avalia tarefa
- `ZELADOR`: recebe, executa e finaliza tarefa
- `MORADOR`: modulo separado para fase posterior de integracao

## 2.1 Entrada na tela de login (portal por perfil)

A tela de login deve apresentar opcoes explicitas por portal:
- `Login Morador` (visivel apenas para acesso de Morador)
- `Login Zelador` (visivel apenas para acesso de Zelador)
- `Login Sindico` (visivel apenas para acesso de Admin/Sindico)

Regra de autenticacao:
- ao tentar autenticar, o backend valida credenciais + portal selecionado
- se o usuario tentar entrar em portal diferente do perfil, o acesso deve ser negado

## 3. Campos obrigatorios e opcionais

## 3.1 Criacao da tarefa (Admin)

Campos:
- `titulo` (obrigatorio)
- `descricaoSolicitacao` (obrigatorio)
- `local` (obrigatorio, lista fixa)
- `midiasSolicitacao[]` (opcional, foto/video)

Lista fixa de local:
- Salao de Festas 1
- Salao de Festas 2
- Playground
- Academia
- Coworking
- Espaco Pet
- Car Wash
- Piscina
- Quadra de esportes
- Redario
- Horta Vertical
- Estacionamento
- Caixa d'agua
- Compartimento de Gas 1
- Compartimento de Gas 2
- Compartimento de Gas 3
- Portaria Pedestre e Veiculos
- Bloco A
- Bloco B
- Bloco C
- Bloco D
- Bloco E
- Bloco F
- Bloco G

## 3.2 Relatorio de execucao (Zelador)

Campos em `FINALIZADA`:
- `startedAt` (automatico na mudanca para `TRABALHANDO`)
- `finishedAt` (automatico na mudanca para `FINALIZADA`)
- `descricaoExecucao` (obrigatorio)
- `observacaoExecucao` (obrigatorio com placeholder orientativo)
- `midiasAntes[]` (opcional, foto/video)
- `midiasDepois[]` (opcional, foto/video)

Placeholder de observacao:
- `Coloque aqui um relato sobre o motivo que impediu ou atrasou a execucao do seu servico.`

## 3.3 Avaliacao (Admin)

Campos:
- `avaliacaoNota` = `EXCELENTE` | `BOM` (obrigatorio)
- `avaliacaoComentario`:
  - obrigatorio quando `BOM`
  - opcional quando `EXCELENTE`

## 4. Fluxo de status (contrato funcional)

Status da tarefa:
1. `CRIADA` (interno, apos solicitacao do Admin)
2. `RECEBIDA` (quando o Zelador abrir/visualizar a tarefa)
3. `TRABALHANDO` (quando o Zelador iniciar)
4. `FINALIZADA` (quando o Zelador concluir)
5. `AVALIADA` (interno de negocio, apos avaliacao Admin)

Regra:
- O modulo do Zelador opera explicitamente os 3 status solicitados pelo cliente:
  - `RECEBIDA`
  - `TRABALHANDO`
  - `FINALIZADA`
- `CRIADA` e `AVALIADA` sao estados tecnicos para rastreabilidade.

## 5. Matriz de notificacao push (obrigatoria)

Eventos obrigatorios:
- Admin cria tarefa -> push para Zelador
- Zelador marca `RECEBIDA` -> push para Admin
- Zelador marca `TRABALHANDO` -> push para Admin
- Zelador marca `FINALIZADA` -> push para Admin
- Admin avalia tarefa -> push para Zelador

Conteudo minimo da notificacao:
- identificador da tarefa
- novo status
- local
- timestamp
- tenant/condominio

## 6. Segregacao de modulo (regra de negocio)

- `ADMIN` nao acessa UI operacional do `ZELADOR`
- `ZELADOR` nao acessa UI administrativa do `ADMIN`
- ambos enxergam apenas o que for permitido por role + tenant
- na estrategia de entrega faseada, o portal Morador pode ficar desabilitado por feature flag

## 7. Requisitos de seguranca associados

- autenticacao JWT + controle de sessao
- autorizacao por role e tenant
- validacao rigorosa de upload (tipo/tamanho/extensao)
- criptografia em transito (TLS) e em repouso (DB/S3)
- trilha de auditoria para mudanca de status e avaliacao

## 8. Requisito de retencao de dados

- dados de atividade de zeladoria devem ser mantidos por 30 dias
- apos 30 dias, executar descarte seguro de registros e midias vinculadas

## 9. Criterios de aceite da Fase 0

- escopo funcional fechado e sem conflitos entre modulo Admin e Zelador
- estados e transicoes definidos
- campos obrigatorios/opcionais definidos
- eventos de push obrigatorios definidos
- retencao de 30 dias definida
- regras de segregacao por perfil definidas

#!/usr/bin/env bash
set -u

DASHBOARD_FILE="${DASHBOARD_FILE:-frontend/src/pages/Dashboard.tsx}"
WEATHER_WIDGET_FILE="${WEATHER_WIDGET_FILE:-frontend/src/components/WeatherClockWidget.tsx}"
CENTRAL_FILE="${CENTRAL_FILE:-frontend/src/pages/AdminSolicitacoesCentral.tsx}"
ZELADORIA_FILE="${ZELADORIA_FILE:-frontend/src/pages/Zeladoria.tsx}"
CONDOMINIO_FILE="${CONDOMINIO_FILE:-frontend/src/pages/AdminCondominio.tsx}"
PLATFORM_FILE="${PLATFORM_FILE:-frontend/src/pages/PlatformCondominios.tsx}"
CAMERAS_FILE="${CAMERAS_FILE:-frontend/src/pages/Cameras.tsx}"
FEATURES_FILE="${FEATURES_FILE:-frontend/src/utils/features.ts}"
LAZER_FILE="${LAZER_FILE:-frontend/src/pages/LazerCondominio.tsx}"
TELEFONES_FILE="${TELEFONES_FILE:-frontend/src/pages/AdminTelefonesUteis.tsx}"
PORTAL_CONFIG_FILE="${PORTAL_CONFIG_FILE:-frontend/src/utils/portalConfig.ts}"
PORTAL_SUPPORT_FILE="${PORTAL_SUPPORT_FILE:-frontend/src/components/PortalSupportPanel.tsx}"
PORTAL_HOOK_FILE="${PORTAL_HOOK_FILE:-frontend/src/hooks/usePortalConfig.ts}"

PASS=0
FAIL=0

ok() {
  echo "[PASS] $1"
  PASS=$((PASS + 1))
}

ko() {
  echo "[FAIL] $1"
  FAIL=$((FAIL + 1))
}

check_contains() {
  local label="$1"
  local pattern="$2"

  if has_fixed_pattern "$pattern" "$DASHBOARD_FILE"; then
    ok "$label"
  else
    ko "$label (padrao nao encontrado: $pattern)"
  fi
}

check_not_contains() {
  local label="$1"
  local pattern="$2"

  if has_fixed_pattern "$pattern" "$DASHBOARD_FILE"; then
    ko "$label (padrao deveria estar ausente: $pattern)"
  else
    ok "$label"
  fi
}

has_fixed_pattern() {
  local pattern="$1"
  local file="$2"

  if command -v rg >/dev/null 2>&1; then
    rg -Fq -- "$pattern" "$file"
    return $?
  fi

  grep -Fq -- "$pattern" "$file"
}

check_contains_in_file() {
  local file="$1"
  local label="$2"
  local pattern="$3"

  if has_fixed_pattern "$pattern" "$file"; then
    ok "$label"
  else
    ko "$label (padrao nao encontrado: $pattern)"
  fi
}

check_not_contains_in_file() {
  local file="$1"
  local label="$2"
  local pattern="$3"

  if has_fixed_pattern "$pattern" "$file"; then
    ko "$label (padrao deveria estar ausente: $pattern)"
  else
    ok "$label"
  fi
}

if [ ! -f "$DASHBOARD_FILE" ]; then
  echo "[FAIL] Arquivo nao encontrado: $DASHBOARD_FILE"
  exit 1
fi

if [ ! -f "$WEATHER_WIDGET_FILE" ]; then
  echo "[FAIL] Arquivo nao encontrado: $WEATHER_WIDGET_FILE"
  exit 1
fi

if [ ! -f "$CENTRAL_FILE" ]; then
  echo "[FAIL] Arquivo nao encontrado: $CENTRAL_FILE"
  exit 1
fi

if [ ! -f "$ZELADORIA_FILE" ]; then
  echo "[FAIL] Arquivo nao encontrado: $ZELADORIA_FILE"
  exit 1
fi

if [ ! -f "$CONDOMINIO_FILE" ]; then
  echo "[FAIL] Arquivo nao encontrado: $CONDOMINIO_FILE"
  exit 1
fi

if [ ! -f "$PLATFORM_FILE" ]; then
  echo "[FAIL] Arquivo nao encontrado: $PLATFORM_FILE"
  exit 1
fi

if [ ! -f "$CAMERAS_FILE" ]; then
  echo "[FAIL] Arquivo nao encontrado: $CAMERAS_FILE"
  exit 1
fi

if [ ! -f "$LAZER_FILE" ]; then
  echo "[FAIL] Arquivo nao encontrado: $LAZER_FILE"
  exit 1
fi

if [ ! -f "$FEATURES_FILE" ]; then
  echo "[FAIL] Arquivo nao encontrado: $FEATURES_FILE"
  exit 1
fi

if [ ! -f "$TELEFONES_FILE" ]; then
  echo "[FAIL] Arquivo nao encontrado: $TELEFONES_FILE"
  exit 1
fi

if [ ! -f "$PORTAL_CONFIG_FILE" ]; then
  echo "[FAIL] Arquivo nao encontrado: $PORTAL_CONFIG_FILE"
  exit 1
fi

if [ ! -f "$PORTAL_SUPPORT_FILE" ]; then
  echo "[FAIL] Arquivo nao encontrado: $PORTAL_SUPPORT_FILE"
  exit 1
fi

if [ ! -f "$PORTAL_HOOK_FILE" ]; then
  echo "[FAIL] Arquivo nao encontrado: $PORTAL_HOOK_FILE"
  exit 1
fi

echo "== QA UI Dashboard Admin =="
echo "Arquivo: $DASHBOARD_FILE"

check_contains "Card Central de Ocorrencias presente" "Central de Ocorrências"
check_contains "Descricao da Central de Ocorrencias atualizada" "Visualize e responda os reportes feito pelos moradores"
check_contains "Card topo Solicitações Abertas" "Solicitações Abertas"
check_contains "Card topo Solicitações Resolvidas" "Solicitações Resolvidas"
check_contains "Card topo Lista de Moradores" "Lista de Moradores"
check_contains "Card topo Tarefas de Zeladores" "Tarefas de Zeladores"
check_contains "Atalho Criar Usuarios vai para rota propria" "to=\"/admin/usuarios\""
check_contains "Atalho Central de Solicitações vai para rota propria" "to=\"/admin/solicitacoes\""
check_contains "Dashboard usa hook tenant-aware do portal" "usePortalConfig(user?.id, user?.tenantId)"
check_contains "Atalho Contatos e Links presente no dashboard" "to=\"/admin/telefones-uteis\""
check_contains "Atalho Contatos e Links rotulado no dashboard" "Contatos e Links"
check_not_contains "Dashboard sem grupo Terra Do Sol hardcoded" "Terra Do Sol Moradores"
check_not_contains "Dashboard sem grupo Casa Plan hardcoded" "Casa Plan"
check_not_contains "Dashboard sem utilidade publica local hardcoded" "Violência contra a Mulher"
check_contains_in_file "$CENTRAL_FILE" "Pagina Central de Solicitações declarada" "Central de Solicitações"
check_contains_in_file "$CENTRAL_FILE" "Central separa usuarios de operacao" "Cadastro e manutenção de usuários"
check_contains_in_file "$CENTRAL_FILE" "Card de ocorrencias na central" "title: 'Ocorrências'"
check_contains_in_file "$CENTRAL_FILE" "Card de tarefas para zeladoria na central" "title: 'Tarefas para Zeladoria'"
check_contains_in_file "$CENTRAL_FILE" "Central administrativa acompanha tarefas da zeladoria" "Acompanhe as tarefas distribuídas pela síndica"
check_contains_in_file "$CENTRAL_FILE" "Card de solicitacoes zelador na central" "title: 'Solicitações do Zelador'"
check_contains_in_file "$CENTRAL_FILE" "Card de ouvidoria na central" "title: 'Ouvidoria e Sugestões'"
check_contains_in_file "$CENTRAL_FILE" "Card de reposicao de estoque na central" "title: 'Reposição de Estoque'"
check_contains_in_file "$CENTRAL_FILE" "Rota da central para tarefas da zeladoria" "route: '/zeladoria'"
check_contains_in_file "$CENTRAL_FILE" "Rota da central para solicitacoes do zelador" "route: '/admin/solicitacoes-zelador'"
check_contains_in_file "$CENTRAL_FILE" "Rota da central para ocorrencias" "route: '/ocorrencias'"
check_contains "Atalho Criar Rotina presente no dashboard" "Criar Rotina"
check_contains_in_file "$ZELADORIA_FILE" "Zeladoria permite abrir camera do dispositivo" "capture={CAMERA_CAPTURE_MODE}"
check_contains_in_file "$ZELADORIA_FILE" "Zeladoria oferece acao unica de captura para rotina" "Abrir câmera para tirar a foto"
check_contains_in_file "$ZELADORIA_FILE" "Zeladoria conclui rotina por botao dedicado" "Concluir Tarefa"
check_not_contains_in_file "$ZELADORIA_FILE" "Zeladoria remove selecao explicita de arquivos existentes" "Selecionar arquivos existentes"
check_contains_in_file "$ZELADORIA_FILE" "Zeladoria renomeia checklist para rotinas" "Rotinas Zeladoria"
check_contains_in_file "$ZELADORIA_FILE" "Zeladoria oferece criacao de rotina" "Criar Rotina"
check_contains_in_file "$ZELADORIA_FILE" "Zeladoria exige foto concluida na rotina" "Foto da tarefa concluída"
check_contains_in_file "$ZELADORIA_FILE" "Zeladoria orienta liberar confirmacao com foto" "Tire uma foto para liberar a conclusão da tarefa."
check_contains "Atalho Condominio presente em servicos do condominio" "to=\"/admin/condominio\""
check_contains_in_file "$DASHBOARD_FILE" "Dashboard carrega condominios acessiveis" "listarCondominiosAcessiveis()"
check_contains_in_file "$DASHBOARD_FILE" "Dashboard permite troca de condominio" "switchTenant(nextTenantId)"
check_contains_in_file "$DASHBOARD_FILE" "Dashboard profissional carrega resumo de zeladoria" "api.get('/zeladoria/profissional/dashboard')"
check_contains_in_file "$DASHBOARD_FILE" "Dashboard profissional mostra visao consolidada da carteira" "Visão consolidada da carteira"
check_contains_in_file "$DASHBOARD_FILE" "Dashboard profissional mostra metricas da zeladoria por condominio" "Métricas e tarefas concluídas da zeladoria por condomínio"
check_contains_in_file "$DASHBOARD_FILE" "Dashboard profissional lista ultima conclusao" "Última conclusão em"
check_contains_in_file "$PLATFORM_FILE" "Pagina da plataforma lista sindicas profissionais" "api.get('/users/platform/profissionais')"
check_contains_in_file "$PLATFORM_FILE" "Pagina da plataforma cria sindica profissional" "api.post('/users/platform/profissionais', payload)"
check_contains_in_file "$PLATFORM_FILE" "Pagina da plataforma atualiza sindica profissional" 'api.patch(`/users/platform/profissionais/${editingProfissionalId}`'
check_contains_in_file "$PLATFORM_FILE" "Pagina da plataforma usa nomenclatura administrativo" "Novo administrativo"
check_contains_in_file "$PLATFORM_FILE" "Pagina da plataforma controla status do condominio" 'api.patch(`/condominios/admin/${item.id}/status`'
check_contains_in_file "$PLATFORM_FILE" "Pagina da plataforma exibe acao de inativacao" "Inativar condomínio"
check_contains_in_file "$PLATFORM_FILE" "Pagina da plataforma exibe acao de reativacao" "Reativar condomínio"
check_contains_in_file "$FEATURES_FILE" "Feature flag do modulo de cameras declarada" "FEATURE_CAMERA_MODULE"
check_contains_in_file "$CAMERAS_FILE" "Pagina de cameras declarada" "Câmeras do Condomínio"
check_contains_in_file "$CAMERAS_FILE" "Pagina de cameras usa servico dedicado" "CamerasService.listar"
check_contains_in_file "$CAMERAS_FILE" "Pagina de cameras emite acesso temporario ao stream" "CamerasService.emitirAcessoStream"
check_contains_in_file "$CAMERAS_FILE" "Pagina de cameras mostra data e hora da visualizacao" "Visualização em tempo real"
check_contains_in_file "$CAMERAS_FILE" "Pagina de cameras menciona gateway local" "gateway local do condomínio"
check_contains_in_file "$DASHBOARD_FILE" "Dashboard admin exibe atalho de cameras por feature flag" "FEATURE_CAMERA_MODULE && ("
check_contains_in_file "$DASHBOARD_FILE" "Dashboard admin rota para cameras" "to=\"/cameras\""
check_contains_in_file "$DASHBOARD_FILE" "Dashboard morador mostra cameras principais" "Câmeras Principais"
check_not_contains "Modal Criar Usuarios e Status removido" "Criar Usuários e Status"
check_contains "Widget clima/hora importado no dashboard" "import { WeatherClockWidget } from '../components/WeatherClockWidget';"
check_contains "Dashboard morador controla widget clima por feature flag" "FEATURE_WEATHER_WIDGET && user?.role === 'MORADOR' && <WeatherClockWidget className=\"mb-8\" />"
check_contains_in_file "$CONDOMINIO_FILE" "Pagina de configuracoes do condominio declarada" "Configurações do Condomínio"
check_contains_in_file "$CONDOMINIO_FILE" "Admin condominio carrega endpoint current" "api.get('/condominios/current')"
check_contains_in_file "$CONDOMINIO_FILE" "Admin condominio atualiza endpoint current" "api.patch('/condominios/current', payload)"
check_contains_in_file "$TELEFONES_FILE" "Pagina de contatos e links declarada" "Contatos e Links do Portal"
check_contains_in_file "$TELEFONES_FILE" "Pagina de contatos lista endpoint tenant-aware" "TelefonesUteisService.listar()"
check_contains_in_file "$TELEFONES_FILE" "Pagina de contatos cria item" "TelefonesUteisService.criar"
check_contains_in_file "$TELEFONES_FILE" "Pagina de contatos atualiza item" "TelefonesUteisService.atualizar"
check_contains_in_file "$TELEFONES_FILE" "Pagina de contatos remove item" "TelefonesUteisService.remover"
check_contains_in_file "$PORTAL_SUPPORT_FILE" "Painel de apoio declara disk denuncias" "Disk Denúncias"
check_contains_in_file "$PORTAL_SUPPORT_FILE" "Painel de apoio declara emergência" "Emergência"
check_contains_in_file "$PORTAL_SUPPORT_FILE" "Painel de apoio declara links úteis" "Links Úteis"
check_contains_in_file "$PORTAL_SUPPORT_FILE" "Painel de apoio organiza canais do condominio" "Canais do Condomínio"
check_contains_in_file "$PORTAL_HOOK_FILE" "Hook do portal usa service tenant-aware" "TelefonesUteisService.listar()"
check_contains_in_file "$PORTAL_HOOK_FILE" "Hook do portal usa fallback" "getPortalConfigFallback()"
check_contains_in_file "$PORTAL_CONFIG_FILE" "Portal config aceita aliases de categorias" "CATEGORY_ALIASES"
check_contains_in_file "$PORTAL_CONFIG_FILE" "Portal config separa contatos de emergencia" "EMERGENCY_PHONE"
check_contains_in_file "$WEATHER_WIDGET_FILE" "Widget unificado exibe bloco de clima atual" "Clima agora"
check_contains_in_file "$WEATHER_WIDGET_FILE" "Widget unificado exibe previsao de 3 dias" "mt-4 grid grid-cols-3 gap-2"
check_not_contains_in_file "$WEATHER_WIDGET_FILE" "Layout antigo em dois paineis removido" "xl:grid-cols-[1.1fr_1fr]"
check_contains_in_file "$DASHBOARD_FILE" "Dashboard do morador agrupa atalhos em Meu Apartamento" "{isAdminScope ? 'Serviços do Condomínio' : 'Meu Apartamento'}"
check_contains_in_file "$DASHBOARD_FILE" "Dashboard do morador renomeia atalho para Avisos do Morador" "Avisos do Morador"
check_contains_in_file "$DASHBOARD_FILE" "Dashboard admin exibe atalho de lazer" "to=\"/lazer\""
check_contains_in_file "$DASHBOARD_FILE" "Dashboard morador exibe Piscina e Reservas" "Piscina e Reservas"
check_contains_in_file "$LAZER_FILE" "Tela de lazer mostra status da piscina" "Status da piscina e calendário de reservas"
check_contains_in_file "$LAZER_FILE" "Tela de lazer mostra cores livres no calendario" "Dias em verde estão livres"
check_contains_in_file "$LAZER_FILE" "Tela de lazer menciona lembretes 72h e 24h" "72 horas e 24 horas"
check_not_contains "Card Aprovação WhatsApp removido" "Aprovação WhatsApp"
check_not_contains "Rodapé de Segurança removido" "Rodapé de Segurança"
check_not_contains "Solicitar participação removido" "Solicitar participação no grupo"

echo ""
echo "Resumo QA UI Dashboard Admin: PASS=$PASS FAIL=$FAIL"

if [ "$FAIL" -gt 0 ]; then
  exit 1
fi

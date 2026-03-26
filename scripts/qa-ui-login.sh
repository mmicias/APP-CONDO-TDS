#!/usr/bin/env bash
set -u

LOGIN_FILE="${LOGIN_FILE:-frontend/src/pages/Login.tsx}"
APP_FILE="${APP_FILE:-frontend/src/App.tsx}"
MAIN_FILE="${MAIN_FILE:-frontend/src/main.tsx}"
PLATFORM_FILE="${PLATFORM_FILE:-frontend/src/pages/PlatformCondominios.tsx}"
PAGES_DIR="${PAGES_DIR:-frontend/src/pages}"
ADMIN_DASHBOARD_FILE="${ADMIN_DASHBOARD_FILE:-frontend/src/pages/Dashboard.tsx}"
ZELADOR_DASHBOARD_FILE="${ZELADOR_DASHBOARD_FILE:-frontend/src/pages/ZeladorDashboard.tsx}"
MORADOR_PORTAL_FILE="${MORADOR_PORTAL_FILE:-frontend/src/pages/MoradorPortalHome.tsx}"
MORADOR_AVISOS_FILE="${MORADOR_AVISOS_FILE:-frontend/src/pages/MoradorAvisos.tsx}"
THEME_TOGGLE_FILE="${THEME_TOGGLE_FILE:-frontend/src/components/ThemeToggle.tsx}"
FEATURES_FILE="${FEATURES_FILE:-frontend/src/utils/features.ts}"
WEATHER_WIDGET_FILE="${WEATHER_WIDGET_FILE:-frontend/src/components/WeatherClockWidget.tsx}"
DEPLOY_WORKFLOW_FILE="${DEPLOY_WORKFLOW_FILE:-.github/workflows/aws-deploy-ecs.yml}"
BUILD_PUSH_SCRIPT="${BUILD_PUSH_SCRIPT:-scripts/aws/build-and-push-ecr.sh}"
DEPLOY_ECS_SCRIPT="${DEPLOY_ECS_SCRIPT:-scripts/aws/deploy-ecs-services.sh}"
RENDER_STAGING_TFVARS_SCRIPT="${RENDER_STAGING_TFVARS_SCRIPT:-scripts/aws/render-techuser-staging-tfvars.sh}"
RENDER_AMPLIFY_TFVARS_SCRIPT="${RENDER_AMPLIFY_TFVARS_SCRIPT:-scripts/aws/render-techuser-amplify-tfvars.sh}"

PASS=0
FAIL=0

has_fixed_pattern() {
  local pattern="$1"
  local file="$2"

  if command -v rg >/dev/null 2>&1; then
    rg -Fq -- "$pattern" "$file"
    return $?
  fi

  grep -Fq -- "$pattern" "$file"
}

ok() {
  echo "[PASS] $1"
  PASS=$((PASS + 1))
}

ko() {
  echo "[FAIL] $1"
  FAIL=$((FAIL + 1))
}

check_contains() {
  local file="$1"
  local label="$2"
  local pattern="$3"

  if has_fixed_pattern "$pattern" "$file"; then
    ok "$label"
  else
    ko "$label (padrao nao encontrado: $pattern)"
  fi
}

check_not_contains() {
  local file="$1"
  local label="$2"
  local pattern="$3"

  if has_fixed_pattern "$pattern" "$file"; then
    ko "$label (padrao deveria estar ausente: $pattern)"
  else
    ok "$label"
  fi
}

assert_pattern_only_in_files() {
  local pattern="$1"
  shift
  local expected_files=("$@")
  local matches=()

  if command -v rg >/dev/null 2>&1; then
    while IFS= read -r line; do
      [ -n "$line" ] && matches+=("$line")
    done < <(rg -l -F -- "$pattern" "$PAGES_DIR" 2>/dev/null | sort)
  else
    while IFS= read -r line; do
      [ -n "$line" ] && matches+=("$line")
    done < <(grep -R -l -F --include='*.tsx' -- "$pattern" "$PAGES_DIR" 2>/dev/null | sort)
  fi

  if [ "${#matches[@]}" -ne "${#expected_files[@]}" ]; then
    return 1
  fi

  local index
  for index in "${!expected_files[@]}"; do
    if [ "${matches[$index]}" != "${expected_files[$index]}" ]; then
      return 1
    fi
  done

  return 0
}

check_pattern_only_in_pages() {
  local label="$1"
  local pattern="$2"
  shift 2
  local expected_files=("$@")

  if assert_pattern_only_in_files "$pattern" "${expected_files[@]}"; then
    ok "$label"
  else
    ko "$label (padrao '$pattern' nao esta restrito aos arquivos esperados)"
  fi
}

for required_file in \
  "$LOGIN_FILE" \
  "$APP_FILE" \
  "$MAIN_FILE" \
  "$PLATFORM_FILE" \
  "$ADMIN_DASHBOARD_FILE" \
  "$ZELADOR_DASHBOARD_FILE" \
  "$MORADOR_PORTAL_FILE" \
  "$MORADOR_AVISOS_FILE" \
  "$THEME_TOGGLE_FILE" \
  "$FEATURES_FILE" \
  "$WEATHER_WIDGET_FILE" \
  "$DEPLOY_WORKFLOW_FILE" \
  "$BUILD_PUSH_SCRIPT" \
  "$DEPLOY_ECS_SCRIPT" \
  "$RENDER_STAGING_TFVARS_SCRIPT" \
  "$RENDER_AMPLIFY_TFVARS_SCRIPT"; do
  if [ ! -f "$required_file" ]; then
    echo "[FAIL] Arquivo nao encontrado: $required_file"
    exit 1
  fi
done

if [ ! -d "$PAGES_DIR" ]; then
  echo "[FAIL] Diretório nao encontrado: $PAGES_DIR"
  exit 1
fi

echo "== QA UI Login + Tema =="

check_contains "$LOGIN_FILE" "Perfil sindico no card de login" "Perfil SÍNDICO"
check_contains "$LOGIN_FILE" "Perfil administrativo no card de login" "Perfil ADMINISTRATIVO"
check_contains "$LOGIN_FILE" "Perfil sysadmin no card de login" "Perfil SYSADMIN"
check_contains "$LOGIN_FILE" "Login operacional com titulo proprio" "Acesso operacional"
check_contains "$LOGIN_FILE" "Login administrativo com titulo proprio" "Acesso administrativo"
check_contains "$LOGIN_FILE" "Login do sysadmin com titulo proprio" "Acesso exclusivo do sysadmin"
check_contains "$LOGIN_FILE" "Login da plataforma usa tela exclusiva" "platform-login-shell auth-shell"
check_contains "$LOGIN_FILE" "Login da plataforma usa hero exclusiva" "Console SysAdmin"
check_contains "$LOGIN_FILE" "Login da plataforma usa cabecalho exclusivo" "Acesso exclusivo do sysadmin"
check_contains "$LOGIN_FILE" "Login exclusivo de morador com titulo proprio" "Acesso do morador"
check_not_contains "$LOGIN_FILE" "Login nao importa toggle de tema" "import { ThemeToggle } from '../components/ThemeToggle';"
check_not_contains "$LOGIN_FILE" "Login nao renderiza toggle de tema" "<ThemeToggle className=\"justify-end self-start\" />"
check_contains "$LOGIN_FILE" "Login usa shell dedicada de autenticacao" "className=\"auth-shell app-mobile-shell"
check_contains "$LOGIN_FILE" "Login usa frame dedicado de autenticacao" "className=\"auth-frame mx-auto"
check_contains "$LOGIN_FILE" "Login usa painel dedicado de autenticacao" "className=\"auth-panel p-4 sm:p-6 lg:p-8\""
check_contains "$LOGIN_FILE" "Login possui seletor de condominio" "Condomínio"
check_contains "$LOGIN_FILE" "Login operacional explica dependencia de condominio" "Selecione o condomínio para liberar o acesso da equipe local."
check_contains "$LOGIN_FILE" "Login administrativo explica dependencia administrativa" "Selecione o condomínio para entrar no módulo administrativo."
check_contains "$LOGIN_FILE" "Login informa escopo global para plataforma" "Acesso global, sem dependência de condomínio."
check_contains "$LOGIN_FILE" "Card interno informa dependencia de condominio" "Condomínio obrigatório"
check_contains "$LOGIN_FILE" "Card da plataforma informa escopo global" "Escopo global"
check_contains "$LOGIN_FILE" "Login carrega condominios publicos" "listarCondominiosPublicos()"
check_contains "$LOGIN_FILE" "Login resolve tenant preferencial" "resolvePreferredTenantId(items)"
check_contains "$LOGIN_FILE" "Login persiste tenant selecionado" "setSelectedTenantId(nextTenantId);"
check_contains "$LOGIN_FILE" "Login autoexpande portal unico" "const shouldAutoExpandSinglePortal = portalOptions.length === 1;"
check_contains "$LOGIN_FILE" "Login usa estado inicial dinamico por quantidade de portais" "shouldAutoExpandSinglePortal ? portalOptions[0].role : null"
check_contains "$LOGIN_FILE" "Clique no perfil alterna abertura/fechamento" "setActivePortal((current) => (current === option.role ? null : option.role))"
check_contains "$LOGIN_FILE" "Formulario renderiza somente quando ativo" "{active && ("
check_contains "$LOGIN_FILE" "Reset de portal no pageshow (cache navegador)" "window.addEventListener('pageshow', resetPortal);"
check_contains "$LOGIN_FILE" "Reset considera autoexpansao de portal unico" "const resetPortal = () => setActivePortal(shouldAutoExpandSinglePortal ? portalOptions[0].role : null);"
check_contains "$APP_FILE" "Rota legado /login redireciona para operacional" "<Route path=\"/login\" element={<Navigate to=\"/operacional/login\" replace />} />"
check_contains "$APP_FILE" "Rota de login operacional declarada" "path=\"/operacional/login\""
check_contains "$APP_FILE" "Rota de login administrativo declarada" "path=\"/administrativo/login\""
check_contains "$APP_FILE" "Rota de login da plataforma declarada" "path=\"/plataforma/login\""
check_contains "$APP_FILE" "Rota de login exclusivo do morador declarada" "path=\"/morador/login\""
check_contains "$APP_FILE" "Raiz publica usa login do morador" "return <MoradorLoginPage />;"
check_contains "$APP_FILE" "Plataforma usa tela exclusiva de login" "return <PlatformLoginPage />;"
check_contains "$APP_FILE" "Portal inicial do morador permanece em /meu-condominio" "path=\"/meu-condominio\""
check_contains "$APP_FILE" "Rota focada Minha Unidade declarada" "path=\"/morador/minha-unidade\""
check_contains "$APP_FILE" "Rota focada Mural declarada" "path=\"/morador/mural\""
check_contains "$APP_FILE" "Rota focada Comunidade declarada" "path=\"/morador/comunidade\""
check_contains "$APP_FILE" "Rota focada Contatos declarada" "path=\"/morador/contatos\""
check_not_contains "$APP_FILE" "App nao usa mais lazy nas rotas principais" "lazy("
check_not_contains "$APP_FILE" "App nao usa mais Suspense nas rotas principais" "<Suspense"
check_contains "$APP_FILE" "Rota de gestao central de condominios da plataforma declarada" "path=\"/plataforma/condominios\""
check_contains "$APP_FILE" "Rota do dashboard do administrador declarada" "path=\"/profissional/dashboard\""
check_contains "$PLATFORM_FILE" "Pagina da plataforma declarada" "Gestão Central de Condomínios"
check_contains "$PLATFORM_FILE" "Pagina da plataforma lista endpoint admin" "api.get('/condominios/admin')"
check_contains "$PLATFORM_FILE" "Pagina da plataforma cria condominio" "api.post('/condominios/admin', payload)"
check_contains "$PLATFORM_FILE" "Pagina da plataforma atualiza condominio" 'api.patch(`/condominios/admin/${editingId}`'
check_contains "$PLATFORM_FILE" "Pagina da plataforma atualiza status do condominio" 'api.patch(`/condominios/admin/${item.id}/status`'
check_contains "$PLATFORM_FILE" "Pagina da plataforma permite inativar condominio" "Inativar condomínio"
check_contains "$PLATFORM_FILE" "Pagina da plataforma permite reativar condominio" "Reativar condomínio"
check_not_contains "$LOGIN_FILE" "Texto antigo de otimização removido" "Interface otimizada para web e app mobile, sem quebra de campos."
check_not_contains "$LOGIN_FILE" "Texto antigo de separação removido" "Separação de acesso por perfil com validação no backend."
check_not_contains "$LOGIN_FILE" "Rotulo antigo outros acessos removido dos layouts compartilhados" "<p className=\"text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2\">Outros acessos</p>"
check_not_contains "$LOGIN_FILE" "Login da plataforma nao usa mais rotulo legado de outros acessos" "Outros acessos"
check_contains "$LOGIN_FILE" "Login usa rotulo mais claro para alternar contexto" "Trocar acesso"
check_contains "$LOGIN_FILE" "Login tem proposta curta de valor" "Seu condomínio em um só lugar, com acesso seguro, comunicação clara e suporte organizado."
check_contains "$LOGIN_FILE" "Login renderiza trust message dedicada" "className=\"auth-trust-card mb-5 rounded-2xl"
check_contains "$LOGIN_FILE" "Login morador usa mensagem curta de confiança" "Seu condomínio em um só lugar, com acesso seguro e respostas mais rápidas no dia a dia."
check_contains "$LOGIN_FILE" "Login operacional usa mensagem curta de confiança" "Acompanhe a operação com mais controle, menos ruído e respostas mais rápidas."
check_contains "$LOGIN_FILE" "Login administrativo usa mensagem curta de confiança" "Centralize a gestão administrativa com mais previsibilidade, contexto e segurança."
check_contains "$LOGIN_FILE" "Login plataforma usa mensagem curta de confiança" "Este acesso é separado dos portais do condomínio e deve ser usado apenas pela administração central da plataforma."
check_contains "$LOGIN_FILE" "Login plataforma nao exibe seletor de condominio no layout exclusivo" "tenantId=\"\""
check_contains "$MORADOR_PORTAL_FILE" "Portal do morador direciona Minha Unidade" "to: '/morador/minha-unidade'"
check_contains "$MORADOR_PORTAL_FILE" "Portal do morador direciona Mural" "to: '/morador/mural'"
check_contains "$MORADOR_PORTAL_FILE" "Portal do morador direciona Contatos" "to: '/morador/contatos'"
check_contains "$MORADOR_PORTAL_FILE" "Portal do morador direciona Comunidade" "to: '/morador/comunidade'"
check_contains "$MORADOR_AVISOS_FILE" "Tela do morador suporta modo Minha Unidade" "pageMode === 'minha-unidade'"
check_contains "$MORADOR_AVISOS_FILE" "Tela do morador suporta grupos focados" "data-morador-group"

check_contains "$FEATURES_FILE" "Feature flag de tema declarada" "FEATURE_THEME_TOGGLE"
check_contains "$ADMIN_DASHBOARD_FILE" "Tema abaixo do botao sair (dashboard principal)" "{FEATURE_THEME_TOGGLE && <ThemeToggle />}"
check_contains "$ADMIN_DASHBOARD_FILE" "Container responsivo para sair + tema (dashboard principal)" "app-mobile-actions flex flex-col items-stretch gap-2 sm:items-end"
check_contains "$ZELADOR_DASHBOARD_FILE" "Tema abaixo do botao sair (dashboard zelador)" "{FEATURE_THEME_TOGGLE && <ThemeToggle />}"
check_contains "$ZELADOR_DASHBOARD_FILE" "Container responsivo para sair + tema (dashboard zelador)" "app-mobile-actions flex flex-col items-stretch gap-2 sm:items-end"
check_not_contains "$APP_FILE" "Sem toggle de tema flutuante global no App" "{FEATURE_THEME_TOGGLE && <ThemeToggle />}"
check_contains "$MAIN_FILE" "ThemeProvider aplicado no bootstrap" "<ThemeProvider>"

check_not_contains "$THEME_TOGGLE_FILE" "Theme toggle nao usa mais modo sistema exposto" "label: 'Sistema'"
check_not_contains "$THEME_TOGGLE_FILE" "Theme toggle nao usa mais icone de monitor" "Monitor"
check_not_contains "$THEME_TOGGLE_FILE" "Theme toggle nao usa grupo acessivel antigo" "role=\"group\""
check_contains "$THEME_TOGGLE_FILE" "Theme toggle alterna para o proximo tema" "setTheme(nextTheme)"
check_contains "$THEME_TOGGLE_FILE" "Theme toggle usa estado resolvido" "const isDark = resolvedTheme === 'dark';"
check_contains "$THEME_TOGGLE_FILE" "Theme toggle expõe aria-label de alternancia" "aria-label={buttonLabel}"
check_not_contains "$THEME_TOGGLE_FILE" "Theme toggle nao exibe texto Manual" "Manual"
check_not_contains "$THEME_TOGGLE_FILE" "Theme toggle nao exibe texto Auto" "Auto"
check_contains "$THEME_TOGGLE_FILE" "Theme toggle usa tamanho mais enxuto" "inline-flex h-11 w-11"
check_contains "frontend/src/index.css" "Tipografia de corpo via variavel" "--app-font-body"
check_contains "frontend/src/index.css" "Tipografia de display via variavel" "--app-font-display"
check_contains "frontend/src/index.css" "Tipografia de corpo usa Segoe UI Variable Text" "'Segoe UI Variable Text'"
check_contains "frontend/src/index.css" "Tipografia de display usa Segoe UI Variable Display" "'Segoe UI Variable Display'"
check_contains "frontend/src/index.css" "Login possui shell dedicada no CSS" ".auth-shell {"
check_contains "frontend/src/index.css" "Login possui tema dedicado no dark mode" "[data-theme='dark'] .auth-shell {"
check_contains "frontend/src/index.css" "Login possui cartoes dedicados no dark mode" "[data-theme='dark'] .auth-login-card {"
check_contains "frontend/src/index.css" "Login possui trust card dedicada" ".auth-trust-card {"
check_contains "frontend/src/index.css" "Login possui trust card no dark mode" "[data-theme='dark'] .auth-trust-card {"
check_contains "frontend/src/index.css" "Login plataforma possui hero exclusiva" ".platform-login-hero {"
check_contains "frontend/src/index.css" "Login plataforma possui painel exclusivo" ".platform-login-panel {"

check_contains "$ADMIN_DASHBOARD_FILE" "Dashboard admin integra widget de clima/hora" "import { WeatherClockWidget } from '../components/WeatherClockWidget';"
check_contains "$ADMIN_DASHBOARD_FILE" "Dashboard morador renderiza widget de clima por feature flag" "FEATURE_WEATHER_WIDGET && user?.role === 'MORADOR' && <WeatherClockWidget className=\"mb-8\" />"
check_contains "$ZELADOR_DASHBOARD_FILE" "Dashboard zelador integra widget de clima/hora" "import { WeatherClockWidget } from '../components/WeatherClockWidget';"
check_contains "$ZELADOR_DASHBOARD_FILE" "Dashboard zelador renderiza widget de clima por feature flag" "FEATURE_WEATHER_WIDGET && <WeatherClockWidget className=\"mb-8\" />"
check_contains "$WEATHER_WIDGET_FILE" "Widget unificado exibe clima atual" "Clima agora"
check_contains "$WEATHER_WIDGET_FILE" "Widget unificado exibe previsao em grade" "mt-4 grid grid-cols-3 gap-2"
check_not_contains "$WEATHER_WIDGET_FILE" "Widget nao usa mais layout antigo em dois paineis" "xl:grid-cols-[1.1fr_1fr]"
check_contains "$FEATURES_FILE" "Feature flag do widget de clima declarada" "FEATURE_WEATHER_WIDGET"
check_contains "$ADMIN_DASHBOARD_FILE" "Dashboard admin importa feature flag do clima" "FEATURE_WEATHER_WIDGET"
check_contains "$ZELADOR_DASHBOARD_FILE" "Dashboard zelador importa feature flag do clima" "FEATURE_WEATHER_WIDGET"
check_contains "frontend/src/context/ThemeContext.tsx" "ThemeContext aplica atributo data-theme" "root.setAttribute('data-theme', theme);"
check_not_contains "frontend/src/context/ThemeContext.tsx" "ThemeContext nao usa mais classe theme-dark" "classList.toggle('theme-dark'"
check_pattern_only_in_pages \
  "ThemeToggle usado apenas nos dashboards principais" \
  "ThemeToggle" \
  "$ADMIN_DASHBOARD_FILE" \
  "$ZELADOR_DASHBOARD_FILE"
check_pattern_only_in_pages \
  "Widget de clima usado nos dashboards principais e em Meu Condomínio" \
  "WeatherClockWidget" \
  "$ADMIN_DASHBOARD_FILE" \
  "frontend/src/pages/MoradorAvisos.tsx" \
  "$ZELADOR_DASHBOARD_FILE"
check_pattern_only_in_pages \
  "Acao de logout presente apenas nas telas principais com sessao" \
  "logout" \
  "$ADMIN_DASHBOARD_FILE" \
  "$MORADOR_PORTAL_FILE" \
  "$PLATFORM_FILE" \
  "$ZELADOR_DASHBOARD_FILE"
check_pattern_only_in_pages \
  "Botao Sair presente apenas nos dashboards principais" \
  "<LogOut size={18} /> Sair" \
  "$ADMIN_DASHBOARD_FILE" \
  "$ZELADOR_DASHBOARD_FILE"

check_contains "$DEPLOY_WORKFLOW_FILE" "Workflow injeta flag do portal morador no ambiente" 'VITE_ENABLE_MORADOR_PORTAL: ${{ vars.VITE_ENABLE_MORADOR_PORTAL }}'
check_contains "$DEPLOY_WORKFLOW_FILE" "Workflow injeta flag do modulo morador no ambiente" 'ENABLE_MORADOR_MODULE: ${{ vars.VITE_ENABLE_MORADOR_MODULE }}'
check_contains "$BUILD_PUSH_SCRIPT" "Build ECR default com portal morador ativo" "VITE_ENABLE_MORADOR_PORTAL=\"\${VITE_ENABLE_MORADOR_PORTAL:-true}\""
check_contains "$BUILD_PUSH_SCRIPT" "Build ECR default com modulo morador ativo" "VITE_ENABLE_MORADOR_MODULE=\"\${VITE_ENABLE_MORADOR_MODULE:-true}\""
check_contains "$DEPLOY_ECS_SCRIPT" "Deploy ECS default com modulo morador ativo" "ENABLE_MORADOR_MODULE=\"\${ENABLE_MORADOR_MODULE:-true}\""
check_contains "$RENDER_STAGING_TFVARS_SCRIPT" "Render tfvars staging default com modulo morador ativo" "ENABLE_MORADOR_MODULE=\"\${ENABLE_MORADOR_MODULE:-true}\""
check_contains "$RENDER_AMPLIFY_TFVARS_SCRIPT" "Render tfvars amplify default com portal morador ativo" "VITE_ENABLE_MORADOR_PORTAL=\"\${VITE_ENABLE_MORADOR_PORTAL:-true}\""
check_contains "$RENDER_AMPLIFY_TFVARS_SCRIPT" "Render tfvars amplify default com modulo morador ativo" "VITE_ENABLE_MORADOR_MODULE=\"\${VITE_ENABLE_MORADOR_MODULE:-true}\""

echo ""
echo "Resumo QA UI Login + Tema: PASS=$PASS FAIL=$FAIL"

if [ "$FAIL" -gt 0 ]; then
  exit 1
fi

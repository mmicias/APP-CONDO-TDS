#!/usr/bin/env bash
set -u

LOGIN_FILE="${LOGIN_FILE:-frontend/src/pages/Login.tsx}"
APP_FILE="${APP_FILE:-frontend/src/App.tsx}"
MAIN_FILE="${MAIN_FILE:-frontend/src/main.tsx}"
RUNTIME_FILE="${RUNTIME_FILE:-frontend/src/utils/runtime.ts}"
OPENING_FILE="${OPENING_FILE:-frontend/src/pages/AppOpening.tsx}"
PLATFORM_FILE="${PLATFORM_FILE:-frontend/src/pages/PlatformCondominios.tsx}"
PAGES_DIR="${PAGES_DIR:-frontend/src/pages}"
ADMIN_DASHBOARD_FILE="${ADMIN_DASHBOARD_FILE:-frontend/src/pages/Dashboard.tsx}"
ZELADOR_DASHBOARD_FILE="${ZELADOR_DASHBOARD_FILE:-frontend/src/pages/ZeladorDashboard.tsx}"
THEME_TOGGLE_FILE="${THEME_TOGGLE_FILE:-frontend/src/components/ThemeToggle.tsx}"
FEATURES_FILE="${FEATURES_FILE:-frontend/src/utils/features.ts}"
INDEX_CSS_FILE="${INDEX_CSS_FILE:-frontend/src/index.css}"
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
  "$RUNTIME_FILE" \
  "$OPENING_FILE" \
  "$PLATFORM_FILE" \
  "$ADMIN_DASHBOARD_FILE" \
  "$ZELADOR_DASHBOARD_FILE" \
  "$THEME_TOGGLE_FILE" \
  "$FEATURES_FILE" \
  "$INDEX_CSS_FILE" \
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
check_contains "$LOGIN_FILE" "Perfil plataforma no card de login" "Perfil PLATAFORMA"
check_contains "$LOGIN_FILE" "Login operacional com titulo proprio" "Login Operacional"
check_contains "$LOGIN_FILE" "Login administrativo com titulo proprio" "Login Administrativo"
check_contains "$LOGIN_FILE" "Login da plataforma com titulo proprio" "Login da Plataforma"
check_contains "$LOGIN_FILE" "Login exclusivo de morador com titulo proprio" "Entrar como morador"
check_contains "$LOGIN_FILE" "Login possui seletor de condominio" "Condomínio"
check_contains "$LOGIN_FILE" "Login operacional explica dependencia de condominio" "Seleção obrigatória para Zelador e Síndico."
check_contains "$LOGIN_FILE" "Login administrativo explica dependencia administrativa" "Seleção obrigatória para o acesso administrativo."
check_contains "$LOGIN_FILE" "Login informa escopo global para plataforma" "Portal interno de governança da plataforma, com escopo global"
check_contains "$LOGIN_FILE" "Card interno informa dependencia de condominio" "Requer condomínio selecionado"
check_contains "$LOGIN_FILE" "Card da plataforma informa escopo global" "Escopo global"
check_contains "$LOGIN_FILE" "Login carrega condominios publicos" "listarCondominiosPublicos()"
check_contains "$LOGIN_FILE" "Login resolve tenant preferencial" "resolvePreferredTenantId(items)"
check_contains "$LOGIN_FILE" "Login persiste tenant selecionado" "setSelectedTenantId(nextTenantId);"
check_contains "$LOGIN_FILE" "Login abre portal unico automaticamente" "const initialPortal = singlePortal ? portalOptions[0].role : null;"
check_contains "$LOGIN_FILE" "Login detecta quando ha um portal unico" "const singlePortal = portalOptions.length === 1;"
check_contains "$LOGIN_FILE" "Clique no perfil respeita modo portal unico" "setActivePortal((current) => (singlePortal ? option.role : current === option.role ? null : option.role))"
check_contains "$LOGIN_FILE" "Formulario renderiza somente quando ativo" "{active && ("
check_contains "$LOGIN_FILE" "Reset de portal no pageshow (cache navegador)" "window.addEventListener('pageshow', resetPortal);"
check_contains "$APP_FILE" "Entrada publica separada por plataforma" "const PublicEntry = () => {"
check_contains "$APP_FILE" "Entrada publica usa tela de abertura no app nativo" "return <AppOpeningEntry />;"
check_contains "$APP_FILE" "Entrada publica usa login direto no web" "return <LoginEntry />;"
check_contains "$APP_FILE" "Raiz publica delega para entrada por plataforma" "<Route path=\"/\" element={<PublicEntry />} />"
check_contains "$APP_FILE" "Rota legado /login redireciona para morador" "<Route path=\"/login\" element={<Navigate to=\"/morador/login\" replace />} />"
check_contains "$APP_FILE" "Rota de login operacional declarada" "path=\"/operacional/login\""
check_contains "$APP_FILE" "Rota de login administrativo declarada" "path=\"/administrativo/login\""
check_contains "$APP_FILE" "Rota de login da plataforma declarada" "path=\"/plataforma/login\""
check_contains "$APP_FILE" "Rota de login exclusivo do morador declarada" "path=\"/morador/login\""
check_contains "$APP_FILE" "LoginEntry continua usando login do morador" "return <MoradorLoginPage />;"
check_contains "$APP_FILE" "Plataforma usa tela exclusiva de login" "return <PlatformLoginPage />;"
check_contains "$APP_FILE" "Rota de gestao central de condominios da plataforma declarada" "path=\"/plataforma/condominios\""
check_contains "$APP_FILE" "Rota do dashboard do administrador declarada" "path=\"/profissional/dashboard\""
check_contains "$RUNTIME_FILE" "Runtime detecta plataforma nativa via Capacitor" "return Capacitor.isNativePlatform();"
check_contains "$OPENING_FILE" "Tela de abertura expõe entrada principal do morador" "Entrar como morador"
check_contains "$OPENING_FILE" "Tela de abertura expõe acesso interno separado" "Acesso interno"
check_contains "$OPENING_FILE" "Tela de abertura linka para login do morador" "to=\"/morador/login\""
check_contains "$OPENING_FILE" "Tela de abertura linka para login operacional" "to=\"/operacional/login\""
check_contains "$OPENING_FILE" "Tela de abertura usa mensagem curta e objetiva" "Entrada simples para usar o condomínio com rapidez e segurança."
check_not_contains "$OPENING_FILE" "Tela de abertura nao exibe cards antigos de mensagem" "Fluxo mobile"
check_not_contains "$OPENING_FILE" "Tela de abertura nao exibe lista antiga de beneficios" "Avisos, ocorrências e serviços do condomínio"
check_contains "$PLATFORM_FILE" "Pagina da plataforma declarada" "Gestão Central de Condomínios"
check_contains "$PLATFORM_FILE" "Pagina da plataforma lista endpoint admin" "api.get('/condominios/admin')"
check_contains "$PLATFORM_FILE" "Pagina da plataforma cria condominio" "api.post('/condominios/admin', payload)"
check_contains "$PLATFORM_FILE" "Pagina da plataforma atualiza condominio" 'api.patch(`/condominios/admin/${editingId}`'
check_contains "$PLATFORM_FILE" "Pagina da plataforma atualiza status do condominio" 'api.patch(`/condominios/admin/${item.id}/status`'
check_contains "$PLATFORM_FILE" "Pagina da plataforma permite inativar condominio" "Inativar condomínio"
check_contains "$PLATFORM_FILE" "Pagina da plataforma permite reativar condominio" "Reativar condomínio"
check_not_contains "$LOGIN_FILE" "Texto antigo de otimização removido" "Interface otimizada para web e app mobile, sem quebra de campos."
check_not_contains "$LOGIN_FILE" "Texto antigo de separação removido" "Separação de acesso por perfil com validação no backend."
check_contains "$LOGIN_FILE" "Login exibe mensagem curta de confiança e beneficio" "Acesso rápido e seguro para cuidar da rotina do condomínio."
check_contains "$LOGIN_FILE" "Hero do login usa mensagem curta e confiavel" "Seu condomínio em um só lugar, com acesso rápido e seguro."
check_not_contains "$LOGIN_FILE" "Login nao exibe cards longos antigos na hero" "Acesso desenhado para uso rápido no celular."
check_not_contains "$LOGIN_FILE" "Login nao exibe lista antiga de suporte na hero" "Sessão protegida e módulos organizados por perfil."
check_contains "$INDEX_CSS_FILE" "Fonte body padronizada para light e dark" "--app-font-body: 'Aptos', 'Segoe UI', 'Trebuchet MS', sans-serif;"
check_contains "$INDEX_CSS_FILE" "Fonte display padronizada para headings e destaque" "--app-font-display: 'Avenir Next', 'Aptos', 'Segoe UI', sans-serif;"
check_contains "$INDEX_CSS_FILE" "Body usa variavel de tipografia" "font-family: var(--app-font-body);"
check_contains "$INDEX_CSS_FILE" "Titulos usam tipografia de display" "font-family: var(--app-font-display);"

check_contains "$FEATURES_FILE" "Feature flag de tema declarada" "FEATURE_THEME_TOGGLE"
check_contains "$ADMIN_DASHBOARD_FILE" "Tema abaixo do botao sair (dashboard principal)" "{FEATURE_THEME_TOGGLE && <ThemeToggle />}"
check_contains "$ADMIN_DASHBOARD_FILE" "Container responsivo para sair + tema (dashboard principal)" "app-mobile-actions flex flex-col items-stretch gap-2 sm:items-end"
check_contains "$ZELADOR_DASHBOARD_FILE" "Tema abaixo do botao sair (dashboard zelador)" "{FEATURE_THEME_TOGGLE && <ThemeToggle />}"
check_contains "$ZELADOR_DASHBOARD_FILE" "Container responsivo para sair + tema (dashboard zelador)" "app-mobile-actions flex flex-col items-stretch gap-2 sm:items-end"
check_not_contains "$APP_FILE" "Sem toggle de tema flutuante global no App" "{FEATURE_THEME_TOGGLE && <ThemeToggle />}"
check_contains "$MAIN_FILE" "ThemeProvider aplicado no bootstrap" "<ThemeProvider>"

check_contains "$THEME_TOGGLE_FILE" "Theme toggle expoe modo sistema" "label: 'Sistema'"
check_contains "$THEME_TOGGLE_FILE" "Theme toggle usa icone de monitor" "Monitor"
check_contains "$THEME_TOGGLE_FILE" "Theme toggle cria grupo acessivel" "role=\"group\""
check_contains "$THEME_TOGGLE_FILE" "Theme toggle seleciona tema explicitamente" "setTheme(option.value)"
check_contains "$THEME_TOGGLE_FILE" "Theme toggle exibe tema resolvido" "{resolvedTheme}"
check_not_contains "$THEME_TOGGLE_FILE" "Toggle antigo binario removido" "setTheme(isDark ? 'light' : 'dark')"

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
  "Widget de clima usado apenas nos dashboards principais" \
  "WeatherClockWidget" \
  "$ADMIN_DASHBOARD_FILE" \
  "$ZELADOR_DASHBOARD_FILE"
check_pattern_only_in_pages \
  "Acao de logout presente apenas nos dashboards principais" \
  "logout" \
  "$ADMIN_DASHBOARD_FILE" \
  "$PLATFORM_FILE" \
  "$ZELADOR_DASHBOARD_FILE"
check_pattern_only_in_pages \
  "Botao Sair presente apenas nos dashboards principais" \
  "<LogOut size={18} /> Sair" \
  "$ADMIN_DASHBOARD_FILE" \
  "$ZELADOR_DASHBOARD_FILE"

check_contains "$DEPLOY_WORKFLOW_FILE" "Workflow usa input de modulo morador" "enable_morador_module:"
check_contains "$DEPLOY_WORKFLOW_FILE" "Workflow com modulo morador ativo por padrao" "default: true"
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

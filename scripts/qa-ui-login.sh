#!/usr/bin/env bash
set -u

LOGIN_FILE="${LOGIN_FILE:-frontend/src/pages/Login.tsx}"
APP_FILE="${APP_FILE:-frontend/src/App.tsx}"
MAIN_FILE="${MAIN_FILE:-frontend/src/main.tsx}"
ADMIN_DASHBOARD_FILE="${ADMIN_DASHBOARD_FILE:-frontend/src/pages/Dashboard.tsx}"
ZELADOR_DASHBOARD_FILE="${ZELADOR_DASHBOARD_FILE:-frontend/src/pages/ZeladorDashboard.tsx}"
THEME_TOGGLE_FILE="${THEME_TOGGLE_FILE:-frontend/src/components/ThemeToggle.tsx}"
FEATURES_FILE="${FEATURES_FILE:-frontend/src/utils/features.ts}"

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

for required_file in "$LOGIN_FILE" "$APP_FILE" "$MAIN_FILE" "$ADMIN_DASHBOARD_FILE" "$ZELADOR_DASHBOARD_FILE" "$THEME_TOGGLE_FILE" "$FEATURES_FILE"; do
  if [ ! -f "$required_file" ]; then
    echo "[FAIL] Arquivo nao encontrado: $required_file"
    exit 1
  fi
done

echo "== QA UI Login + Tema =="

check_contains "$LOGIN_FILE" "Perfil sindico no card de login" "Perfil SÍNDICO"
check_contains "$LOGIN_FILE" "Login inicia com todos os portais fechados" "const [activePortal, setActivePortal] = useState<AppRole | null>(null);"
check_contains "$LOGIN_FILE" "Clique no perfil alterna abertura/fechamento" "onActivate={() => setActivePortal((current) => (current === option.role ? null : option.role))}"
check_contains "$LOGIN_FILE" "Formulario renderiza somente quando ativo" "{active && ("
check_contains "$LOGIN_FILE" "Reset de portal no pageshow (cache navegador)" "window.addEventListener('pageshow', resetPortal);"
check_not_contains "$LOGIN_FILE" "Texto antigo de otimização removido" "Interface otimizada para web e app mobile, sem quebra de campos."
check_not_contains "$LOGIN_FILE" "Texto antigo de separação removido" "Separação de acesso por perfil com validação no backend."

check_contains "$FEATURES_FILE" "Feature flag de tema declarada" "FEATURE_THEME_TOGGLE"
check_contains "$ADMIN_DASHBOARD_FILE" "Tema abaixo do botao sair (dashboard principal)" "{FEATURE_THEME_TOGGLE && <ThemeToggle />}"
check_contains "$ADMIN_DASHBOARD_FILE" "Container vertical para sair + tema (dashboard principal)" "flex flex-col items-end gap-2"
check_contains "$ZELADOR_DASHBOARD_FILE" "Tema abaixo do botao sair (dashboard zelador)" "{FEATURE_THEME_TOGGLE && <ThemeToggle />}"
check_contains "$ZELADOR_DASHBOARD_FILE" "Container vertical para sair + tema (dashboard zelador)" "flex flex-col items-end gap-2"
check_not_contains "$APP_FILE" "Sem toggle de tema flutuante global no App" "{FEATURE_THEME_TOGGLE && <ThemeToggle />}"
check_contains "$MAIN_FILE" "ThemeProvider aplicado no bootstrap" "<ThemeProvider>"

check_contains "$THEME_TOGGLE_FILE" "Tema compacto com switch liga/desliga" "setTheme(isDark ? 'light' : 'dark')"
check_contains "$THEME_TOGGLE_FILE" "Switch com estado acessivel" "aria-pressed={isDark}"
check_contains "$THEME_TOGGLE_FILE" "Icone Lua no modo noturno" "{isDark ? <Moon size={14} /> : <Sun size={14} />}"
check_not_contains "$THEME_TOGGLE_FILE" "Sem texto Ligado/Desligado no toggle" "{isDark ? 'Ligado' : 'Desligado'}"

echo ""
echo "Resumo QA UI Login + Tema: PASS=$PASS FAIL=$FAIL"

if [ "$FAIL" -gt 0 ]; then
  exit 1
fi

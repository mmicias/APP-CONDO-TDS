#!/usr/bin/env bash
set -u

API="${API_URL:-http://localhost:3001}"
FRONT_FILE="${FRONT_FILE:-frontend/src/pages/LazerCondominio.tsx}"
SERVICE_FILE="${SERVICE_FILE:-frontend/src/services/lazer.ts}"
CONTROLLER_FILE="${CONTROLLER_FILE:-backend/src/modules/lazer/lazer.controller.ts}"
BACKEND_FILE="${BACKEND_FILE:-backend/src/modules/lazer/lazer.service.ts}"
SPEC_FILE="${SPEC_FILE:-docs/camera-module-spec.md}"
APP_FILE="${APP_FILE:-frontend/src/App.tsx}"
DASHBOARD_FILE="${DASHBOARD_FILE:-frontend/src/pages/Dashboard.tsx}"
ZELADOR_DASHBOARD_FILE="${ZELADOR_DASHBOARD_FILE:-frontend/src/pages/ZeladorDashboard.tsx}"
ADMIN_EMAIL="${ADMIN_EMAIL:-admin@condo.com}"
ADMIN_PASSWORD="${ADMIN_PASSWORD:-admin123}"
PROF_EMAIL="${PROF_EMAIL:-sindica@condo.com}"
PROF_PASSWORD="${PROF_PASSWORD:-Sindica@123}"
PROF_TENANT_ID="${PROF_TENANT_ID:-tenant-default}"

PASS=0
FAIL=0

ok(){ echo "[PASS] $1"; PASS=$((PASS+1)); }
ko(){ echo "[FAIL] $1"; FAIL=$((FAIL+1)); }

check_code() {
  local label="$1"
  local got="$2"
  local exp="$3"
  if [ "$got" = "$exp" ]; then ok "$label (HTTP $got)"; else ko "$label (HTTP $got, esperado $exp)"; fi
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

echo "== QA Lazer Module =="

for file in "$FRONT_FILE" "$SERVICE_FILE" "$CONTROLLER_FILE" "$BACKEND_FILE" "$APP_FILE" "$DASHBOARD_FILE" "$ZELADOR_DASHBOARD_FILE"; do
  if [ ! -f "$file" ]; then
    echo "[FAIL] Arquivo nao encontrado: $file"
    exit 1
  fi
done

check_contains "$FRONT_FILE" "Pagina de lazer declarada" "Lazer do Condomínio"
check_contains "$FRONT_FILE" "Status da piscina em destaque" "Piscina"
check_contains "$FRONT_FILE" "Agenda de espaços presente" "Agenda de espaços"
check_contains "$FRONT_FILE" "Formulario de agendamento presente" "Confirmar agendamento"
check_contains "$FRONT_FILE" "Texto de lembrete 72h/24h presente" "72 horas e 24 horas"
check_contains "$FRONT_FILE" "Calendario marca disponibilidade" "Dias em verde estão livres"
check_contains "$FRONT_FILE" "Texto operacional do zelador presente" "Visualização operacional do status da piscina e dos agendamentos de lazer do condomínio."
check_contains "$SERVICE_FILE" "Servico frontend consulta status da piscina" "/lazer/piscina/status"
check_contains "$SERVICE_FILE" "Servico frontend lista reservas" "/lazer/reservas"
check_contains "$CONTROLLER_FILE" "Controller expone GET status piscina" "@Get('piscina/status')"
check_contains "$CONTROLLER_FILE" "Controller expone POST reservas" "@Post('reservas')"
check_contains "$CONTROLLER_FILE" "Controller permite zelador na listagem" "@Roles('ADMIN', 'MORADOR', 'SINDICO_PROFISSIONAL', 'SUPER_ADMIN', 'ZELADOR')"
check_contains "$BACKEND_FILE" "Backend impede conflito de agenda" "Este espaço já está reservado para o período selecionado."
check_contains "$BACKEND_FILE" "Backend emite push para zelador ao agendar" "Push de novo agendamento emitido para zeladores"
check_contains "$BACKEND_FILE" "Backend processa lembretes do modulo" 'this.logger.log(`Lembretes de ${hours}h processados: ${reservas.length}`)'
check_contains "$APP_FILE" "App registra rota /lazer" "path=\"/lazer\""
check_contains "$DASHBOARD_FILE" "Dashboard admin mostra atalho de lazer" "Lazer"
check_contains "$DASHBOARD_FILE" "Dashboard morador mostra Piscina e Reservas" "Piscina e Reservas"
check_contains "$ZELADOR_DASHBOARD_FILE" "Dashboard zelador mostra agendamentos do condominio" "Agendamentos do Condomínio"

docs_code=$(curl -s -o /tmp/qa_lazer_docs.json -w "%{http_code}" "$API/docs")
check_code "API docs" "$docs_code" "200"

admin_login_code=$(curl -s -o /tmp/qa_lazer_admin_login.json -w "%{http_code}" -X POST "$API/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\",\"portal\":\"ADMIN\"}")
check_code "Admin login" "$admin_login_code" "200"
ADMIN_TOKEN=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_lazer_admin_login.json','utf8'));process.stdout.write(j.access_token||'')")
if [ -z "$ADMIN_TOKEN" ]; then
  ko "Token admin ausente"
  echo ""
  echo "Resumo QA Lazer Module: PASS=$PASS FAIL=$FAIL"
  exit 1
fi

prof_login_code=$(curl -s -o /tmp/qa_lazer_prof_login.json -w "%{http_code}" -X POST "$API/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$PROF_EMAIL\",\"password\":\"$PROF_PASSWORD\",\"portal\":\"SINDICO_PROFISSIONAL\",\"tenantId\":\"$PROF_TENANT_ID\"}")
check_code "Administrador login" "$prof_login_code" "200"
PROF_TOKEN=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_lazer_prof_login.json','utf8'));process.stdout.write(j.access_token||'')")

ts=$(date +%s)
M_EMAIL="qa.lazer.$ts@condo.com"
M_CPF="7${ts}"

morador_reg_code=$(curl -s -o /tmp/qa_lazer_morador_reg.json -w "%{http_code}" -X POST "$API/auth/register" \
  -H 'Content-Type: application/json' \
  -d "{\"nome\":\"QA Lazer Morador\",\"email\":\"$M_EMAIL\",\"cpf\":\"$M_CPF\",\"apto\":\"201\",\"bloco\":\"B\",\"password\":\"12345678\"}")
check_code "Morador register" "$morador_reg_code" "201"

morador_login_code=$(curl -s -o /tmp/qa_lazer_morador_login.json -w "%{http_code}" -X POST "$API/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$M_EMAIL\",\"password\":\"12345678\",\"portal\":\"MORADOR\"}")
check_code "Morador login" "$morador_login_code" "200"
M_TOKEN=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_lazer_morador_login.json','utf8'));process.stdout.write(j.access_token||'')")

ZELADOR_LOGIN="zelador.lazer.$ts"
zelador_create_code=$(curl -s -o /tmp/qa_lazer_zelador_create.json -w "%{http_code}" -X POST "$API/users" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H 'Content-Type: application/json' \
  -d "{\"nome\":\"QA Lazer Zelador\",\"login\":\"$ZELADOR_LOGIN\",\"password\":\"12345678\",\"role\":\"ZELADOR\"}")
check_code "Admin cria zelador de lazer" "$zelador_create_code" "201"

zelador_login_code=$(curl -s -o /tmp/qa_lazer_zelador_login.json -w "%{http_code}" -X POST "$API/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"matricula\":\"$ZELADOR_LOGIN\",\"password\":\"12345678\",\"portal\":\"ZELADOR\"}")
check_code "Zelador login" "$zelador_login_code" "200"
Z_TOKEN=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_lazer_zelador_login.json','utf8'));process.stdout.write(j.access_token||'')")

pool_get_code=$(curl -s -o /tmp/qa_lazer_pool.json -w "%{http_code}" "$API/lazer/piscina/status" \
  -H "Authorization: Bearer $M_TOKEN")
check_code "Morador consulta status da piscina" "$pool_get_code" "200"

pool_patch_code=$(curl -s -o /tmp/qa_lazer_pool_patch.json -w "%{http_code}" -X PATCH "$API/lazer/piscina/status" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"status":"LIMPEZA","observacao":"Limpeza programada QA"}')
check_code "Admin atualiza status da piscina" "$pool_patch_code" "200"

pool_prof_code=$(curl -s -o /tmp/qa_lazer_pool_prof.json -w "%{http_code}" "$API/lazer/piscina/status" \
  -H "Authorization: Bearer $PROF_TOKEN")
check_code "Administrador consulta status da piscina" "$pool_prof_code" "200"

tomorrow=$(date -u -d '+1 day' +%F 2>/dev/null || python3 - <<'PY'
from datetime import datetime, timedelta, timezone
print((datetime.now(timezone.utc)+timedelta(days=1)).strftime('%Y-%m-%d'))
PY
)
start_at="${tomorrow}T18:00:00.000Z"
end_at="${tomorrow}T22:00:00.000Z"

reserva_code=$(curl -s -o /tmp/qa_lazer_reserva.json -w "%{http_code}" -X POST "$API/lazer/reservas" \
  -H "Authorization: Bearer $M_TOKEN" \
  -H 'Content-Type: application/json' \
  -d "{\"tipoEspaco\":\"CHURRASQUEIRA\",\"titulo\":\"Reserva QA\",\"observacao\":\"Teste automatizado\",\"inicioAt\":\"$start_at\",\"fimAt\":\"$end_at\"}")
check_code "Morador cria reserva da churrasqueira" "$reserva_code" "201"
RESERVA_ID=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_lazer_reserva.json','utf8'));process.stdout.write(j.id||'')")

reserva_conflict_code=$(curl -s -o /tmp/qa_lazer_reserva_conflict.json -w "%{http_code}" -X POST "$API/lazer/reservas" \
  -H "Authorization: Bearer $M_TOKEN" \
  -H 'Content-Type: application/json' \
  -d "{\"tipoEspaco\":\"CHURRASQUEIRA\",\"titulo\":\"Reserva QA conflito\",\"inicioAt\":\"$start_at\",\"fimAt\":\"$end_at\"}")
check_code "Reserva conflitante bloqueada" "$reserva_conflict_code" "409"

list_reservas_code=$(curl -s -o /tmp/qa_lazer_reservas_list.json -w "%{http_code}" "$API/lazer/reservas?tipoEspaco=CHURRASQUEIRA" \
  -H "Authorization: Bearer $ADMIN_TOKEN")
check_code "Admin lista reservas do espaco" "$list_reservas_code" "200"

list_reservas_zelador_code=$(curl -s -o /tmp/qa_lazer_reservas_zelador_list.json -w "%{http_code}" "$API/lazer/reservas?tipoEspaco=CHURRASQUEIRA" \
  -H "Authorization: Bearer $Z_TOKEN")
check_code "Zelador lista reservas do espaco" "$list_reservas_zelador_code" "200"

cancel_code=$(curl -s -o /tmp/qa_lazer_cancel.json -w "%{http_code}" -X PATCH "$API/lazer/reservas/$RESERVA_ID/cancelar" \
  -H "Authorization: Bearer $M_TOKEN")
check_code "Morador cancela propria reserva" "$cancel_code" "200"

echo ""
echo "Resumo QA Lazer Module: PASS=$PASS FAIL=$FAIL"

if [ "$FAIL" -gt 0 ]; then
  exit 1
fi

#!/usr/bin/env bash
set -u

API="${API_URL:-http://localhost:3001}"
FRONT_FILE="${FRONT_FILE:-frontend/src/pages/LazerCondominio.tsx}"
ADMIN_CONDOMINIO_FILE="${ADMIN_CONDOMINIO_FILE:-frontend/src/pages/AdminCondominio.tsx}"
SERVICE_FILE="${SERVICE_FILE:-frontend/src/services/lazer.ts}"
CONTROLLER_FILE="${CONTROLLER_FILE:-backend/src/modules/lazer/lazer.controller.ts}"
BACKEND_FILE="${BACKEND_FILE:-backend/src/modules/lazer/lazer.service.ts}"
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

for file in "$FRONT_FILE" "$ADMIN_CONDOMINIO_FILE" "$SERVICE_FILE" "$CONTROLLER_FILE" "$BACKEND_FILE" "$APP_FILE" "$DASHBOARD_FILE" "$ZELADOR_DASHBOARD_FILE"; do
  if [ ! -f "$file" ]; then
    echo "[FAIL] Arquivo nao encontrado: $file"
    exit 1
  fi
done

check_contains "$FRONT_FILE" "Pagina de lazer declarada" "Áreas do Condomínio"
check_contains "$FRONT_FILE" "Status da piscina em destaque" "Piscina"
check_contains "$FRONT_FILE" "Agenda de areas comuns presente" "Informações e agenda da área selecionada"
check_contains "$FRONT_FILE" "Formulario de agendamento presente" "Confirmar agendamento"
check_contains "$FRONT_FILE" "Texto de lembrete 72h/24h presente" "72 horas e 24 horas"
check_contains "$FRONT_FILE" "Calendario marca disponibilidade" "hasReservations ? 'Agendado' : 'Livre'"
check_contains "$FRONT_FILE" "Texto operacional do zelador presente" "Visualização operacional das áreas comuns, incluindo piscina, áreas informativas e reservas do condomínio."
check_contains "$ADMIN_CONDOMINIO_FILE" "Tela administrativa contem cadastro de areas" "Áreas comuns do condomínio"
check_contains "$ADMIN_CONDOMINIO_FILE" "Tela administrativa permite criar nova area" "Nova área comum"
check_contains "$SERVICE_FILE" "Servico frontend consulta status da piscina" "/lazer/piscina/status"
check_contains "$SERVICE_FILE" "Servico frontend lista areas comuns" "/lazer/areas-comuns"
check_contains "$SERVICE_FILE" "Servico frontend usa areaComumId nas reservas" "areaComumId"
check_contains "$CONTROLLER_FILE" "Controller expone GET areas-comuns" "@Get('areas-comuns')"
check_contains "$CONTROLLER_FILE" "Controller expone POST areas-comuns" "@Post('areas-comuns')"
check_contains "$CONTROLLER_FILE" "Controller expone PATCH areas-comuns/:id" "@Patch('areas-comuns/:id')"
check_contains "$CONTROLLER_FILE" "Controller expone POST reservas" "@Post('reservas')"
check_contains "$BACKEND_FILE" "Backend garante areas padrao do condominio" "ensureDefaultAreas"
check_contains "$BACKEND_FILE" "Backend impede conflito de agenda" "Esta área comum já está reservada para o período selecionado."
check_contains "$BACKEND_FILE" "Backend emite push para zelador ao agendar" "Push de novo agendamento emitido para zeladores"
check_contains "$BACKEND_FILE" "Backend processa lembretes do modulo" 'this.logger.log(`Lembretes de ${hours}h processados: ${reservas.length}`)'
check_contains "$APP_FILE" "App registra rota /lazer" 'path="/lazer"'
check_contains "$APP_FILE" "App libera rota /lazer para zelador" "roles={['ADMIN', 'MORADOR', 'SINDICO_PROFISSIONAL', 'ZELADOR']}"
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
Z_EMAIL="qa.lazer.zelador.$ts@condo.com"
Z_CPF="6${ts}"
AREA_NOME="Academia QA $ts"
AREA_DESCRICAO="Uso compartilhado QA $ts"

morador_reg_code=$(curl -s -o /tmp/qa_lazer_morador_reg.json -w "%{http_code}" -X POST "$API/auth/register" \
  -H 'Content-Type: application/json' \
  -d "{\"nome\":\"QA Lazer Morador\",\"email\":\"$M_EMAIL\",\"cpf\":\"$M_CPF\",\"apto\":\"201\",\"bloco\":\"B\",\"password\":\"12345678\"}")
check_code "Morador register" "$morador_reg_code" "201"

morador_login_code=$(curl -s -o /tmp/qa_lazer_morador_login.json -w "%{http_code}" -X POST "$API/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$M_EMAIL\",\"password\":\"12345678\",\"portal\":\"MORADOR\"}")
check_code "Morador login" "$morador_login_code" "200"
M_TOKEN=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_lazer_morador_login.json','utf8'));process.stdout.write(j.access_token||'')")

zelador_create_code=$(curl -s -o /tmp/qa_lazer_zelador_create.json -w "%{http_code}" -X POST "$API/users" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H 'Content-Type: application/json' \
  -d "{\"nome\":\"QA Lazer Zelador\",\"email\":\"$Z_EMAIL\",\"cpf\":\"$Z_CPF\",\"password\":\"12345678\",\"apto\":\"00\",\"bloco\":\"ADM\",\"role\":\"ZELADOR\"}")
check_code "Admin cria zelador de lazer" "$zelador_create_code" "201"

zelador_login_code=$(curl -s -o /tmp/qa_lazer_zelador_login.json -w "%{http_code}" -X POST "$API/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"matricula\":\"$Z_CPF\",\"password\":\"12345678\",\"portal\":\"ZELADOR\"}")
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

areas_list_code=$(curl -s -o /tmp/qa_lazer_areas_list.json -w "%{http_code}" "$API/lazer/areas-comuns" \
  -H "Authorization: Bearer $M_TOKEN")
check_code "Morador lista areas comuns ativas" "$areas_list_code" "200"
DEFAULT_AREA_ID=$(node -e "const fs=require('fs');const items=JSON.parse(fs.readFileSync('/tmp/qa_lazer_areas_list.json','utf8'));const found=Array.isArray(items)?(items.find((item)=>item.slug==='churrasqueira')||items[0]):null;process.stdout.write(found?.id||'')")
if [ -n "$DEFAULT_AREA_ID" ]; then
  ok "Area comum padrao disponivel para reserva"
else
  ko "Area comum padrao nao encontrada"
fi

create_area_code=$(curl -s -o /tmp/qa_lazer_area_create.json -w "%{http_code}" -X POST "$API/lazer/areas-comuns" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H 'Content-Type: application/json' \
  -d "{\"nome\":\"$AREA_NOME\",\"descricao\":\"$AREA_DESCRICAO\",\"tipo\":\"OUTRA\",\"permiteReserva\":true,\"localizacao\":\"Bloco B\",\"horarioFuncionamento\":\"08h às 22h\"}")
check_code "Admin cria area comum dinamica" "$create_area_code" "201"
AREA_ID=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_lazer_area_create.json','utf8'));process.stdout.write(j.id||'')")
if [ -n "$AREA_ID" ]; then
  ok "Nova area comum retornou id"
else
  ko "Nova area comum sem id"
fi

update_area_code=$(curl -s -o /tmp/qa_lazer_area_update.json -w "%{http_code}" -X PATCH "$API/lazer/areas-comuns/$AREA_ID" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H 'Content-Type: application/json' \
  -d "{\"descricao\":\"Area atualizada QA\"}")
check_code "Admin atualiza descricao da area comum" "$update_area_code" "200"

areas_admin_list_code=$(curl -s -o /tmp/qa_lazer_areas_admin_list.json -w "%{http_code}" "$API/lazer/areas-comuns?includeInactive=true" \
  -H "Authorization: Bearer $ADMIN_TOKEN")
check_code "Admin lista areas comuns incluindo inativas" "$areas_admin_list_code" "200"

areas_list_after_code=$(curl -s -o /tmp/qa_lazer_areas_list_after.json -w "%{http_code}" "$API/lazer/areas-comuns" \
  -H "Authorization: Bearer $M_TOKEN")
check_code "Morador enxerga nova area comum ativa" "$areas_list_after_code" "200"
AREA_VISIBLE=$(node -e "const fs=require('fs');const items=JSON.parse(fs.readFileSync('/tmp/qa_lazer_areas_list_after.json','utf8'));process.stdout.write(Array.isArray(items)&&items.some((item)=>item.id==='${AREA_ID}')?'1':'')")
if [ "$AREA_VISIBLE" = "1" ]; then
  ok "Nova area comum visivel ao morador"
else
  ko "Nova area comum nao visivel ao morador"
fi

tomorrow=$(node -e "const d=new Date(Date.now()+24*60*60*1000);process.stdout.write(d.toISOString().slice(0,10));")
start_at="${tomorrow}T18:00:00.000Z"
end_at="${tomorrow}T22:00:00.000Z"

reserva_code=$(curl -s -o /tmp/qa_lazer_reserva.json -w "%{http_code}" -X POST "$API/lazer/reservas" \
  -H "Authorization: Bearer $M_TOKEN" \
  -H 'Content-Type: application/json' \
  -d "{\"areaComumId\":\"$AREA_ID\",\"titulo\":\"Reserva QA\",\"observacao\":\"Teste automatizado\",\"inicioAt\":\"$start_at\",\"fimAt\":\"$end_at\"}")
check_code "Morador cria reserva da area comum dinamica" "$reserva_code" "201"
RESERVA_ID=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_lazer_reserva.json','utf8'));process.stdout.write(j.id||'')")

reserva_conflict_code=$(curl -s -o /tmp/qa_lazer_reserva_conflict.json -w "%{http_code}" -X POST "$API/lazer/reservas" \
  -H "Authorization: Bearer $M_TOKEN" \
  -H 'Content-Type: application/json' \
  -d "{\"areaComumId\":\"$AREA_ID\",\"titulo\":\"Reserva QA conflito\",\"inicioAt\":\"$start_at\",\"fimAt\":\"$end_at\"}")
check_code "Reserva conflitante bloqueada" "$reserva_conflict_code" "409"

list_reservas_code=$(curl -s -o /tmp/qa_lazer_reservas_list.json -w "%{http_code}" "$API/lazer/reservas?areaComumId=$AREA_ID" \
  -H "Authorization: Bearer $ADMIN_TOKEN")
check_code "Admin lista reservas da area comum" "$list_reservas_code" "200"

list_reservas_zelador_code=$(curl -s -o /tmp/qa_lazer_reservas_zelador_list.json -w "%{http_code}" "$API/lazer/reservas?areaComumId=$AREA_ID" \
  -H "Authorization: Bearer $Z_TOKEN")
check_code "Zelador lista reservas da area comum" "$list_reservas_zelador_code" "200"

cancel_code=$(curl -s -o /tmp/qa_lazer_cancel.json -w "%{http_code}" -X PATCH "$API/lazer/reservas/$RESERVA_ID/cancelar" \
  -H "Authorization: Bearer $M_TOKEN")
check_code "Morador cancela propria reserva" "$cancel_code" "200"

deactivate_area_code=$(curl -s -o /tmp/qa_lazer_area_deactivate.json -w "%{http_code}" -X PATCH "$API/lazer/areas-comuns/$AREA_ID" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"ativo":false}')
check_code "Admin desativa area comum" "$deactivate_area_code" "200"

areas_list_hidden_code=$(curl -s -o /tmp/qa_lazer_areas_hidden.json -w "%{http_code}" "$API/lazer/areas-comuns" \
  -H "Authorization: Bearer $M_TOKEN")
check_code "Morador lista areas comuns apos desativacao" "$areas_list_hidden_code" "200"
AREA_HIDDEN=$(node -e "const fs=require('fs');const items=JSON.parse(fs.readFileSync('/tmp/qa_lazer_areas_hidden.json','utf8'));process.stdout.write(Array.isArray(items)&&items.some((item)=>item.id==='${AREA_ID}')?'':'1')")
if [ "$AREA_HIDDEN" = "1" ]; then
  ok "Area comum inativa deixa de aparecer para morador"
else
  ko "Area comum inativa ainda aparece para morador"
fi

areas_admin_after_code=$(curl -s -o /tmp/qa_lazer_areas_admin_after.json -w "%{http_code}" "$API/lazer/areas-comuns?includeInactive=true" \
  -H "Authorization: Bearer $ADMIN_TOKEN")
check_code "Admin segue vendo areas inativas" "$areas_admin_after_code" "200"
AREA_INACTIVE_VISIBLE=$(node -e "const fs=require('fs');const items=JSON.parse(fs.readFileSync('/tmp/qa_lazer_areas_admin_after.json','utf8'));process.stdout.write(Array.isArray(items)&&items.some((item)=>item.id==='${AREA_ID}'&&item.ativo===false)?'1':'')")
if [ "$AREA_INACTIVE_VISIBLE" = "1" ]; then
  ok "Area comum inativa permanece visivel para administracao"
else
  ko "Area comum inativa nao apareceu corretamente para administracao"
fi

echo ""
echo "Resumo QA Lazer Module: PASS=$PASS FAIL=$FAIL"

if [ "$FAIL" -gt 0 ]; then
  exit 1
fi

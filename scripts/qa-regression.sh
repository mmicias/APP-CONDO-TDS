#!/usr/bin/env bash
set -u

API="${API_URL:-http://localhost:3001}"
FRONT="${FRONT_URL:-http://localhost:5173}"
ADMIN_EMAIL="${ADMIN_EMAIL:-admin@condo.com}"
ADMIN_PASSWORD="${ADMIN_PASSWORD:-admin123}"
DASHBOARD_FILE="${DASHBOARD_FILE:-frontend/src/pages/Dashboard.tsx}"
APP_FILE="${APP_FILE:-frontend/src/App.tsx}"
PORTAL_CONFIG_FILE="${PORTAL_CONFIG_FILE:-frontend/src/utils/portalConfig.ts}"
PORTAL_HOOK_FILE="${PORTAL_HOOK_FILE:-frontend/src/hooks/usePortalConfig.ts}"
PORTAL_SUPPORT_FILE="${PORTAL_SUPPORT_FILE:-frontend/src/components/PortalSupportPanel.tsx}"
AUTH_CONTEXT_FILE="${AUTH_CONTEXT_FILE:-frontend/src/context/AuthContext.tsx}"
THEME_CONTEXT_FILE="${THEME_CONTEXT_FILE:-frontend/src/context/ThemeContext.tsx}"
MORADOR_PORTAL_FILE="${MORADOR_PORTAL_FILE:-frontend/src/pages/MoradorPortalHome.tsx}"
MORADOR_AVISOS_FILE="${MORADOR_AVISOS_FILE:-frontend/src/pages/MoradorAvisos.tsx}"
PROF_EMAIL="${PROF_EMAIL:-sindica@condo.com}"
PROF_PASSWORD="${PROF_PASSWORD:-Sindica@123}"
PROF_TENANT_ID="${PROF_TENANT_ID:-tenant-default}"

PASS=0
FAIL=0

ok(){ echo "[PASS] $1"; PASS=$((PASS+1)); }
ko(){ echo "[FAIL] $1"; FAIL=$((FAIL+1)); }
check_code(){
  local name="$1"; local got="$2"; local exp="$3"
  if [ "$got" = "$exp" ]; then ok "$name (HTTP $got)"; else ko "$name (HTTP $got, esperado $exp)"; fi
}
check_contains_file() {
  local file="$1"; local name="$2"; local pattern="$3"
  if grep -Fq -- "$pattern" "$file"; then
    ok "$name"
  else
    ko "$name (padrao nao encontrado: $pattern)"
  fi
}
check_not_contains_file() {
  local file="$1"; local name="$2"; local pattern="$3"
  if grep -Fq -- "$pattern" "$file"; then
    ko "$name (padrao deveria estar ausente: $pattern)"
  else
    ok "$name"
  fi
}

base64 -d > /tmp/qa_reg_pixel.png <<'B64'
iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9WnN6P8AAAAASUVORK5CYII=
B64

code=$(curl -s -o /tmp/qa_reg_front_root.html -w "%{http_code}" "$FRONT")
check_code "Frontend root" "$code" "200"

for front_path in \
  "/morador/login" \
  "/meu-condominio" \
  "/morador/minha-unidade" \
  "/morador/mural" \
  "/morador/comunidade" \
  "/morador/contatos" \
  "/regimento-interno"; do
  code=$(curl -s -o /tmp/qa_reg_front_route.html -w "%{http_code}" "$FRONT$front_path")
  check_code "Frontend route $front_path" "$code" "200"
done

code=$(curl -s -o /tmp/qa_reg_health.json -w "%{http_code}" "$API/health")
check_code "API health" "$code" "200"

code=$(curl -s -o /tmp/qa_reg_admin_login.json -w "%{http_code}" -X POST "$API/auth/login" \
  -c /tmp/qa_reg_admin.cookies \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\",\"portal\":\"ADMIN\"}")
check_code "Admin login" "$code" "200"
ADMIN_TOKEN=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_reg_admin_login.json','utf8'));process.stdout.write(j.access_token||'')")
if [ -z "$ADMIN_TOKEN" ]; then
  ko "Token admin ausente"
  echo ""
  echo "Resumo regressao: PASS=$PASS FAIL=$FAIL"
  exit 1
fi

code=$(curl -s -o /tmp/qa_reg_prof_login.json -w "%{http_code}" -X POST "$API/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$PROF_EMAIL\",\"password\":\"$PROF_PASSWORD\",\"portal\":\"SINDICO_PROFISSIONAL\",\"tenantId\":\"$PROF_TENANT_ID\"}")
check_code "Login administrador" "$code" "200"
PROF_TOKEN=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_reg_prof_login.json','utf8'));process.stdout.write(j.access_token||'')")
if [ -z "$PROF_TOKEN" ]; then
  ko "Token administrador ausente"
fi

ts=$(date +%s)
Z_EMAIL="qa.reg.zelador.$ts@condo.com"
Z_CPF="5${ts}"
M_EMAIL="qa.reg.morador.$ts@condo.com"
M_CPF="4${ts}"

code=$(curl -s -o /tmp/qa_reg_zelador_create.json -w "%{http_code}" -X POST "$API/users" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d "{\"nome\":\"QA Regressao Zelador\",\"email\":\"$Z_EMAIL\",\"cpf\":\"$Z_CPF\",\"apto\":\"00\",\"bloco\":\"ADM\",\"password\":\"12345678\",\"role\":\"ZELADOR\"}")
check_code "Criar zelador" "$code" "201"

code=$(curl -s -o /tmp/qa_reg_zelador_login.json -w "%{http_code}" -X POST "$API/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"matricula\":\"$Z_CPF\",\"password\":\"12345678\",\"portal\":\"ZELADOR\"}")
check_code "Login zelador" "$code" "200"
Z_TOKEN=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_reg_zelador_login.json','utf8'));process.stdout.write(j.access_token||'')")
if [ -z "$Z_TOKEN" ]; then
  ko "Token zelador ausente"
fi

code=$(curl -s -o /tmp/qa_reg_morador_register.json -w "%{http_code}" -X POST "$API/auth/register" \
  -H 'Content-Type: application/json' \
  -d "{\"nome\":\"QA Regressao Morador\",\"email\":\"$M_EMAIL\",\"cpf\":\"$M_CPF\",\"apto\":\"101\",\"bloco\":\"A\",\"password\":\"12345678\"}")
check_code "Registrar morador" "$code" "201"

code=$(curl -s -o /tmp/qa_reg_morador_login.json -w "%{http_code}" -X POST "$API/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$M_EMAIL\",\"password\":\"12345678\",\"portal\":\"MORADOR\"}")
check_code "Login morador" "$code" "200"
M_TOKEN=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_reg_morador_login.json','utf8'));process.stdout.write(j.access_token||'')")
if [ -z "$M_TOKEN" ]; then
  ko "Token morador ausente"
fi

code=$(curl -s -o /tmp/qa_reg_tel_support_create.json -w "%{http_code}" -X POST "$API/telefones-uteis" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"categoria":"EMERGENCIA","nome":"Emergência QA Regressão","profissao":"Validação compartilhada","contato":"190"}')
check_code "Admin cria contato util compartilhado" "$code" "201"
TEL_SUPPORT_ID=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_reg_tel_support_create.json','utf8'));process.stdout.write(j.id||'')")

code=$(curl -s -o /tmp/qa_reg_tel_morador.json -w "%{http_code}" "$API/telefones-uteis" \
  -H "Authorization: Bearer $M_TOKEN")
check_code "Morador lista contatos uteis" "$code" "200"
tel_morador_ok=$(node -e "const fs=require('fs');const list=JSON.parse(fs.readFileSync('/tmp/qa_reg_tel_morador.json','utf8'));const ok=Array.isArray(list)&&list.some((item)=>item.id==='${TEL_SUPPORT_ID}'&&item.nome==='Emergência QA Regressão');process.stdout.write(ok?'1':'0');")
if [ "$tel_morador_ok" = "1" ]; then
  ok "Morador enxerga contato util criado pela síndica"
else
  ko "Morador nao enxerga contato util criado pela síndica"
fi

code=$(curl -s -o /tmp/qa_reg_tel_zelador.json -w "%{http_code}" "$API/telefones-uteis" \
  -H "Authorization: Bearer $Z_TOKEN")
check_code "Zelador lista contatos uteis" "$code" "200"
tel_zelador_ok=$(node -e "const fs=require('fs');const list=JSON.parse(fs.readFileSync('/tmp/qa_reg_tel_zelador.json','utf8'));const ok=Array.isArray(list)&&list.some((item)=>item.id==='${TEL_SUPPORT_ID}'&&item.nome==='Emergência QA Regressão');process.stdout.write(ok?'1':'0');")
if [ "$tel_zelador_ok" = "1" ]; then
  ok "Zelador enxerga contato util criado pela síndica"
else
  ko "Zelador nao enxerga contato util criado pela síndica"
fi

code=$(curl -s -o /tmp/qa_reg_session_admin.json -w "%{http_code}" -X POST "$API/auth/session" \
  -b /tmp/qa_reg_admin.cookies)
check_code "Sessao admin restaurada via cookie" "$code" "200"

code=$(curl -s -o /tmp/qa_reg_logout_admin.json -w "%{http_code}" -X POST "$API/auth/logout" \
  -b /tmp/qa_reg_admin.cookies \
  -c /tmp/qa_reg_admin.cookies)
check_code "Logout admin via cookie" "$code" "200"

code=$(curl -s -o /tmp/qa_reg_session_after_logout.json -w "%{http_code}" -X POST "$API/auth/session" \
  -b /tmp/qa_reg_admin.cookies)
check_code "Sessao admin invalidada apos logout" "$code" "401"

# Regressao 1: fluxo ocorrencias com atendimento
code=$(curl -s -o /tmp/qa_reg_occ_create.json -w "%{http_code}" -X POST "$API/ocorrencias" \
  -H "Authorization: Bearer $M_TOKEN" \
  -F "titulo=Regressao ocorrencia" \
  -F "descricao=Validar atendimento com observacao" \
  -F "local=Bloco A" \
  -F "file=@/tmp/qa_reg_pixel.png;type=image/png")
check_code "Ocorrencia criada por morador" "$code" "201"
OCC_ID=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_reg_occ_create.json','utf8'));process.stdout.write(j.id||'')")

code=$(curl -s -o /tmp/qa_reg_occ_update.json -w "%{http_code}" -X PATCH "$API/ocorrencias/$OCC_ID/status" \
  -H "Authorization: Bearer $Z_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"status":"EM_ANDAMENTO","observacaoAtendimento":"Equipe de zeladoria acionada."}')
check_code "Ocorrencia atualizada por zelador" "$code" "200"

code=$(curl -s -o /tmp/qa_reg_occ_admin_list.json -w "%{http_code}" "$API/ocorrencias" \
  -H "Authorization: Bearer $ADMIN_TOKEN")
check_code "Admin lista ocorrencias" "$code" "200"

occ_admin_check=$(node -e "const fs=require('fs');const list=JSON.parse(fs.readFileSync('/tmp/qa_reg_occ_admin_list.json','utf8'));const id='$OCC_ID';const item=(Array.isArray(list)?list:[]).find((x)=>x.id===id);const ok=item&&item.status==='EM_ANDAMENTO'&&String(item.observacaoAtendimento||'').length>0&&String(item.atendidoPorId||'').length>0;process.stdout.write(ok?'1':'0');")
if [ "$occ_admin_check" = "1" ]; then
  ok "Dados de atendimento persistidos na ocorrencia"
else
  ko "Dados de atendimento ausentes na ocorrencia"
fi

code=$(curl -s -o /tmp/qa_reg_occ_morador_list.json -w "%{http_code}" "$API/ocorrencias" \
  -H "Authorization: Bearer $M_TOKEN")
check_code "Morador lista ocorrencias" "$code" "200"
occ_morador_check=$(node -e "const fs=require('fs');const list=JSON.parse(fs.readFileSync('/tmp/qa_reg_occ_morador_list.json','utf8'));const id='$OCC_ID';const item=(Array.isArray(list)?list:[]).find((x)=>x.id===id);const ok=item&&item.status==='EM_ANDAMENTO';process.stdout.write(ok?'1':'0');")
if [ "$occ_morador_check" = "1" ]; then
  ok "Morador enxerga status atualizado da ocorrencia"
else
  ko "Morador nao enxerga status atualizado da ocorrencia"
fi

code=$(curl -s -o /tmp/qa_reg_morador_aviso_create.json -w "%{http_code}" -X POST "$API/morador/avisos" \
  -H "Authorization: Bearer $M_TOKEN" \
  -F "titulo=Regressao aviso morador" \
  -F "descricao=Teste de disponibilidade administrativa" \
  -F "tipo=INFORME" \
  -F "status=INICIADO" \
  -F "fotosAntes=@/tmp/qa_reg_pixel.png;type=image/png")
check_code "Morador cria aviso" "$code" "201"

code=$(curl -s -o /tmp/qa_reg_morador_aviso_admin.json -w "%{http_code}" "$API/morador/avisos?page=1&limit=10" \
  -H "Authorization: Bearer $ADMIN_TOKEN")
check_code "Admin lista avisos do morador" "$code" "200"

code=$(curl -s -o /tmp/qa_reg_morador_aviso_prof.json -w "%{http_code}" "$API/morador/avisos?page=1&limit=10" \
  -H "Authorization: Bearer $PROF_TOKEN")
check_code "Administrador lista avisos do morador" "$code" "200"

# Regressao 2: rotinas zeladoria
ROTINA_TITULO="Rotina regressao checklist $ts"
code=$(curl -s -o /tmp/qa_reg_rotina_create.json -w "%{http_code}" -X POST "$API/zeladoria/rotinas" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d "{\"diaSemana\":1,\"categoria\":\"ZELADORIA\",\"titulo\":\"$ROTINA_TITULO\",\"descricao\":\"Validar rotina semanal\",\"ativa\":true}")
check_code "Admin cria rotina da zeladoria" "$code" "201"

code=$(curl -s -o /tmp/qa_reg_checklist_zelador.json -w "%{http_code}" "$API/zeladoria/checklist/semana" \
  -H "Authorization: Bearer $Z_TOKEN")
check_code "Zelador lista rotinas zeladoria" "$code" "200"

CHECKLIST_ITEM_ID=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_reg_checklist_zelador.json','utf8'));const title=process.argv[1];const item=(j.items||[]).find((x)=>x.titulo===title)||{};process.stdout.write(item.id||'')" "$ROTINA_TITULO")
CHECKLIST_WEEK_START=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_reg_checklist_zelador.json','utf8'));process.stdout.write(j.weekStartAt||'')")
CHECKLIST_BEFORE_DONE=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_reg_checklist_zelador.json','utf8'));const item=(j.items||[]).find((x)=>x.id==='${CHECKLIST_ITEM_ID}')||{};process.stdout.write(item.concluida?'1':'0')")
if [ -z "$CHECKLIST_ITEM_ID" ]; then
  ko "Rotinas zeladoria sem item para teste"
else
  ok "Rotinas zeladoria retornaram item para validacao"
fi

code=$(curl -s -o /tmp/qa_reg_checklist_toggle_blocked.json -w "%{http_code}" -X PATCH "$API/zeladoria/checklist/items/$CHECKLIST_ITEM_ID/toggle" \
  -H "Authorization: Bearer $Z_TOKEN")
check_code "Zelador nao conclui rotina sem foto" "$code" "400"

code=$(curl -s -o /tmp/qa_reg_checklist_evidencias.json -w "%{http_code}" -X PATCH "$API/zeladoria/checklist/items/$CHECKLIST_ITEM_ID/evidencias" \
  -H "Authorization: Bearer $Z_TOKEN" \
  -F "anexosConclusao=@/tmp/qa_reg_pixel.png;type=image/png")
check_code "Zelador envia foto de conclusao da rotina" "$code" "200"
checklist_evidencias_ok=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_reg_checklist_evidencias.json','utf8'));const ok=Array.isArray(j.anexosConclusao)&&j.anexosConclusao.length>0;process.stdout.write(ok?'1':'0');")
if [ "$checklist_evidencias_ok" = "1" ]; then
  ok "Rotina zeladoria armazenou foto de conclusao"
else
  ko "Rotina zeladoria nao armazenou foto de conclusao"
fi

code=$(curl -s -o /tmp/qa_reg_checklist_toggle.json -w "%{http_code}" -X PATCH "$API/zeladoria/checklist/items/$CHECKLIST_ITEM_ID/toggle" \
  -H "Authorization: Bearer $Z_TOKEN")
check_code "Zelador conclui rotina com foto" "$code" "200"

code=$(curl -s -o /tmp/qa_reg_checklist_admin.json -w "%{http_code}" "$API/zeladoria/checklist/semana?weekStart=$CHECKLIST_WEEK_START" \
  -H "Authorization: Bearer $ADMIN_TOKEN")
check_code "Admin lista rotinas apos conclusao" "$code" "200"
checklist_after=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_reg_checklist_admin.json','utf8'));const item=(j.items||[]).find((x)=>x.id==='${CHECKLIST_ITEM_ID}')||{};const after=!!item.concluida;const hasOwner=String(item.concluidaPorNome||'').length>0;const hasEvidencias=Array.isArray(item.anexosConclusao)&&item.anexosConclusao.length>0;const ok=after&&hasOwner&&hasEvidencias;process.stdout.write(ok?'1':'0');")
if [ "$checklist_after" = "1" ]; then
  ok "Conclusao e foto da rotina refletidas para administracao"
else
  ko "Conclusao ou foto da rotina nao refletiram para administracao"
fi

# Regressao 3: segregacao de solicitacoes do zelador
code=$(curl -s -o /tmp/qa_reg_sol_zel_create.json -w "%{http_code}" -X POST "$API/ouvidoria/solicitacoes-zelador" \
  -H "Authorization: Bearer $Z_TOKEN" -H 'Content-Type: application/json' \
  -d '{"assunto":"Regressao solicitacao zelador","mensagem":"Solicito materiais para limpeza.","tipo":"SOLICITACAO_ZELADOR"}')
check_code "Zelador cria solicitacao dedicada" "$code" "201"
SOL_ZEL_ID=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_reg_sol_zel_create.json','utf8'));process.stdout.write(j.id||'')")

code=$(curl -s -o /tmp/qa_reg_ouv_moradores_admin.json -w "%{http_code}" "$API/ouvidoria/moradores" \
  -H "Authorization: Bearer $ADMIN_TOKEN")
check_code "Admin lista ouvidoria moradores" "$code" "200"

code=$(curl -s -o /tmp/qa_reg_ouv_moradores_prof.json -w "%{http_code}" "$API/ouvidoria/moradores" \
  -H "Authorization: Bearer $PROF_TOKEN")
check_code "Administrador lista ouvidoria moradores" "$code" "200"
segregacao_ok=$(node -e "const fs=require('fs');const list=JSON.parse(fs.readFileSync('/tmp/qa_reg_ouv_moradores_admin.json','utf8'));const id='$SOL_ZEL_ID';const found=(Array.isArray(list)?list:[]).some((x)=>x.id===id);process.stdout.write(found?'0':'1');")
if [ "$segregacao_ok" = "1" ]; then
  ok "Solicitacao zelador permanece segregada da ouvidoria moradores"
else
  ko "Solicitacao zelador apareceu na ouvidoria de moradores"
fi

code=$(curl -s -o /tmp/qa_reg_sol_zel_reply.json -w "%{http_code}" -X PATCH "$API/ouvidoria/solicitacoes-zelador/$SOL_ZEL_ID/responder" \
  -H "Authorization: Bearer $PROF_TOKEN" -H 'Content-Type: application/json' \
  -d '{"respostaAdmin":"Recebido e planejado para esta semana."}')
check_code "Administrador responde solicitacao do zelador" "$code" "200"

code=$(curl -s -o /tmp/qa_reg_sol_zel_list_zelador.json -w "%{http_code}" "$API/ouvidoria/solicitacoes-zelador" \
  -H "Authorization: Bearer $Z_TOKEN")
check_code "Zelador consulta solicitacoes apos resposta" "$code" "200"
sol_status_ok=$(node -e "const fs=require('fs');const list=JSON.parse(fs.readFileSync('/tmp/qa_reg_sol_zel_list_zelador.json','utf8'));const id='$SOL_ZEL_ID';const item=(Array.isArray(list)?list:[]).find((x)=>x.id===id);const ok=item&&item.status==='RESPONDIDO'&&String(item.respostaAdmin||'').length>0;process.stdout.write(ok?'1':'0');")
if [ "$sol_status_ok" = "1" ]; then
  ok "Fluxo de resposta admin<->zelador consistente"
else
  ko "Fluxo de resposta admin<->zelador inconsistente"
fi

# Regressao 4: SSE endpoints novos e existentes
code=$(curl -s -o /tmp/qa_reg_sse_admin.json -w "%{http_code}" -X POST "$API/auth/sse-token" \
  -H "Authorization: Bearer $ADMIN_TOKEN")
check_code "Gerar SSE token admin" "$code" "200"
ADMIN_SSE_TOKEN=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_reg_sse_admin.json','utf8'));process.stdout.write(j.sse_token||'')")

code=$(curl -s -o /tmp/qa_reg_sse_morador.json -w "%{http_code}" -X POST "$API/auth/sse-token" \
  -H "Authorization: Bearer $M_TOKEN")
check_code "Gerar SSE token morador" "$code" "200"
MORADOR_SSE_TOKEN=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_reg_sse_morador.json','utf8'));process.stdout.write(j.sse_token||'')")

occ_sse_admin=$(curl -s --max-time 2 -o /tmp/qa_reg_occ_sse_admin.txt -w "%{http_code}" "$API/ocorrencias/stream?token=$ADMIN_SSE_TOKEN" || true)
check_code "SSE ocorrencias para admin" "$occ_sse_admin" "200"

occ_sse_morador=$(curl -s --max-time 2 -o /tmp/qa_reg_occ_sse_morador.txt -w "%{http_code}" "$API/ocorrencias/stream?token=$MORADOR_SSE_TOKEN" || true)
check_code "SSE ocorrencias para morador" "$occ_sse_morador" "200"

zel_sse_admin=$(curl -s --max-time 2 -o /tmp/qa_reg_zel_sse_admin.txt -w "%{http_code}" "$API/zeladoria/tarefas/stream?token=$ADMIN_SSE_TOKEN" || true)
check_code "SSE zeladoria para admin" "$zel_sse_admin" "200"

code=$(curl -s -o /tmp/qa_reg_sse_prof.json -w "%{http_code}" -X POST "$API/auth/sse-token" \
  -H "Authorization: Bearer $PROF_TOKEN")
check_code "Gerar SSE token administrador" "$code" "200"
PROF_SSE_TOKEN=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_reg_sse_prof.json','utf8'));process.stdout.write(j.sse_token||'')")

zel_sse_prof=$(curl -s --max-time 2 -o /tmp/qa_reg_zel_sse_prof.txt -w "%{http_code}" "$API/zeladoria/tarefas/stream?token=$PROF_SSE_TOKEN" || true)
check_code "SSE zeladoria para administrador" "$zel_sse_prof" "200"

ouv_sse_prof=$(curl -s --max-time 2 -o /tmp/qa_reg_ouv_sse_prof.txt -w "%{http_code}" "$API/ouvidoria/stream?token=$PROF_SSE_TOKEN" || true)
check_code "SSE ouvidoria para administrador" "$ouv_sse_prof" "200"

mor_sse_prof=$(curl -s --max-time 2 -o /tmp/qa_reg_mor_sse_prof.txt -w "%{http_code}" "$API/morador/avisos/stream?token=$PROF_SSE_TOKEN" || true)
check_code "SSE avisos do morador para administrador" "$mor_sse_prof" "200"

# Regressao 5: dashboard tenant-aware + sessao moderna
check_contains_file "$DASHBOARD_FILE" "Dashboard usa hook tenant-aware do portal" "usePortalConfig(user?.id, user?.tenantId)"
check_contains_file "$DASHBOARD_FILE" "Dashboard expoe atalho de contatos e links" "Contatos e Links"
check_contains_file "$DASHBOARD_FILE" "Dashboard direciona Minha Unidade para rota focada" "to: '/morador/minha-unidade'"
check_contains_file "$DASHBOARD_FILE" "Dashboard direciona Comunidade para rota focada" "to: '/morador/comunidade'"
check_contains_file "$DASHBOARD_FILE" "Dashboard direciona Mural para rota focada" "to: '/morador/mural'"
check_contains_file "$DASHBOARD_FILE" "Dashboard direciona Contatos para rota focada" "to: '/morador/contatos'"
check_contains_file "$PORTAL_HOOK_FILE" "Hook tenant-aware usa TelefonesUteisService" "TelefonesUteisService.listar()"
check_contains_file "$PORTAL_HOOK_FILE" "Hook tenant-aware usa fallback do portal" "getPortalConfigFallback()"
check_contains_file "$PORTAL_SUPPORT_FILE" "Painel de apoio organiza disk denuncias" "Disk Denúncias"
check_contains_file "$PORTAL_SUPPORT_FILE" "Painel de apoio organiza contatos de emergencia" "Emergência"
check_contains_file "$PORTAL_SUPPORT_FILE" "Painel de apoio organiza links úteis" "Links Úteis"
check_contains_file "$DASHBOARD_FILE" "Dashboard morador usa painel compartilhado de suporte" "<PortalSupportPanel portalConfig={portalConfig} audience=\"MORADOR\" />"
check_contains_file "frontend/src/pages/ZeladorDashboard.tsx" "Dashboard zelador usa painel compartilhado de suporte" "<PortalSupportPanel portalConfig={portalConfig} audience=\"ZELADOR\" />"
check_contains_file "$APP_FILE" "App declara rota de telefones uteis" "path=\"/admin/telefones-uteis\""
check_contains_file "$APP_FILE" "App declara rota focada Minha Unidade" "path=\"/morador/minha-unidade\""
check_contains_file "$APP_FILE" "App declara rota focada Mural" "path=\"/morador/mural\""
check_contains_file "$APP_FILE" "App declara rota focada Comunidade" "path=\"/morador/comunidade\""
check_contains_file "$APP_FILE" "App declara rota focada Contatos" "path=\"/morador/contatos\""
check_not_contains_file "$APP_FILE" "App nao usa lazy no roteamento da demo" "lazy("
check_not_contains_file "$APP_FILE" "App nao usa Suspense no roteamento da demo" "<Suspense"
check_contains_file "$PORTAL_CONFIG_FILE" "Portal config cobre categoria de boleto" "BILLING_LINK"
check_contains_file "$PORTAL_CONFIG_FILE" "Portal config aceita alias de WhatsApp" "CONTATO_WHATSAPP"
check_contains_file "$AUTH_CONTEXT_FILE" "AuthContext usa endpoint auth/session" "'/auth/session'"
check_contains_file "$AUTH_CONTEXT_FILE" "AuthContext usa endpoint auth/logout" "api.post('/auth/logout')"
check_contains_file "$AUTH_CONTEXT_FILE" "AuthContext destrava rota publica sem sessao" "shouldUnblockPublicRoute"
check_contains_file "$AUTH_CONTEXT_FILE" "AuthContext aplica timeout no bootstrap" "controller.abort(), 5000"
check_contains_file "$THEME_CONTEXT_FILE" "ThemeContext usa data-theme" "root.setAttribute('data-theme', theme);"
check_contains_file "$MORADOR_PORTAL_FILE" "Portal do morador direciona Minha Unidade" "to: '/morador/minha-unidade'"
check_contains_file "$MORADOR_PORTAL_FILE" "Portal do morador direciona Mural" "to: '/morador/mural'"
check_contains_file "$MORADOR_PORTAL_FILE" "Portal do morador direciona Contatos" "to: '/morador/contatos'"
check_contains_file "$MORADOR_PORTAL_FILE" "Portal do morador direciona Comunidade" "to: '/morador/comunidade'"
check_contains_file "$MORADOR_AVISOS_FILE" "MoradorAvisos tem modo focado Minha Unidade" "type MoradorAvisosPageMode = 'hub' | 'minha-unidade' | 'mural' | 'comunidade' | 'contatos';"
check_contains_file "$MORADOR_AVISOS_FILE" "MoradorAvisos organiza grupos por data attribute" "data-morador-group"
check_not_contains_file "$DASHBOARD_FILE" "Dashboard nao vaza marca local antiga do grupo" "Terra Do Sol Moradores"
check_not_contains_file "$DASHBOARD_FILE" "Dashboard nao vaza grupo Casa Plan" "Casa Plan"
check_not_contains_file "$DASHBOARD_FILE" "Dashboard nao fixa contato de violencia contra mulher" "Violência contra a Mulher"
check_not_contains_file "$DASHBOARD_FILE" "Dashboard nao fixa conselho tutelar local" "Conselho Tutelar - Suzano/SP"

[ -n "${TEL_SUPPORT_ID:-}" ] && curl -s -o /tmp/qa_reg_tel_support_del.json -w "%{http_code}" -X DELETE "$API/telefones-uteis/$TEL_SUPPORT_ID" -H "Authorization: Bearer $ADMIN_TOKEN" >/dev/null || true

echo ""
echo "Resumo regressao: PASS=$PASS FAIL=$FAIL"
if [ "$FAIL" -gt 0 ]; then
  exit 1
fi

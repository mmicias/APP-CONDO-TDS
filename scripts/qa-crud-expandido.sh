#!/usr/bin/env bash
set -u

API="${API_URL:-http://localhost:3001}"
FRONT="${FRONT_URL:-http://localhost:5173}"
FRONT_HOST_HEADER="${FRONT_HOST_HEADER:-}"
FRONT_EXPECTED_CODES="${FRONT_EXPECTED_CODES:-200}"
ADMIN_EMAIL="${ADMIN_EMAIL:-admin@condo.com}"
ADMIN_PASSWORD="${ADMIN_PASSWORD:-admin123}"

PASS=0
FAIL=0

ok(){ echo "[PASS] $1"; PASS=$((PASS+1)); }
ko(){ echo "[FAIL] $1"; FAIL=$((FAIL+1)); }
check(){ local n="$1" g="$2" e="$3"; [ "$g" = "$e" ] && ok "$n (HTTP $g)" || ko "$n (HTTP $g, esperado $e)"; }
check_in_set() {
  local name="$1"; local got="$2"; local allowed_csv="$3"
  if printf ',%s,' "$allowed_csv" | grep -q ",$got,"; then
    ok "$name (HTTP $got)"
  else
    ko "$name (HTTP $got, esperado um de: $allowed_csv)"
  fi
}
curl_front_code() {
  local output_file="$1"
  local url="$2"
  local -a curl_args=(-s -o "$output_file" -w "%{http_code}")
  if [ -n "$FRONT_HOST_HEADER" ]; then
    curl_args+=(-H "Host: $FRONT_HOST_HEADER")
  fi
  curl "${curl_args[@]}" "$url"
}

check_sse(){
  local name="$1"
  local url="$2"
  local attempts=0
  local code="000"
  while [ "$attempts" -lt 3 ]; do
    code=$(curl -s --max-time 6 -o /tmp/qa_sse_check.out -w "%{http_code}" "$url" || true)
    if [ "$code" = "200" ]; then
      ok "$name"
      return 0
    fi
    attempts=$((attempts+1))
    sleep 1
  done
  ko "$name (HTTP $code)"
  return 1
}

base64 -d > /tmp/qa_pixel.png <<'B64'
iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9WnN6P8AAAAASUVORK5CYII=
B64

# base checks
code=$(curl -s -o /tmp/qa_docs.out -w "%{http_code}" "$API/docs"); check "API docs" "$code" "200"
code=$(curl_front_code /tmp/qa_front.out "$FRONT"); check_in_set "Frontend root" "$code" "$FRONT_EXPECTED_CODES"

# login admin
code=$(curl -s -o /tmp/qa_admin_login.json -w "%{http_code}" -X POST "$API/auth/login" -H 'Content-Type: application/json' -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\",\"portal\":\"ADMIN\"}")
check "Auth login admin" "$code" "200"
ADMIN_TOKEN=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_admin_login.json','utf8'));process.stdout.write(j.access_token||'')")
[ -n "$ADMIN_TOKEN" ] && ok "Token admin presente" || { ko "Token admin ausente"; echo "Resumo: PASS=$PASS FAIL=$FAIL"; exit 1; }

# create/login zelador de teste
TS=$(date +%s)
Z_EMAIL="qa.zelador.$TS@condo.com"
Z_CPF="6$TS"
code=$(curl -s -o /tmp/qa_zel_create.json -w "%{http_code}" -X POST "$API/users" -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' -d "{\"nome\":\"QA Zelador\",\"email\":\"$Z_EMAIL\",\"cpf\":\"$Z_CPF\",\"password\":\"12345678\",\"apto\":\"00\",\"bloco\":\"ADM\",\"role\":\"ZELADOR\"}")
check "Users create zelador" "$code" "201"
code=$(curl -s -o /tmp/qa_zel_login.json -w "%{http_code}" -X POST "$API/auth/login" -H 'Content-Type: application/json' -d "{\"matricula\":\"$Z_CPF\",\"password\":\"12345678\",\"portal\":\"ZELADOR\"}")
check "Auth login zelador" "$code" "200"
Z_TOKEN=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_zel_login.json','utf8'));process.stdout.write(j.access_token||'')")
[ -n "$Z_TOKEN" ] && ok "Token zelador presente" || ko "Token zelador ausente"

# register/login morador de teste
M_EMAIL="qa.full.$TS@condo.com"
M_CPF="8$TS"
code=$(curl -s -o /tmp/qa_m_reg.json -w "%{http_code}" -X POST "$API/auth/register" -H 'Content-Type: application/json' -d "{\"nome\":\"QA Full Morador\",\"email\":\"$M_EMAIL\",\"cpf\":\"$M_CPF\",\"apto\":\"101\",\"bloco\":\"A\",\"password\":\"12345678\"}")
check "Auth register morador" "$code" "201"
code=$(curl -s -o /tmp/qa_m_login.json -w "%{http_code}" -X POST "$API/auth/login" -H 'Content-Type: application/json' -d "{\"email\":\"$M_EMAIL\",\"password\":\"12345678\",\"portal\":\"MORADOR\"}")
check "Auth login morador" "$code" "200"
M_TOKEN=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_m_login.json','utf8'));process.stdout.write(j.access_token||'')")
[ -n "$M_TOKEN" ] && ok "Token morador presente" || ko "Token morador ausente"

# USERS CRUD (admin)
U_EMAIL="crud.user.$TS@condo.com"
U_CPF="7$TS"
code=$(curl -s -o /tmp/qa_u_create.json -w "%{http_code}" -X POST "$API/users" -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' -d "{\"nome\":\"CRUD User\",\"email\":\"$U_EMAIL\",\"cpf\":\"$U_CPF\",\"password\":\"12345678\",\"apto\":\"202\",\"bloco\":\"B\",\"role\":\"MORADOR\"}")
check "Users create" "$code" "201"
U_ID=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_u_create.json','utf8'));process.stdout.write(j.id||'')")
code=$(curl -s -o /tmp/qa_u_list.json -w "%{http_code}" "$API/users" -H "Authorization: Bearer $ADMIN_TOKEN")
check "Users list" "$code" "200"

U_NEW_PASSWORD="NovaSenha@123"
code=$(curl -s -o /tmp/qa_u_patch.json -w "%{http_code}" -X PATCH "$API/users/$U_ID" -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' -d "{\"nome\":\"CRUD User Atualizado\",\"password\":\"$U_NEW_PASSWORD\"}")
check "Users update" "$code" "200"

code=$(curl -s -o /tmp/qa_u_login_new_password.json -w "%{http_code}" -X POST "$API/auth/login" -H 'Content-Type: application/json' -d "{\"email\":\"$U_EMAIL\",\"password\":\"$U_NEW_PASSWORD\",\"portal\":\"MORADOR\"}")
check "Users login com nova senha" "$code" "200"

code=$(curl -s -o /tmp/qa_u_login_old_password.json -w "%{http_code}" -X POST "$API/auth/login" -H 'Content-Type: application/json' -d "{\"email\":\"$U_EMAIL\",\"password\":\"12345678\",\"portal\":\"MORADOR\"}")
check "Users login com senha antiga bloqueado" "$code" "401"

code=$(curl -s -o /tmp/qa_u_del.json -w "%{http_code}" -X DELETE "$API/users/$U_ID" -H "Authorization: Bearer $ADMIN_TOKEN")
check "Users delete" "$code" "200"

# COMUNICADOS CRUD
code=$(curl -s -o /tmp/qa_c_create.json -w "%{http_code}" -X POST "$API/comunicados" -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' -d '{"titulo":"CRUD Comunicado","conteudo":"Conteudo QA","tipo":"INFORMATIVO"}')
check "Comunicados create" "$code" "201"
C_ID=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_c_create.json','utf8'));process.stdout.write(j.id||'')")
code=$(curl -s -o /tmp/qa_c_list.json -w "%{http_code}" "$API/comunicados" -H "Authorization: Bearer $M_TOKEN")
check "Comunicados list" "$code" "200"
code=$(curl -s -o /tmp/qa_c_patch.json -w "%{http_code}" -X PATCH "$API/comunicados/$C_ID" -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' -d '{"conteudo":"Atualizado"}')
check "Comunicados update" "$code" "200"
code=$(curl -s -o /tmp/qa_c_del.json -w "%{http_code}" -X DELETE "$API/comunicados/$C_ID" -H "Authorization: Bearer $ADMIN_TOKEN")
check "Comunicados delete" "$code" "200"

# OCORRENCIAS CRUD-like
code=$(curl -s -o /tmp/qa_o_create.json -w "%{http_code}" -X POST "$API/ocorrencias" -H "Authorization: Bearer $M_TOKEN" -F "titulo=Ocorrencia CRUD" -F "descricao=Descricao teste" -F "local=Apto 101" -F "file=@/tmp/qa_pixel.png;type=image/png")
check "Ocorrencias create" "$code" "201"
O_ID=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_o_create.json','utf8'));process.stdout.write(j.id||'')")
code=$(curl -s -o /tmp/qa_o_list.json -w "%{http_code}" "$API/ocorrencias" -H "Authorization: Bearer $ADMIN_TOKEN")
check "Ocorrencias list" "$code" "200"
code=$(curl -s -o /tmp/qa_o_patch.json -w "%{http_code}" -X PATCH "$API/ocorrencias/$O_ID/status" -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' -d '{"status":"RESOLVIDO"}')
check "Ocorrencias update status" "$code" "200"
code=$(curl -s -o /tmp/qa_o_del.json -w "%{http_code}" -X DELETE "$API/ocorrencias/$O_ID" -H "Authorization: Bearer $ADMIN_TOKEN")
check "Ocorrencias delete" "$code" "200"

# OUVIDORIA MORADORES (C,R, responder)
code=$(curl -s -o /tmp/qa_ou_create.json -w "%{http_code}" -X POST "$API/ouvidoria/moradores" -H "Authorization: Bearer $M_TOKEN" -H 'Content-Type: application/json' -d '{"assunto":"CRUD Ouvidoria","mensagem":"Mensagem QA","tipo":"SUGESTAO"}')
check "Ouvidoria moradores create" "$code" "201"
OU_ID=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_ou_create.json','utf8'));process.stdout.write(j.id||'')")
code=$(curl -s -o /tmp/qa_ou_list.json -w "%{http_code}" "$API/ouvidoria/moradores" -H "Authorization: Bearer $ADMIN_TOKEN")
check "Ouvidoria moradores list" "$code" "200"
code=$(curl -s -o /tmp/qa_ou_reply.json -w "%{http_code}" -X PATCH "$API/ouvidoria/moradores/$OU_ID/responder" -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' -d '{"respostaAdmin":"Resposta QA"}')
check "Ouvidoria moradores responder" "$code" "200"

# SOLICITACOES DO ZELADOR (C,R,responder)
code=$(curl -s -o /tmp/qa_sz_create.json -w "%{http_code}" -X POST "$API/ouvidoria/solicitacoes-zelador" -H "Authorization: Bearer $Z_TOKEN" -H 'Content-Type: application/json' -d '{"assunto":"CRUD Solicitação Zelador","mensagem":"Reposição de materiais","tipo":"SOLICITACAO_ZELADOR"}')
check "Solicitações zelador create" "$code" "201"
if [ -f /tmp/qa_sz_create.json ]; then
  SZ_ID=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_sz_create.json','utf8'));process.stdout.write(j.id||'')")
else
  SZ_ID=""
fi
if [ -z "$SZ_ID" ]; then
  ko "Solicitações zelador sem ID"
fi
code=$(curl -s -o /tmp/qa_sz_list_admin.json -w "%{http_code}" "$API/ouvidoria/solicitacoes-zelador" -H "Authorization: Bearer $ADMIN_TOKEN")
check "Solicitações zelador list admin" "$code" "200"
if [ -n "$SZ_ID" ] && [ -f /tmp/qa_ou_list.json ]; then
  sz_not_in_moradores=$(node -e "const fs=require('fs');const list=JSON.parse(fs.readFileSync('/tmp/qa_ou_list.json','utf8'));const id='$SZ_ID';const found=(Array.isArray(list)?list:[]).some((item)=>item.id===id);process.stdout.write(found?'1':'0');")
else
  sz_not_in_moradores="2"
fi
if [ "$sz_not_in_moradores" = "0" ]; then
  ok "Solicitação zelador segregada da ouvidoria moradores"
elif [ "$sz_not_in_moradores" = "2" ]; then
  ko "Nao foi possivel validar segregacao da solicitacao zelador"
else
  ko "Solicitação zelador apareceu na ouvidoria moradores"
fi
code=$(curl -s -o /tmp/qa_sz_reply.json -w "%{http_code}" -X PATCH "$API/ouvidoria/solicitacoes-zelador/$SZ_ID/responder" -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' -d '{"respostaAdmin":"Atendido"}')
check "Solicitações zelador responder" "$code" "200"
code=$(curl -s -o /tmp/qa_sz_list_zelador.json -w "%{http_code}" "$API/ouvidoria/solicitacoes-zelador" -H "Authorization: Bearer $Z_TOKEN")
check "Solicitações zelador list zelador" "$code" "200"
if [ -n "$SZ_ID" ] && [ -f /tmp/qa_sz_list_zelador.json ]; then
  sz_status_ok=$(node -e "const fs=require('fs');const list=JSON.parse(fs.readFileSync('/tmp/qa_sz_list_zelador.json','utf8'));const id='$SZ_ID';const item=(Array.isArray(list)?list:[]).find((x)=>x.id===id);const ok=item&&item.status==='RESPONDIDO';process.stdout.write(ok?'1':'0');")
else
  sz_status_ok="0"
fi
if [ "$sz_status_ok" = "1" ]; then
  ok "Solicitação zelador com status RESPONDIDO"
else
  ko "Solicitação zelador sem status RESPONDIDO"
fi

# ANUNCIOS CRUD
code=$(curl -s -o /tmp/qa_a_create.json -w "%{http_code}" -X POST "$API/anuncios" -H "Authorization: Bearer $ADMIN_TOKEN" -F "whatsapp=55999999999" -F "file=@/tmp/qa_pixel.png;type=image/png")
check "Anuncios create" "$code" "201"
A_ID=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_a_create.json','utf8'));process.stdout.write(j.id||'')")
code=$(curl -s -o /tmp/qa_a_list.json -w "%{http_code}" "$API/anuncios" -H "Authorization: Bearer $M_TOKEN")
check "Anuncios list" "$code" "200"
code=$(curl -s -o /tmp/qa_a_patch.json -w "%{http_code}" -X PATCH "$API/anuncios/$A_ID" -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' -d '{"titulo":"Atualizado","descricao":"ok","categoria":"GERAL","status":"ATIVO"}')
check "Anuncios update" "$code" "200"
code=$(curl -s -o /tmp/qa_a_del.json -w "%{http_code}" -X DELETE "$API/anuncios/$A_ID" -H "Authorization: Bearer $ADMIN_TOKEN")
check "Anuncios delete" "$code" "200"

# ZELADORIA (C,R,U,start,finish)
code=$(curl -s -o /tmp/qa_z_create.json -w "%{http_code}" -X POST "$API/zeladoria/tarefas" -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' -d '{"titulo":"Tarefa CRUD","descricao":"Desc","local":"Hall","prioridade":"BAIXA","status":"ABERTA","enviarPush":true}')
check "Zeladoria create" "$code" "201"
Z_ID=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_z_create.json','utf8'));process.stdout.write(j.id||'')")
Z_PRIORITY=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_z_create.json','utf8'));process.stdout.write(j.prioridade||'')")
[ "$Z_PRIORITY" = "BAIXA" ] && ok "Zeladoria prioridade BAIXA" || ko "Zeladoria prioridade BAIXA nao persistida"
code=$(curl -s -o /tmp/qa_z_create_zelador.json -w "%{http_code}" -X POST "$API/zeladoria/tarefas" -H "Authorization: Bearer $Z_TOKEN" -H 'Content-Type: application/json' -d '{"titulo":"Indevida","descricao":"Nao pode","local":"Hall"}')
check "Zeladoria create por zelador bloqueado" "$code" "403"
code=$(curl -s -o /tmp/qa_z_list.json -w "%{http_code}" "$API/zeladoria/tarefas?page=1&limit=10" -H "Authorization: Bearer $Z_TOKEN")
check "Zeladoria list (zelador)" "$code" "200"
code=$(curl -s -o /tmp/qa_z_list_morador.json -w "%{http_code}" "$API/zeladoria/tarefas?page=1&limit=10" -H "Authorization: Bearer $M_TOKEN")
if [ "$code" = "403" ] || [ "$code" = "401" ]; then
  ok "Zeladoria list morador bloqueado (HTTP $code)"
else
  ko "Zeladoria list morador deveria bloquear (HTTP $code)"
fi
code=$(curl -s -o /tmp/qa_z_patch.json -w "%{http_code}" -X PATCH "$API/zeladoria/tarefas/$Z_ID" -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' -d '{"descricao":"Desc atualizada"}')
check "Zeladoria update" "$code" "200"
code=$(curl -s -o /tmp/qa_z_receber_admin.json -w "%{http_code}" -X PATCH "$API/zeladoria/tarefas/$Z_ID/receber" -H "Authorization: Bearer $ADMIN_TOKEN")
check "Zeladoria receber por admin bloqueado" "$code" "403"
code=$(curl -s -o /tmp/qa_z_receber.json -w "%{http_code}" -X PATCH "$API/zeladoria/tarefas/$Z_ID/receber" -H "Authorization: Bearer $Z_TOKEN")
check "Zeladoria receber" "$code" "200"
code=$(curl -s -o /tmp/qa_z_start_admin.json -w "%{http_code}" -X PATCH "$API/zeladoria/tarefas/$Z_ID/iniciar" -H "Authorization: Bearer $ADMIN_TOKEN")
check "Zeladoria iniciar por admin bloqueado" "$code" "403"
code=$(curl -s -o /tmp/qa_z_start.json -w "%{http_code}" -X PATCH "$API/zeladoria/tarefas/$Z_ID/iniciar" -H "Authorization: Bearer $Z_TOKEN" -F "anexosAntes=@/tmp/qa_pixel.png;type=image/png")
check "Zeladoria iniciar com anexo antes" "$code" "200"
Z_BEFORE_COUNT=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_z_start.json','utf8'));process.stdout.write(String((j.anexosAntes||[]).length));")
[ "$Z_BEFORE_COUNT" -ge 1 ] && ok "Zeladoria anexos antes ao iniciar" || ko "Zeladoria anexos antes ausentes ao iniciar"
code=$(curl -s -o /tmp/qa_z_finish_admin.json -w "%{http_code}" -X PATCH "$API/zeladoria/tarefas/$Z_ID/finalizar" -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' -d '{"observacaoFinal":"nao pode"}')
check "Zeladoria finalizar por admin bloqueado" "$code" "403"
code=$(curl -s -o /tmp/qa_z_finish.json -w "%{http_code}" -X PATCH "$API/zeladoria/tarefas/$Z_ID/finalizar" -H "Authorization: Bearer $Z_TOKEN" -F "anexosDepois=@/tmp/qa_pixel.png;type=image/png")
check "Zeladoria concluir com anexo depois" "$code" "200"
Z_AFTER_COUNT=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_z_finish.json','utf8'));process.stdout.write(String((j.anexosDepois||[]).length));")
[ "$Z_AFTER_COUNT" -ge 1 ] && ok "Zeladoria anexos depois ao concluir" || ko "Zeladoria anexos depois ausentes ao concluir"
code=$(curl -s -o /tmp/qa_z_avaliar.json -w "%{http_code}" -X PATCH "$API/zeladoria/tarefas/$Z_ID/avaliar" -H "Authorization: Bearer $ADMIN_TOKEN" -H "Content-Type: application/json" -d '{"nota":"EXCELENTE"}')
check "Zeladoria avaliar" "$code" "200"


# MORADOR AVISOS (C,R,U,status)
code=$(curl -s -o /tmp/qa_mav_create.json -w "%{http_code}" -X POST "$API/morador/avisos" -H "Authorization: Bearer $M_TOKEN" -F "titulo=Aviso CRUD" -F "descricao=Descricao" -F "detalhes=Detalhes" -F "tipo=OBRA" -F "status=INICIADO" -F "fotosAntes=@/tmp/qa_pixel.png;type=image/png" -F "fotosDepois=@/tmp/qa_pixel.png;type=image/png")
check "Morador avisos create" "$code" "201"
MAV_ID=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_mav_create.json','utf8'));process.stdout.write(j.id||'')")
code=$(curl -s -o /tmp/qa_mav_list.json -w "%{http_code}" "$API/morador/avisos?page=1&limit=10" -H "Authorization: Bearer $ADMIN_TOKEN")
check "Morador avisos list" "$code" "200"
code=$(curl -s -o /tmp/qa_mav_patch.json -w "%{http_code}" -X PATCH "$API/morador/avisos/$MAV_ID" -H "Authorization: Bearer $M_TOKEN" -F "detalhes=Detalhes atualizados")
check "Morador avisos update" "$code" "200"
code=$(curl -s -o /tmp/qa_mav_status.json -w "%{http_code}" -X PATCH "$API/morador/avisos/$MAV_ID/status" -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' -d '{"status":"EM_ANDAMENTO"}')
check "Morador avisos update status" "$code" "200"

# AREAS CRUD
A_NAME="Area CRUD $TS"
code=$(curl -s -o /tmp/qa_ar_create.json -w "%{http_code}" -X POST "$API/areas" -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' -d "{\"nome\":\"$A_NAME\",\"descricao\":\"Teste\"}")
check "Areas create" "$code" "201"
AR_ID=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_ar_create.json','utf8'));process.stdout.write(j.id||'')")
code=$(curl -s -o /tmp/qa_ar_list.json -w "%{http_code}" "$API/areas" -H "Authorization: Bearer $M_TOKEN")
check "Areas list" "$code" "200"
code=$(curl -s -o /tmp/qa_ar_del.json -w "%{http_code}" -X DELETE "$API/areas/$AR_ID" -H "Authorization: Bearer $ADMIN_TOKEN")
check "Areas delete" "$code" "200"

# TRANSPARENCIA (C,R)
code=$(curl -s -o /tmp/qa_t_create.json -w "%{http_code}" -X POST "$API/transparencia" -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' -d '{"titulo":"Transparencia CRUD","categoria":"Financeiro","descricao":"Desc","referencia":"2026-02"}')
check "Transparencia create" "$code" "201"
code=$(curl -s -o /tmp/qa_t_list.json -w "%{http_code}" "$API/transparencia" -H "Authorization: Bearer $M_TOKEN")
check "Transparencia list" "$code" "200"

# SSE handshake
code=$(curl -s -o /tmp/qa_sse_token.json -w "%{http_code}" -X POST "$API/auth/sse-token" -H "Authorization: Bearer $ADMIN_TOKEN")
check "Auth SSE token" "$code" "200"
SSE_TOKEN=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_sse_token.json','utf8'));process.stdout.write(j.sse_token||'')")
check_sse "Zeladoria SSE" "$API/zeladoria/tarefas/stream?token=$SSE_TOKEN"
check_sse "Morador SSE" "$API/morador/avisos/stream?token=$SSE_TOKEN"
check_sse "Ouvidoria SSE" "$API/ouvidoria/stream?token=$SSE_TOKEN"
# frontend module routes smoke
for route in /dashboard /ocorrencias /ouvidoria /zeladoria /anuncios /morador/avisos /admin/comunicados /admin/usuarios /admin/anuncios /admin/solicitacoes /admin/solicitacoes-zelador /zelador/solicitacoes; do
  code=$(curl_front_code /tmp/qa_front_route.out "$FRONT$route")
  check_in_set "Frontend route $route" "$code" "$FRONT_EXPECTED_CODES"
done

echo ""
echo "Resumo CRUD expandido: PASS=$PASS FAIL=$FAIL"
[ "$FAIL" -gt 0 ] && exit 1 || exit 0

#!/usr/bin/env bash
set -u

API="${API_URL:-http://localhost:3001}"
FRONT="${FRONT_URL:-http://localhost:5173}"
FRONT_HOST_HEADER="${FRONT_HOST_HEADER:-}"
FRONT_EXPECTED_CODES="${FRONT_EXPECTED_CODES:-200}"
ADMIN_EMAIL="${ADMIN_EMAIL:-admin@condo.com}"
ADMIN_PASSWORD="${ADMIN_PASSWORD:-admin123}"
PROF_EMAIL="${PROF_EMAIL:-sindica@condo.com}"
PROF_PASSWORD="${PROF_PASSWORD:-Sindica@123}"
PROF_TENANT_ID="${PROF_TENANT_ID:-tenant-default}"

FAIL=0
PASS=0

ok(){ echo "[PASS] $1"; PASS=$((PASS+1)); }
ko(){ echo "[FAIL] $1"; FAIL=$((FAIL+1)); }
check_code(){
  local name="$1"; local got="$2"; local exp="$3"
  if [ "$got" = "$exp" ]; then ok "$name (HTTP $got)"; else ko "$name (HTTP $got, esperado $exp)"; fi
}
check_code_in_set() {
  local name="$1"; local got="$2"; local allowed_csv="$3"
  if printf ',%s,' "$allowed_csv" | grep -q ",$got,"; then
    ok "$name (HTTP $got)"
  else
    ko "$name (HTTP $got, esperado um de: $allowed_csv)"
  fi
}
check_contains_file() {
  local file="$1"; local name="$2"; local pattern="$3"
  if grep -Fqi -- "$pattern" "$file"; then
    ok "$name"
  else
    ko "$name (padrao nao encontrado: $pattern)"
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

# tiny 1x1 png fixture for upload tests
base64 -d > /tmp/qa_pixel.png <<'B64'
iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9WnN6P8AAAAASUVORK5CYII=
B64

# Health checks
docs_code=$(curl -s -o /tmp/qa_docs.json -w "%{http_code}" "$API/docs")
check_code "API docs" "$docs_code" "200"

condominios_public_code=$(curl -s -o /tmp/qa_condominios_public.json -w "%{http_code}" "$API/condominios/public")
check_code "Condominios public list" "$condominios_public_code" "200"

front_code=$(curl_front_code /tmp/qa_front.html "$FRONT")
check_code_in_set "Frontend root" "$front_code" "$FRONT_EXPECTED_CODES"

for front_path in \
  "/morador/login" \
  "/meu-condominio" \
  "/morador/minha-unidade" \
  "/morador/mural" \
  "/morador/comunidade" \
  "/morador/contatos" \
  "/regimento-interno"; do
  front_path_code=$(curl_front_code /tmp/qa_front_route.html "$FRONT$front_path")
  check_code_in_set "Frontend route $front_path" "$front_path_code" "$FRONT_EXPECTED_CODES"
done

# Auth admin
admin_login_code=$(curl -s -o /tmp/qa_admin_login.json -w "%{http_code}" -X POST "$API/auth/login" \
  -D /tmp/qa_admin_login.headers \
  -c /tmp/qa_admin.cookies \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\",\"portal\":\"ADMIN\"}")
check_code "Admin login" "$admin_login_code" "200"
check_contains_file /tmp/qa_admin_login.headers "Admin login retorna cookie de sessao" "Set-Cookie:"
check_contains_file /tmp/qa_admin_login.headers "Cookie de sessao retorna HttpOnly" "HttpOnly"

ADMIN_TOKEN=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_admin_login.json','utf8'));process.stdout.write(j.access_token||'')")
if [ -z "$ADMIN_TOKEN" ]; then
  ko "Admin token vazio"
  echo ""
  echo "Resumo QA: PASS=$PASS FAIL=$FAIL"
  exit 1
fi

prof_login_code=$(curl -s -o /tmp/qa_prof_login.json -w "%{http_code}" -X POST "$API/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$PROF_EMAIL\",\"password\":\"$PROF_PASSWORD\",\"portal\":\"SINDICO_PROFISSIONAL\",\"tenantId\":\"$PROF_TENANT_ID\"}")
check_code "Administrador login" "$prof_login_code" "200"

PROF_TOKEN=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_prof_login.json','utf8'));process.stdout.write(j.access_token||'')")
if [ -z "$PROF_TOKEN" ]; then
  ko "Administrador token vazio"
fi

# Register + login zelador
ts=$(date +%s)
Z_EMAIL="qa.zelador.$ts@condo.com"
Z_CPF="8${ts}"

zelador_create_code=$(curl -s -o /tmp/qa_zelador_create.json -w "%{http_code}" -X POST "$API/users" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d "{\"nome\":\"QA Zelador\",\"email\":\"$Z_EMAIL\",\"cpf\":\"$Z_CPF\",\"apto\":\"00\",\"bloco\":\"ADM\",\"password\":\"12345678\",\"role\":\"ZELADOR\"}")
check_code "Zelador create user" "$zelador_create_code" "201"

zelador_login_code=$(curl -s -o /tmp/qa_zelador_login.json -w "%{http_code}" -X POST "$API/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"matricula\":\"$Z_CPF\",\"password\":\"12345678\",\"portal\":\"ZELADOR\"}")
check_code "Zelador login" "$zelador_login_code" "200"

Z_TOKEN=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_zelador_login.json','utf8'));process.stdout.write(j.access_token||'')")
if [ -z "$Z_TOKEN" ]; then
  ko "Zelador token vazio"
fi

# Register + login morador
M_EMAIL="qa.morador.$ts@condo.com"
M_CPF="9${ts}"

morador_reg_code=$(curl -s -o /tmp/qa_morador_reg.json -w "%{http_code}" -X POST "$API/auth/register" \
  -H 'Content-Type: application/json' \
  -d "{\"nome\":\"QA Morador\",\"email\":\"$M_EMAIL\",\"cpf\":\"$M_CPF\",\"apto\":\"101\",\"bloco\":\"A\",\"password\":\"12345678\"}")
check_code "Morador register" "$morador_reg_code" "201"

morador_login_code=$(curl -s -o /tmp/qa_morador_login.json -w "%{http_code}" -X POST "$API/auth/login" \
  -D /tmp/qa_morador_login.headers \
  -c /tmp/qa_morador.cookies \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$M_EMAIL\",\"password\":\"12345678\",\"portal\":\"MORADOR\"}")
check_code "Morador login" "$morador_login_code" "200"
check_contains_file /tmp/qa_morador_login.headers "Morador login retorna cookie de sessao" "Set-Cookie:"

M_TOKEN=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_morador_login.json','utf8'));process.stdout.write(j.access_token||'')")
if [ -z "$M_TOKEN" ]; then
  ko "Morador token vazio"
fi

session_cookie_code=$(curl -s -o /tmp/qa_session_cookie.json -w "%{http_code}" -X POST "$API/auth/session" \
  -b /tmp/qa_morador.cookies)
check_code "Auth session via cookie" "$session_cookie_code" "200"
session_cookie_role=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_session_cookie.json','utf8'));process.stdout.write(String(j.role||''))")
if [ "$session_cookie_role" = "MORADOR" ]; then
  ok "Auth session retorna perfil do morador"
else
  ko "Auth session nao retornou perfil esperado"
fi

profile_code=$(curl -s -o /tmp/qa_profile.json -w "%{http_code}" "$API/auth/profile" -H "Authorization: Bearer $M_TOKEN")
check_code "Auth profile morador" "$profile_code" "200"

condominio_current_admin_code=$(curl -s -o /tmp/qa_condominio_current_admin.json -w "%{http_code}" "$API/condominios/current" -H "Authorization: Bearer $ADMIN_TOKEN")
check_code "Condominio current admin" "$condominio_current_admin_code" "200"

condominio_current_morador_code=$(curl -s -o /tmp/qa_condominio_current_morador.json -w "%{http_code}" "$API/condominios/current" -H "Authorization: Bearer $M_TOKEN")
check_code "Condominio current morador" "$condominio_current_morador_code" "200"

logout_cookie_code=$(curl -s -o /tmp/qa_logout.json -w "%{http_code}" -X POST "$API/auth/logout" \
  -b /tmp/qa_morador.cookies \
  -c /tmp/qa_morador.cookies)
check_code "Auth logout via cookie" "$logout_cookie_code" "200"

session_after_logout_code=$(curl -s -o /tmp/qa_session_after_logout.json -w "%{http_code}" -X POST "$API/auth/session" \
  -b /tmp/qa_morador.cookies)
check_code "Auth session bloqueada apos logout" "$session_after_logout_code" "401"

# Telefones uteis / portal tenant-aware
tel_whatsapp_create_code=$(curl -s -o /tmp/qa_tel_whatsapp_create.json -w "%{http_code}" -X POST "$API/telefones-uteis" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"categoria":"CONTATO_WHATSAPP","nome":"Administracao QA","profissao":"Atendimento","contato":"5511999999999"}')
check_code "Telefones uteis create whatsapp" "$tel_whatsapp_create_code" "201"
TEL_WHATSAPP_ID=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_tel_whatsapp_create.json','utf8'));process.stdout.write(j.id||'')")

tel_report_create_code=$(curl -s -o /tmp/qa_tel_report_create.json -w "%{http_code}" -X POST "$API/telefones-uteis" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"categoria":"DISQUE_DENUNCIA","nome":"Disque Denúncia QA","profissao":"Canal público","contato":"181"}')
check_code "Telefones uteis create denuncia" "$tel_report_create_code" "201"
TEL_REPORT_ID=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_tel_report_create.json','utf8'));process.stdout.write(j.id||'')")

tel_emergency_create_code=$(curl -s -o /tmp/qa_tel_emergency_create.json -w "%{http_code}" -X POST "$API/telefones-uteis" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"categoria":"EMERGENCIA","nome":"Polícia Militar QA","profissao":"Emergência","contato":"190"}')
check_code "Telefones uteis create emergencia" "$tel_emergency_create_code" "201"
TEL_EMERGENCY_ID=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_tel_emergency_create.json','utf8'));process.stdout.write(j.id||'')")

tel_link_create_code=$(curl -s -o /tmp/qa_tel_link_create.json -w "%{http_code}" -X POST "$API/telefones-uteis" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"categoria":"LINK_UTIL","nome":"Prefeitura QA","profissao":"Serviço público","contato":"https://www.suzano.sp.gov.br/"}')
check_code "Telefones uteis create link util" "$tel_link_create_code" "201"
TEL_LINK_ID=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_tel_link_create.json','utf8'));process.stdout.write(j.id||'')")

tel_list_code=$(curl -s -o /tmp/qa_tel_list.json -w "%{http_code}" "$API/telefones-uteis" -H "Authorization: Bearer $M_TOKEN")
check_code "Telefones uteis list morador" "$tel_list_code" "200"
tel_list_check=$(node -e "const fs=require('fs');const list=JSON.parse(fs.readFileSync('/tmp/qa_tel_list.json','utf8'));const ids=['$TEL_WHATSAPP_ID','$TEL_REPORT_ID','$TEL_EMERGENCY_ID','$TEL_LINK_ID'];const names=['Administracao QA','Disque Denúncia QA','Polícia Militar QA','Prefeitura QA'];const ok=ids.every((id,index)=>{const item=(Array.isArray(list)?list:[]).find((x)=>x.id===id);return item&&item.nome===names[index];});process.stdout.write(ok?'1':'0');")
if [ "$tel_list_check" = "1" ]; then
  ok "Telefones uteis retornam categorias criadas para morador"
else
  ko "Telefones uteis nao retornaram categorias criadas para morador"
fi

tel_patch_code=$(curl -s -o /tmp/qa_tel_patch.json -w "%{http_code}" -X PATCH "$API/telefones-uteis/$TEL_WHATSAPP_ID" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"nome":"Administracao QA Atualizada","profissao":"Atendimento 24h"}')
check_code "Telefones uteis update" "$tel_patch_code" "200"

tel_list_zelador_code=$(curl -s -o /tmp/qa_tel_list_zelador.json -w "%{http_code}" "$API/telefones-uteis" -H "Authorization: Bearer $Z_TOKEN")
check_code "Telefones uteis list zelador" "$tel_list_zelador_code" "200"
tel_list_zelador_check=$(node -e "const fs=require('fs');const list=JSON.parse(fs.readFileSync('/tmp/qa_tel_list_zelador.json','utf8'));const names=['Administracao QA Atualizada','Disque Denúncia QA','Polícia Militar QA','Prefeitura QA'];const ok=names.every((name)=>Array.isArray(list)&&list.some((item)=>item.nome===name));process.stdout.write(ok?'1':'0');")
if [ "$tel_list_zelador_check" = "1" ]; then
  ok "Telefones uteis retornam categorias criadas para zelador"
else
  ko "Telefones uteis nao retornaram categorias criadas para zelador"
fi

condominio_current_zelador_code=$(curl -s -o /tmp/qa_condominio_current_zelador.json -w "%{http_code}" "$API/condominios/current" -H "Authorization: Bearer $Z_TOKEN")
check_code "Condominio current zelador" "$condominio_current_zelador_code" "200"

# Users
users_admin_code=$(curl -s -o /tmp/qa_users_admin.json -w "%{http_code}" "$API/users" -H "Authorization: Bearer $ADMIN_TOKEN")
check_code "Users list admin" "$users_admin_code" "200"

users_morador_code=$(curl -s -o /tmp/qa_users_morador.json -w "%{http_code}" "$API/users" -H "Authorization: Bearer $M_TOKEN")
if [ "$users_morador_code" = "403" ] || [ "$users_morador_code" = "401" ]; then
  ok "Users list morador bloqueado (HTTP $users_morador_code)"
else
  ko "Users list morador deveria bloquear (HTTP $users_morador_code)"
fi

# Comunicados
com_create_code=$(curl -s -o /tmp/qa_com_create.json -w "%{http_code}" -X POST "$API/comunicados" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"titulo":"Comunicado QA","conteudo":"Teste funcional","tipo":"INFORMATIVO"}')
check_code "Comunicados create" "$com_create_code" "201"
COM_ID=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_com_create.json','utf8'));process.stdout.write(j.id||'')")

com_list_code=$(curl -s -o /tmp/qa_com_list.json -w "%{http_code}" "$API/comunicados" -H "Authorization: Bearer $M_TOKEN")
check_code "Comunicados list" "$com_list_code" "200"

com_patch_code=$(curl -s -o /tmp/qa_com_patch.json -w "%{http_code}" -X PATCH "$API/comunicados/$COM_ID" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"conteudo":"Teste funcional atualizado"}')
check_code "Comunicados update" "$com_patch_code" "200"

# Ocorrencias
occ_create_code=$(curl -s -o /tmp/qa_occ_create.json -w "%{http_code}" -X POST "$API/ocorrencias" \
  -H "Authorization: Bearer $M_TOKEN" \
  -F "titulo=Vazamento no banheiro" \
  -F "descricao=Há vazamento no box" \
  -F "local=Apto 101" \
  -F "file=@/tmp/qa_pixel.png;type=image/png")
check_code "Ocorrencias create" "$occ_create_code" "201"
OCC_ID=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_occ_create.json','utf8'));process.stdout.write(j.id||'')")

occ_list_code=$(curl -s -o /tmp/qa_occ_list.json -w "%{http_code}" "$API/ocorrencias" -H "Authorization: Bearer $ADMIN_TOKEN")
check_code "Ocorrencias list" "$occ_list_code" "200"

occ_patch_code=$(curl -s -o /tmp/qa_occ_patch.json -w "%{http_code}" -X PATCH "$API/ocorrencias/$OCC_ID/status" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"status":"RESOLVIDO"}')
check_code "Ocorrencias update status" "$occ_patch_code" "200"

# Ouvidoria Moradores
ouv_create_code=$(curl -s -o /tmp/qa_ouv_create.json -w "%{http_code}" -X POST "$API/ouvidoria/moradores" \
  -H "Authorization: Bearer $M_TOKEN" -H 'Content-Type: application/json' \
  -d '{"assunto":"Sugestão QA","mensagem":"Melhorar sinalização","tipo":"SUGESTAO"}')
check_code "Ouvidoria moradores create" "$ouv_create_code" "201"
OUV_ID=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_ouv_create.json','utf8'));process.stdout.write(j.id||'')")

ouv_list_code=$(curl -s -o /tmp/qa_ouv_list.json -w "%{http_code}" "$API/ouvidoria/moradores" -H "Authorization: Bearer $ADMIN_TOKEN")
check_code "Ouvidoria moradores list admin" "$ouv_list_code" "200"

ouv_list_prof_code=$(curl -s -o /tmp/qa_ouv_list_prof.json -w "%{http_code}" "$API/ouvidoria/moradores" -H "Authorization: Bearer $PROF_TOKEN")
check_code "Ouvidoria moradores list administrador" "$ouv_list_prof_code" "200"

ouv_reply_code=$(curl -s -o /tmp/qa_ouv_reply.json -w "%{http_code}" -X PATCH "$API/ouvidoria/moradores/$OUV_ID/responder" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"respostaAdmin":"Recebido e encaminhado."}')
check_code "Ouvidoria moradores responder" "$ouv_reply_code" "200"

# Solicitações do Zelador
sol_zel_create_code=$(curl -s -o /tmp/qa_sol_zel_create.json -w "%{http_code}" -X POST "$API/ouvidoria/solicitacoes-zelador" \
  -H "Authorization: Bearer $Z_TOKEN" -H 'Content-Type: application/json' \
  -d '{"assunto":"Solicitação de materiais QA","mensagem":"Necessário repor material de limpeza","tipo":"SOLICITACAO_ZELADOR"}')
check_code "Solicitações zelador create" "$sol_zel_create_code" "201"
if [ -f /tmp/qa_sol_zel_create.json ]; then
  SOL_ZEL_ID=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_sol_zel_create.json','utf8'));process.stdout.write(j.id||'')")
else
  SOL_ZEL_ID=""
fi
if [ -z "$SOL_ZEL_ID" ]; then
  ko "Solicitações zelador sem ID"
fi

sol_zel_create_morador_code=$(curl -s -o /tmp/qa_sol_zel_create_morador.json -w "%{http_code}" -X POST "$API/ouvidoria/solicitacoes-zelador" \
  -H "Authorization: Bearer $M_TOKEN" -H 'Content-Type: application/json' \
  -d '{"assunto":"Tentativa indevida","mensagem":"Morador nao deve abrir esse fluxo","tipo":"SOLICITACAO_ZELADOR"}')
if [ "$sol_zel_create_morador_code" = "403" ] || [ "$sol_zel_create_morador_code" = "401" ]; then
  ok "Solicitações zelador create por morador bloqueado (HTTP $sol_zel_create_morador_code)"
else
  ko "Solicitações zelador create por morador deveria bloquear (HTTP $sol_zel_create_morador_code)"
fi

sol_zel_list_admin_code=$(curl -s -o /tmp/qa_sol_zel_list_admin.json -w "%{http_code}" "$API/ouvidoria/solicitacoes-zelador" -H "Authorization: Bearer $ADMIN_TOKEN")
check_code "Solicitações zelador list admin" "$sol_zel_list_admin_code" "200"

sol_zel_list_prof_code=$(curl -s -o /tmp/qa_sol_zel_list_prof.json -w "%{http_code}" "$API/ouvidoria/solicitacoes-zelador" -H "Authorization: Bearer $PROF_TOKEN")
check_code "Solicitações zelador list administrador" "$sol_zel_list_prof_code" "200"

if [ -n "$SOL_ZEL_ID" ] && [ -f /tmp/qa_ouv_list.json ]; then
  sol_zel_isolated=$(node -e "const fs=require('fs');const list=JSON.parse(fs.readFileSync('/tmp/qa_ouv_list.json','utf8'));const id='$SOL_ZEL_ID';const found=(Array.isArray(list)?list:[]).some((item)=>item.id===id);process.stdout.write(found?'1':'0');")
else
  sol_zel_isolated="2"
fi
if [ "$sol_zel_isolated" = "0" ]; then
  ok "Solicitação do zelador nao aparece em Ouvidoria moradores"
elif [ "$sol_zel_isolated" = "2" ]; then
  ko "Nao foi possivel validar isolamento da solicitacao do zelador"
else
  ko "Solicitação do zelador apareceu indevidamente em Ouvidoria moradores"
fi

sol_zel_reply_code=$(curl -s -o /tmp/qa_sol_zel_reply.json -w "%{http_code}" -X PATCH "$API/ouvidoria/solicitacoes-zelador/$SOL_ZEL_ID/responder" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"respostaAdmin":"Solicitação recebida e aprovada."}')
check_code "Solicitações zelador responder" "$sol_zel_reply_code" "200"

sol_zel_list_zelador_code=$(curl -s -o /tmp/qa_sol_zel_list_zelador.json -w "%{http_code}" "$API/ouvidoria/solicitacoes-zelador" -H "Authorization: Bearer $Z_TOKEN")
check_code "Solicitações zelador list zelador" "$sol_zel_list_zelador_code" "200"

if [ -n "$SOL_ZEL_ID" ] && [ -f /tmp/qa_sol_zel_list_zelador.json ]; then
  sol_zel_status_ok=$(node -e "const fs=require('fs');const list=JSON.parse(fs.readFileSync('/tmp/qa_sol_zel_list_zelador.json','utf8'));const id='$SOL_ZEL_ID';const item=(Array.isArray(list)?list:[]).find((x)=>x.id===id);const ok=item&&item.status==='RESPONDIDO'&&String(item.respostaAdmin||'').length>0;process.stdout.write(ok?'1':'0');")
else
  sol_zel_status_ok="0"
fi
if [ "$sol_zel_status_ok" = "1" ]; then
  ok "Solicitações zelador status/respondido no retorno do zelador"
else
  ko "Solicitações zelador sem status/respondido esperado"
fi

# Anuncios
an_create_code=$(curl -s -o /tmp/qa_an_create.json -w "%{http_code}" -X POST "$API/anuncios" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -F "whatsapp=55999999999" \
  -F "file=@/tmp/qa_pixel.png;type=image/png")
check_code "Anuncios create" "$an_create_code" "201"
AN_ID=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_an_create.json','utf8'));process.stdout.write(j.id||'')")

an_list_code=$(curl -s -o /tmp/qa_an_list.json -w "%{http_code}" "$API/anuncios" -H "Authorization: Bearer $M_TOKEN")
check_code "Anuncios list" "$an_list_code" "200"

an_patch_code=$(curl -s -o /tmp/qa_an_patch.json -w "%{http_code}" -X PATCH "$API/anuncios/$AN_ID" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"titulo":"Anúncio QA atualizado","descricao":"Ajuste","categoria":"GERAL","status":"ATIVO"}')
check_code "Anuncios update" "$an_patch_code" "200"

# Zeladoria
zel_create_code=$(curl -s -o /tmp/qa_zel_create.json -w "%{http_code}" -X POST "$API/zeladoria/tarefas" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"titulo":"Inspeção QA","descricao":"Inspecionar área comum","local":"Hall","prioridade":"ALTA","status":"ABERTA","enviarPush":true}')
check_code "Zeladoria create tarefa" "$zel_create_code" "201"
ZEL_ID=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_zel_create.json','utf8'));process.stdout.write(j.id||'')")
zel_prioridade=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_zel_create.json','utf8'));process.stdout.write(j.prioridade||'')")
if [ "$zel_prioridade" = "ALTA" ]; then
  ok "Zeladoria prioridade persistida"
else
  ko "Zeladoria prioridade nao persistida"
fi

zel_prestador_missing_code=$(curl -s -o /tmp/qa_zel_prestador_missing.json -w "%{http_code}" -X POST "$API/zeladoria/tarefas" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -F "titulo=Acompanhamento sem campos obrigatórios" \
  -F "descricao=Teste validação" \
  -F "local=Bloco A" \
  -F "tipo=ACOMPANHAMENTO_PRESTADOR")
check_code "Zeladoria prestador sem campos obrigatórios" "$zel_prestador_missing_code" "400"

zel_prestador_create_code=$(curl -s -o /tmp/qa_zel_prestador_create.json -w "%{http_code}" -X POST "$API/zeladoria/tarefas" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"titulo":"Acompanhar prestador QA","descricao":"Supervisão de serviço terceirizado","local":"Bloco B","tipo":"ACOMPANHAMENTO_PRESTADOR","empresaNome":"Empresa QA","responsavelNome":"Responsável QA","servicoNome":"Manutenção preventiva","servicoAgendadoAt":"2026-03-01T09:00:00.000Z"}')
check_code "Zeladoria prestador create" "$zel_prestador_create_code" "201"
ZEL_PRESTADOR_ID=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_zel_prestador_create.json','utf8'));process.stdout.write(j.id||'')")

com_after_prestador_code=$(curl -s -o /tmp/qa_com_after_prestador.json -w "%{http_code}" "$API/comunicados" -H "Authorization: Bearer $M_TOKEN")
check_code "Comunicados list após prestador" "$com_after_prestador_code" "200"

auto_comunicado_check=$(node -e "const fs=require('fs');const list=JSON.parse(fs.readFileSync('/tmp/qa_com_after_prestador.json','utf8'));const id='$ZEL_PRESTADOR_ID';const found=(Array.isArray(list)?list:[]).find((c)=>String(c.conteudo||'').includes(id));if(found){process.stdout.write('1|'+(found.id||''));}else{process.stdout.write('0|');}")
auto_comunicado_found=${auto_comunicado_check%%|*}
AUTO_COM_ID=${auto_comunicado_check#*|}
if [ "$auto_comunicado_found" = "1" ]; then
  ok "Comunicado automático de prestador criado"
else
  ko "Comunicado automático de prestador não encontrado"
fi

zel_create_by_zelador_code=$(curl -s -o /tmp/qa_zel_create_zelador.json -w "%{http_code}" -X POST "$API/zeladoria/tarefas" \
  -H "Authorization: Bearer $Z_TOKEN" -H 'Content-Type: application/json' \
  -d '{"titulo":"Tarefa indevida","descricao":"Nao deveria criar","local":"Hall"}')
check_code "Zeladoria create por zelador bloqueado" "$zel_create_by_zelador_code" "403"

zel_list_code=$(curl -s -o /tmp/qa_zel_list.json -w "%{http_code}" "$API/zeladoria/tarefas?page=1&limit=10" -H "Authorization: Bearer $Z_TOKEN")
check_code "Zeladoria list (zelador)" "$zel_list_code" "200"

zel_list_prof_code=$(curl -s -o /tmp/qa_zel_list_prof.json -w "%{http_code}" "$API/zeladoria/tarefas?page=1&limit=10" -H "Authorization: Bearer $PROF_TOKEN")
check_code "Zeladoria list (administrador)" "$zel_list_prof_code" "200"

zel_create_by_prof_code=$(curl -s -o /tmp/qa_zel_create_prof.json -w "%{http_code}" -X POST "$API/zeladoria/tarefas" \
  -H "Authorization: Bearer $PROF_TOKEN" -H 'Content-Type: application/json' \
  -d '{"titulo":"Tarefa indevida profissional","descricao":"Nao deveria criar","local":"Hall"}')
check_code "Zeladoria create por administrativo bloqueado" "$zel_create_by_prof_code" "403"

zel_list_morador_code=$(curl -s -o /tmp/qa_zel_list_morador.json -w "%{http_code}" "$API/zeladoria/tarefas?page=1&limit=10" -H "Authorization: Bearer $M_TOKEN")
if [ "$zel_list_morador_code" = "403" ] || [ "$zel_list_morador_code" = "401" ]; then
  ok "Zeladoria list morador bloqueado (HTTP $zel_list_morador_code)"
else
  ko "Zeladoria list morador deveria bloquear (HTTP $zel_list_morador_code)"
fi

zel_receber_admin_code=$(curl -s -o /tmp/qa_zel_receber_admin.json -w "%{http_code}" -X PATCH "$API/zeladoria/tarefas/$ZEL_ID/receber" \
  -H "Authorization: Bearer $ADMIN_TOKEN")
check_code "Zeladoria receber por admin bloqueado" "$zel_receber_admin_code" "403"

zel_receber_code=$(curl -s -o /tmp/qa_zel_receber.json -w "%{http_code}" -X PATCH "$API/zeladoria/tarefas/$ZEL_ID/receber" \
  -H "Authorization: Bearer $Z_TOKEN")
check_code "Zeladoria receber" "$zel_receber_code" "200"

zel_start_admin_code=$(curl -s -o /tmp/qa_zel_start_admin.json -w "%{http_code}" -X PATCH "$API/zeladoria/tarefas/$ZEL_ID/iniciar" \
  -H "Authorization: Bearer $ADMIN_TOKEN")
check_code "Zeladoria iniciar por admin bloqueado" "$zel_start_admin_code" "403"

zel_start_code=$(curl -s -o /tmp/qa_zel_start.json -w "%{http_code}" -X PATCH "$API/zeladoria/tarefas/$ZEL_ID/iniciar" \
  -H "Authorization: Bearer $Z_TOKEN" \
  -F "anexosAntes=@/tmp/qa_pixel.png;type=image/png")
check_code "Zeladoria iniciar com anexo antes" "$zel_start_code" "200"

zel_before_count=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_zel_start.json','utf8'));process.stdout.write(String((j.anexosAntes||[]).length));")
if [ "$zel_before_count" -ge 1 ]; then
  ok "Zeladoria anexos antes persistidos ao iniciar"
else
  ko "Zeladoria anexos antes nao persistidos ao iniciar"
fi

zel_finish_admin_code=$(curl -s -o /tmp/qa_zel_finish_admin.json -w "%{http_code}" -X PATCH "$API/zeladoria/tarefas/$ZEL_ID/finalizar" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"observacaoFinal":"Admin não deve finalizar"}')
check_code "Zeladoria finalizar por admin bloqueado" "$zel_finish_admin_code" "403"

zel_finish_prof_code=$(curl -s -o /tmp/qa_zel_finish_prof.json -w "%{http_code}" -X PATCH "$API/zeladoria/tarefas/$ZEL_ID/finalizar" \
  -H "Authorization: Bearer $PROF_TOKEN" -H 'Content-Type: application/json' \
  -d '{"observacaoFinal":"Administrativo não deve finalizar"}')
check_code "Zeladoria finalizar por administrativo bloqueado" "$zel_finish_prof_code" "403"

zel_finish_code=$(curl -s -o /tmp/qa_zel_finish.json -w "%{http_code}" -X PATCH "$API/zeladoria/tarefas/$ZEL_ID/finalizar" \
  -H "Authorization: Bearer $Z_TOKEN" \
  -F "anexosDepois=@/tmp/qa_pixel.png;type=image/png")
check_code "Zeladoria concluir com anexo depois" "$zel_finish_code" "200"

zel_after_count=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_zel_finish.json','utf8'));process.stdout.write(String((j.anexosDepois||[]).length));")
if [ "$zel_after_count" -ge 1 ]; then
  ok "Zeladoria anexos depois persistidos ao concluir"
else
  ko "Zeladoria anexos depois nao persistidos ao concluir"
fi

zel_avaliar_prof_code=$(curl -s -o /tmp/qa_zel_avaliar_prof.json -w "%{http_code}" -X PATCH "$API/zeladoria/tarefas/$ZEL_ID/avaliar" \
  -H "Authorization: Bearer $PROF_TOKEN" -H "Content-Type: application/json" \
  -d '{"nota":"BOM","comentario":"Nao deveria avaliar"}')
check_code "Zeladoria avaliar por administrativo bloqueado" "$zel_avaliar_prof_code" "403"

zel_avaliar_code=$(curl -s -o /tmp/qa_zel_avaliar.json -w "%{http_code}" -X PATCH "$API/zeladoria/tarefas/$ZEL_ID/avaliar" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H "Content-Type: application/json" \
  -d '{"nota":"BOM","comentario":"Avaliado no QA"}')
check_code "Zeladoria avaliar tarefa" "$zel_avaliar_code" "200"

# Morador avisos
mor_create_code=$(curl -s -o /tmp/qa_mor_create.json -w "%{http_code}" -X POST "$API/morador/avisos" \
  -H "Authorization: Bearer $M_TOKEN" \
  -F "titulo=Obras no apto QA" \
  -F "descricao=Troca de piso" \
  -F "detalhes=Movimentação de materiais hoje" \
  -F "tipo=OBRA" \
  -F "status=INICIADO" \
  -F "fotosAntes=@/tmp/qa_pixel.png;type=image/png" \
  -F "fotosDepois=@/tmp/qa_pixel.png;type=image/png")
check_code "Morador avisos create" "$mor_create_code" "201"
MOR_ID=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_mor_create.json','utf8'));process.stdout.write(j.id||'')")

mor_list_code=$(curl -s -o /tmp/qa_mor_list.json -w "%{http_code}" "$API/morador/avisos?page=1&limit=10" -H "Authorization: Bearer $ADMIN_TOKEN")
check_code "Morador avisos list admin" "$mor_list_code" "200"

mor_list_prof_code=$(curl -s -o /tmp/qa_mor_list_prof.json -w "%{http_code}" "$API/morador/avisos?page=1&limit=10" -H "Authorization: Bearer $PROF_TOKEN")
check_code "Morador avisos list administrador" "$mor_list_prof_code" "200"

mor_status_code=$(curl -s -o /tmp/qa_mor_status.json -w "%{http_code}" -X PATCH "$API/morador/avisos/$MOR_ID/status" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"status":"EM_ANDAMENTO"}')
check_code "Morador avisos update status" "$mor_status_code" "200"

# Areas
a_area="Area QA $ts"
area_create_code=$(curl -s -o /tmp/qa_area_create.json -w "%{http_code}" -X POST "$API/areas" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d "{\"nome\":\"$a_area\",\"descricao\":\"Área criada em teste\"}")
check_code "Areas create" "$area_create_code" "201"
AREA_ID=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_area_create.json','utf8'));process.stdout.write(j.id||'')")

area_list_code=$(curl -s -o /tmp/qa_area_list.json -w "%{http_code}" "$API/areas" -H "Authorization: Bearer $M_TOKEN")
check_code "Areas list" "$area_list_code" "200"

# Transparencia
tr_create_code=$(curl -s -o /tmp/qa_tr_create.json -w "%{http_code}" -X POST "$API/transparencia" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"titulo":"Balancete QA","categoria":"Financeiro","descricao":"Teste funcional","referencia":"2026-02"}')
check_code "Transparencia create" "$tr_create_code" "201"

tr_list_code=$(curl -s -o /tmp/qa_tr_list.json -w "%{http_code}" "$API/transparencia" -H "Authorization: Bearer $M_TOKEN")
check_code "Transparencia list" "$tr_list_code" "200"

# SSE checks
sse_token_code=$(curl -s -o /tmp/qa_sse_token.json -w "%{http_code}" -X POST "$API/auth/sse-token" \
  -H "Authorization: Bearer $ADMIN_TOKEN")
check_code "Auth SSE token" "$sse_token_code" "200"
SSE_TOKEN=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_sse_token.json','utf8'));process.stdout.write(j.sse_token||'')")

prof_sse_token_code=$(curl -s -o /tmp/qa_prof_sse_token.json -w "%{http_code}" -X POST "$API/auth/sse-token" \
  -H "Authorization: Bearer $PROF_TOKEN")
check_code "Auth SSE token administrador" "$prof_sse_token_code" "200"
PROF_SSE_TOKEN=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_prof_sse_token.json','utf8'));process.stdout.write(j.sse_token||'')")

zel_sse_code=$(curl -s --max-time 2 -o /tmp/qa_zel_sse.txt -w "%{http_code}" "$API/zeladoria/tarefas/stream?token=$SSE_TOKEN" || true)
if [ "$zel_sse_code" = "200" ]; then ok "Zeladoria SSE handshake (HTTP 200)"; else ko "Zeladoria SSE handshake (HTTP $zel_sse_code)"; fi

mor_sse_code=$(curl -s --max-time 2 -o /tmp/qa_mor_sse.txt -w "%{http_code}" "$API/morador/avisos/stream?token=$SSE_TOKEN" || true)
if [ "$mor_sse_code" = "200" ]; then ok "Morador SSE handshake (HTTP 200)"; else ko "Morador SSE handshake (HTTP $mor_sse_code)"; fi

mor_prof_sse_code=$(curl -s --max-time 2 -o /tmp/qa_mor_prof_sse.txt -w "%{http_code}" "$API/morador/avisos/stream?token=$PROF_SSE_TOKEN" || true)
if [ "$mor_prof_sse_code" = "200" ]; then ok "Morador SSE handshake administrador (HTTP 200)"; else ko "Morador SSE handshake administrador (HTTP $mor_prof_sse_code)"; fi

ouv_sse_code=$(curl -s --max-time 2 -o /tmp/qa_ouv_sse.txt -w "%{http_code}" "$API/ouvidoria/stream?token=$SSE_TOKEN" || true)
if [ "$ouv_sse_code" = "200" ]; then ok "Ouvidoria SSE handshake (HTTP 200)"; else ko "Ouvidoria SSE handshake (HTTP $ouv_sse_code)"; fi

zel_prof_sse_code=$(curl -s --max-time 2 -o /tmp/qa_zel_prof_sse.txt -w "%{http_code}" "$API/zeladoria/tarefas/stream?token=$PROF_SSE_TOKEN" || true)
if [ "$zel_prof_sse_code" = "200" ]; then ok "Zeladoria SSE handshake administrador (HTTP 200)"; else ko "Zeladoria SSE handshake administrador (HTTP $zel_prof_sse_code)"; fi

ouv_prof_sse_code=$(curl -s --max-time 2 -o /tmp/qa_ouv_prof_sse.txt -w "%{http_code}" "$API/ouvidoria/stream?token=$PROF_SSE_TOKEN" || true)
if [ "$ouv_prof_sse_code" = "200" ]; then ok "Ouvidoria SSE handshake administrador (HTTP 200)"; else ko "Ouvidoria SSE handshake administrador (HTTP $ouv_prof_sse_code)"; fi

# Frontend route smoke
front_morador_route=$(curl_front_code /tmp/qa_front_morador.html "$FRONT/morador/avisos")
check_code_in_set "Frontend route /morador/avisos" "$front_morador_route" "$FRONT_EXPECTED_CODES"
front_admin_solicitacoes_route=$(curl_front_code /tmp/qa_front_admin_solicitacoes.html "$FRONT/admin/solicitacoes")
check_code_in_set "Frontend route /admin/solicitacoes" "$front_admin_solicitacoes_route" "$FRONT_EXPECTED_CODES"
front_admin_sol_zel_route=$(curl_front_code /tmp/qa_front_admin_sol_zel.html "$FRONT/admin/solicitacoes-zelador")
check_code_in_set "Frontend route /admin/solicitacoes-zelador" "$front_admin_sol_zel_route" "$FRONT_EXPECTED_CODES"
front_zelador_sol_route=$(curl_front_code /tmp/qa_front_zelador_sol.html "$FRONT/zelador/solicitacoes")
check_code_in_set "Frontend route /zelador/solicitacoes" "$front_zelador_sol_route" "$FRONT_EXPECTED_CODES"
front_admin_tel_route=$(curl_front_code /tmp/qa_front_admin_telefones.html "$FRONT/admin/telefones-uteis")
check_code_in_set "Frontend route /admin/telefones-uteis" "$front_admin_tel_route" "$FRONT_EXPECTED_CODES"

# cleanup (best effort)
[ -n "${COM_ID:-}" ] && curl -s -o /tmp/qa_com_del.json -w "%{http_code}" -X DELETE "$API/comunicados/$COM_ID" -H "Authorization: Bearer $ADMIN_TOKEN" >/dev/null || true
[ -n "${AUTO_COM_ID:-}" ] && curl -s -o /tmp/qa_auto_com_del.json -w "%{http_code}" -X DELETE "$API/comunicados/$AUTO_COM_ID" -H "Authorization: Bearer $ADMIN_TOKEN" >/dev/null || true
[ -n "${AN_ID:-}" ] && curl -s -o /tmp/qa_an_del.json -w "%{http_code}" -X DELETE "$API/anuncios/$AN_ID" -H "Authorization: Bearer $ADMIN_TOKEN" >/dev/null || true
[ -n "${AREA_ID:-}" ] && curl -s -o /tmp/qa_area_del.json -w "%{http_code}" -X DELETE "$API/areas/$AREA_ID" -H "Authorization: Bearer $ADMIN_TOKEN" >/dev/null || true
[ -n "${TEL_WHATSAPP_ID:-}" ] && curl -s -o /tmp/qa_tel_whatsapp_del.json -w "%{http_code}" -X DELETE "$API/telefones-uteis/$TEL_WHATSAPP_ID" -H "Authorization: Bearer $ADMIN_TOKEN" >/dev/null || true
[ -n "${TEL_REPORT_ID:-}" ] && curl -s -o /tmp/qa_tel_report_del.json -w "%{http_code}" -X DELETE "$API/telefones-uteis/$TEL_REPORT_ID" -H "Authorization: Bearer $ADMIN_TOKEN" >/dev/null || true
[ -n "${TEL_EMERGENCY_ID:-}" ] && curl -s -o /tmp/qa_tel_emergency_del.json -w "%{http_code}" -X DELETE "$API/telefones-uteis/$TEL_EMERGENCY_ID" -H "Authorization: Bearer $ADMIN_TOKEN" >/dev/null || true
[ -n "${TEL_LINK_ID:-}" ] && curl -s -o /tmp/qa_tel_link_del.json -w "%{http_code}" -X DELETE "$API/telefones-uteis/$TEL_LINK_ID" -H "Authorization: Bearer $ADMIN_TOKEN" >/dev/null || true

echo ""
echo "Resumo QA: PASS=$PASS FAIL=$FAIL"
if [ "$FAIL" -gt 0 ]; then exit 1; fi

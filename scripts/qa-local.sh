#!/usr/bin/env bash
set -u

API="${API_URL:-http://localhost:3001}"
FRONT="${FRONT_URL:-http://localhost:5173}"
ADMIN_EMAIL="${ADMIN_EMAIL:-admin@condo.com}"
ADMIN_PASSWORD="${ADMIN_PASSWORD:-admin123}"

FAIL=0
PASS=0

ok(){ echo "[PASS] $1"; PASS=$((PASS+1)); }
ko(){ echo "[FAIL] $1"; FAIL=$((FAIL+1)); }
check_code(){
  local name="$1"; local got="$2"; local exp="$3"
  if [ "$got" = "$exp" ]; then ok "$name (HTTP $got)"; else ko "$name (HTTP $got, esperado $exp)"; fi
}

# tiny 1x1 png fixture for upload tests
base64 -d > /tmp/qa_pixel.png <<'B64'
iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9WnN6P8AAAAASUVORK5CYII=
B64

# Health checks
docs_code=$(curl -s -o /tmp/qa_docs.json -w "%{http_code}" "$API/docs")
check_code "API docs" "$docs_code" "200"

front_code=$(curl -s -o /tmp/qa_front.html -w "%{http_code}" "$FRONT")
check_code "Frontend root" "$front_code" "200"

# Auth admin
admin_login_code=$(curl -s -o /tmp/qa_admin_login.json -w "%{http_code}" -X POST "$API/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\"}")
check_code "Admin login" "$admin_login_code" "200"

ADMIN_TOKEN=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_admin_login.json','utf8'));process.stdout.write(j.access_token||'')")
if [ -z "$ADMIN_TOKEN" ]; then
  ko "Admin token vazio"
  echo ""
  echo "Resumo QA: PASS=$PASS FAIL=$FAIL"
  exit 1
fi

# Register + login morador
ts=$(date +%s)
M_EMAIL="qa.morador.$ts@condo.com"
M_CPF="9${ts}"

morador_reg_code=$(curl -s -o /tmp/qa_morador_reg.json -w "%{http_code}" -X POST "$API/auth/register" \
  -H 'Content-Type: application/json' \
  -d "{\"nome\":\"QA Morador\",\"email\":\"$M_EMAIL\",\"cpf\":\"$M_CPF\",\"apto\":\"101\",\"bloco\":\"A\",\"password\":\"123456\"}")
check_code "Morador register" "$morador_reg_code" "201"

morador_login_code=$(curl -s -o /tmp/qa_morador_login.json -w "%{http_code}" -X POST "$API/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$M_EMAIL\",\"password\":\"123456\"}")
check_code "Morador login" "$morador_login_code" "200"

M_TOKEN=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_morador_login.json','utf8'));process.stdout.write(j.access_token||'')")
if [ -z "$M_TOKEN" ]; then
  ko "Morador token vazio"
fi

profile_code=$(curl -s -o /tmp/qa_profile.json -w "%{http_code}" "$API/auth/profile" -H "Authorization: Bearer $M_TOKEN")
check_code "Auth profile morador" "$profile_code" "200"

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

# Ouvidoria
ouv_create_code=$(curl -s -o /tmp/qa_ouv_create.json -w "%{http_code}" -X POST "$API/ouvidoria" \
  -H "Authorization: Bearer $M_TOKEN" -H 'Content-Type: application/json' \
  -d '{"assunto":"Sugestão QA","mensagem":"Melhorar sinalização","tipo":"SUGESTAO"}')
check_code "Ouvidoria create" "$ouv_create_code" "201"
OUV_ID=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_ouv_create.json','utf8'));process.stdout.write(j.id||'')")

ouv_list_code=$(curl -s -o /tmp/qa_ouv_list.json -w "%{http_code}" "$API/ouvidoria" -H "Authorization: Bearer $ADMIN_TOKEN")
check_code "Ouvidoria list admin" "$ouv_list_code" "200"

ouv_reply_code=$(curl -s -o /tmp/qa_ouv_reply.json -w "%{http_code}" -X PATCH "$API/ouvidoria/$OUV_ID/responder" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"respostaAdmin":"Recebido e encaminhado."}')
check_code "Ouvidoria responder" "$ouv_reply_code" "200"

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
  -d '{"titulo":"Inspeção QA","descricao":"Inspecionar área comum","local":"Hall"}')
check_code "Zeladoria create tarefa" "$zel_create_code" "201"
ZEL_ID=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_zel_create.json','utf8'));process.stdout.write(j.id||'')")

zel_list_code=$(curl -s -o /tmp/qa_zel_list.json -w "%{http_code}" "$API/zeladoria/tarefas?page=1&limit=10" -H "Authorization: Bearer $M_TOKEN")
check_code "Zeladoria list" "$zel_list_code" "200"

zel_start_code=$(curl -s -o /tmp/qa_zel_start.json -w "%{http_code}" -X PATCH "$API/zeladoria/tarefas/$ZEL_ID/iniciar" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"funcionarioId":"FUNC-QA"}')
check_code "Zeladoria iniciar" "$zel_start_code" "200"

zel_finish_code=$(curl -s -o /tmp/qa_zel_finish.json -w "%{http_code}" -X PATCH "$API/zeladoria/tarefas/$ZEL_ID/finalizar" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"observacaoFinal":"Finalizado no teste"}')
check_code "Zeladoria finalizar" "$zel_finish_code" "200"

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
zel_sse_code=$(curl -s --max-time 2 -o /tmp/qa_zel_sse.txt -w "%{http_code}" "$API/zeladoria/tarefas/stream?token=$ADMIN_TOKEN" || true)
if [ "$zel_sse_code" = "200" ]; then ok "Zeladoria SSE handshake (HTTP 200)"; else ko "Zeladoria SSE handshake (HTTP $zel_sse_code)"; fi

mor_sse_code=$(curl -s --max-time 2 -o /tmp/qa_mor_sse.txt -w "%{http_code}" "$API/morador/avisos/stream?token=$ADMIN_TOKEN" || true)
if [ "$mor_sse_code" = "200" ]; then ok "Morador SSE handshake (HTTP 200)"; else ko "Morador SSE handshake (HTTP $mor_sse_code)"; fi

# Frontend route smoke
front_morador_route=$(curl -s -o /tmp/qa_front_morador.html -w "%{http_code}" "$FRONT/morador/avisos")
check_code "Frontend route /morador/avisos" "$front_morador_route" "200"

# cleanup (best effort)
[ -n "${COM_ID:-}" ] && curl -s -o /tmp/qa_com_del.json -w "%{http_code}" -X DELETE "$API/comunicados/$COM_ID" -H "Authorization: Bearer $ADMIN_TOKEN" >/dev/null || true
[ -n "${AN_ID:-}" ] && curl -s -o /tmp/qa_an_del.json -w "%{http_code}" -X DELETE "$API/anuncios/$AN_ID" -H "Authorization: Bearer $ADMIN_TOKEN" >/dev/null || true
[ -n "${AREA_ID:-}" ] && curl -s -o /tmp/qa_area_del.json -w "%{http_code}" -X DELETE "$API/areas/$AREA_ID" -H "Authorization: Bearer $ADMIN_TOKEN" >/dev/null || true

echo ""
echo "Resumo QA: PASS=$PASS FAIL=$FAIL"
if [ "$FAIL" -gt 0 ]; then exit 1; fi

#!/usr/bin/env bash
set -u

API="${API_URL:-http://localhost:3001}"
FRONT="${FRONT_URL:-http://localhost:5173}"
ADMIN_EMAIL="${ADMIN_EMAIL:-admin@condo.com}"
ADMIN_PASSWORD="${ADMIN_PASSWORD:-admin123}"
MORADOR_MODULE_ENABLED="${ENABLE_MORADOR_MODULE:-true}"
EXPECT_MORADOR_LOGIN_CODE="${EXPECT_MORADOR_LOGIN_CODE:-}"

# limpa artefatos de execucoes anteriores para evitar falso positivo
rm -f /tmp/qa_o1_*.json /tmp/qa_o1_*.html /tmp/qa_o1_*.txt

FAIL=0
PASS=0

ok(){ echo "[PASS] $1"; PASS=$((PASS+1)); }
ko(){ echo "[FAIL] $1"; FAIL=$((FAIL+1)); }
check_code(){
  local name="$1"; local got="$2"; local exp="$3"
  if [ "$got" = "$exp" ]; then ok "$name (HTTP $got)"; else ko "$name (HTTP $got, esperado $exp)"; fi
}

if [ -z "$EXPECT_MORADOR_LOGIN_CODE" ]; then
  if [ "$MORADOR_MODULE_ENABLED" = "false" ]; then
    EXPECT_MORADOR_LOGIN_CODE="401"
  else
    EXPECT_MORADOR_LOGIN_CODE="200"
  fi
fi

# Health básico
api_health_code=$(curl -s -o /tmp/qa_o1_health.json -w "%{http_code}" "$API/health")
check_code "API /health" "$api_health_code" "200"

front_code=$(curl -s -o /tmp/qa_o1_front.html -w "%{http_code}" "$FRONT")
check_code "Frontend root" "$front_code" "200"

# Login Admin no portal correto
admin_login_code=$(curl -s -o /tmp/qa_o1_admin_login.json -w "%{http_code}" -X POST "$API/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\",\"portal\":\"ADMIN\"}")
check_code "Admin login (portal ADMIN)" "$admin_login_code" "200"

ADMIN_TOKEN=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_o1_admin_login.json','utf8'));process.stdout.write(j.access_token||'')")
if [ "$admin_login_code" = "200" ] && [ -n "$ADMIN_TOKEN" ]; then
  ok "Admin token presente"
else
  ko "Admin token ausente"
  echo ""
  echo "Resumo Onda1: PASS=$PASS FAIL=$FAIL"
  exit 1
fi

# Login Admin no portal errado deve falhar
admin_wrong_portal_code=$(curl -s -o /tmp/qa_o1_admin_wrong_portal.json -w "%{http_code}" -X POST "$API/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\",\"portal\":\"ZELADOR\"}")
check_code "Admin login (portal ZELADOR) bloqueado" "$admin_wrong_portal_code" "401"

# Criar zelador de teste
ns=$(date +%s%N)
ts=$(date +%s)
Z_EMAIL="qa.zelador.$ts@condo.com"
Z_CPF=$(printf "%s" "$ns" | tr -dc '0-9' | cut -c1-11)

zelador_create_code=$(curl -s -o /tmp/qa_o1_zelador_create.json -w "%{http_code}" -X POST "$API/users" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H 'Content-Type: application/json' \
  -d "{\"nome\":\"QA Zelador\",\"email\":\"$Z_EMAIL\",\"cpf\":\"$Z_CPF\",\"password\":\"12345678\",\"apto\":\"00\",\"bloco\":\"Adm\",\"role\":\"ZELADOR\"}")
check_code "Criar usuario ZELADOR" "$zelador_create_code" "201"

# Login Zelador no portal correto
zelador_login_code=$(curl -s -o /tmp/qa_o1_zelador_login.json -w "%{http_code}" -X POST "$API/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$Z_EMAIL\",\"password\":\"12345678\",\"portal\":\"ZELADOR\"}")
check_code "Zelador login (portal ZELADOR)" "$zelador_login_code" "200"

Z_TOKEN=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_o1_zelador_login.json','utf8'));process.stdout.write(j.access_token||'')")
if [ "$zelador_login_code" = "200" ] && [ -n "$Z_TOKEN" ]; then
  ok "Zelador token presente"
else
  ko "Zelador token ausente"
fi

# Login Zelador em portal errado deve falhar
zelador_wrong_portal_code=$(curl -s -o /tmp/qa_o1_zelador_wrong_portal.json -w "%{http_code}" -X POST "$API/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$Z_EMAIL\",\"password\":\"12345678\",\"portal\":\"ADMIN\"}")
check_code "Zelador login (portal ADMIN) bloqueado" "$zelador_wrong_portal_code" "401"

# Morador registrado; login esperado depende da flag de modulo
M_EMAIL="qa.morador.$ts@condo.com"
M_CPF=$(printf "%s" "$ns" | tr -dc '0-9' | rev | cut -c1-11 | rev)

morador_register_code=$(curl -s -o /tmp/qa_o1_morador_register.json -w "%{http_code}" -X POST "$API/auth/register" \
  -H 'Content-Type: application/json' \
  -d "{\"nome\":\"QA Morador\",\"email\":\"$M_EMAIL\",\"cpf\":\"$M_CPF\",\"apto\":\"101\",\"bloco\":\"A\",\"password\":\"12345678\"}")
check_code "Morador register" "$morador_register_code" "201"

morador_login_code=$(curl -s -o /tmp/qa_o1_morador_login.json -w "%{http_code}" -X POST "$API/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$M_EMAIL\",\"password\":\"12345678\",\"portal\":\"MORADOR\"}")
check_code "Morador login portal MORADOR" "$morador_login_code" "$EXPECT_MORADOR_LOGIN_CODE"
M_TOKEN=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_o1_morador_login.json','utf8'));process.stdout.write(j.access_token||'')")
if [ "$morador_login_code" = "200" ] && [ -n "$M_TOKEN" ]; then
  ok "Morador token presente"
fi

# Fluxo Zeladoria Admin -> Zelador -> Finalizado
tarefa_create_code=$(curl -s -o /tmp/qa_o1_tarefa_create.json -w "%{http_code}" -X POST "$API/zeladoria/tarefas" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"titulo":"Inspecao Onda1","descricao":"Validacao local pre-deploy","local":"Portaria"}')
check_code "Zeladoria criar tarefa" "$tarefa_create_code" "201"

TAREFA_ID=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_o1_tarefa_create.json','utf8'));process.stdout.write(j.id||'')")
if [ -n "$TAREFA_ID" ]; then
  ok "Tarefa criada com ID"
else
  ko "Tarefa sem ID"
fi

tarefa_list_code=$(curl -s -o /tmp/qa_o1_tarefa_list.json -w "%{http_code}" "$API/zeladoria/tarefas?page=1&limit=10" \
  -H "Authorization: Bearer $Z_TOKEN")
check_code "Zeladoria listar tarefas (zelador)" "$tarefa_list_code" "200"

tarefa_receber_code=$(curl -s -o /tmp/qa_o1_tarefa_receber.json -w "%{http_code}" -X PATCH "$API/zeladoria/tarefas/$TAREFA_ID/receber" \
  -H "Authorization: Bearer $Z_TOKEN")
check_code "Zeladoria receber tarefa" "$tarefa_receber_code" "200"

tarefa_iniciar_code=$(curl -s -o /tmp/qa_o1_tarefa_iniciar.json -w "%{http_code}" -X PATCH "$API/zeladoria/tarefas/$TAREFA_ID/iniciar" \
  -H "Authorization: Bearer $Z_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"funcionarioId":"QA-ZELADOR"}')
check_code "Zeladoria iniciar tarefa" "$tarefa_iniciar_code" "200"

tarefa_finalizar_code=$(curl -s -o /tmp/qa_o1_tarefa_finalizar.json -w "%{http_code}" -X PATCH "$API/zeladoria/tarefas/$TAREFA_ID/finalizar" \
  -H "Authorization: Bearer $Z_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"observacaoFinal":"Finalizada no QA Onda1"}')
check_code "Zeladoria finalizar tarefa" "$tarefa_finalizar_code" "200"

# Servicos agendados (ADMIN)
SERVICO_DATA=$(date -u -d '+1 day' +"%Y-%m-%dT%H:%M:%SZ")
servico_create_code=$(curl -s -o /tmp/qa_o1_servico_create.json -w "%{http_code}" -X POST "$API/servicos-agendados" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H 'Content-Type: application/json' \
  -d "{\"tipo\":\"LIMPEZA\",\"areas\":[\"Portaria Pedestre\"],\"agendadoPara\":\"$SERVICO_DATA\",\"fornecedorNome\":\"Empresa QA\",\"descricao\":\"Servico agendado em QA\"}")
check_code "Servicos agendados criar" "$servico_create_code" "201"

SERVICO_ID=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_o1_servico_create.json','utf8'));process.stdout.write(j.id||'')")
if [ -n "$SERVICO_ID" ]; then
  ok "Servico agendado criado com ID"
else
  ko "Servico agendado sem ID"
fi

servico_list_code=$(curl -s -o /tmp/qa_o1_servico_list.json -w "%{http_code}" "$API/servicos-agendados?page=1&limit=10" \
  -H "Authorization: Bearer $ADMIN_TOKEN")
check_code "Servicos agendados listar" "$servico_list_code" "200"

servico_fechar_code=$(curl -s -o /tmp/qa_o1_servico_fechar.json -w "%{http_code}" -X PATCH "$API/servicos-agendados/$SERVICO_ID/fechar" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"observacaoFechamento":"Fechado em QA Onda1"}')
check_code "Servicos agendados fechar" "$servico_fechar_code" "200"

# Solicita grupo de WhatsApp quando modulo morador estiver ativo
if [ "$morador_login_code" = "200" ] && [ -n "${M_TOKEN:-}" ]; then
  wa_create_code=$(curl -s -o /tmp/qa_o1_wa_create.json -w "%{http_code}" -X POST "$API/whatsapp-grupo/solicitacoes" \
    -H "Authorization: Bearer $M_TOKEN" \
    -H 'Content-Type: application/json' \
    -d '{"telefoneContato":"+55 (11) 98765-4321","observacaoMorador":"Solicitacao QA"}')
  check_code "Whatsapp grupo solicitar participacao" "$wa_create_code" "201"

  WA_ID=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_o1_wa_create.json','utf8'));process.stdout.write(j.id||'')")
  if [ -n "$WA_ID" ]; then
    ok "Solicitacao WhatsApp criada com ID"
  else
    ko "Solicitacao WhatsApp sem ID"
  fi

  wa_admin_list_code=$(curl -s -o /tmp/qa_o1_wa_admin_list.json -w "%{http_code}" "$API/whatsapp-grupo/solicitacoes" \
    -H "Authorization: Bearer $ADMIN_TOKEN")
  check_code "Whatsapp grupo listar solicitacoes (admin)" "$wa_admin_list_code" "200"

  wa_update_code=$(curl -s -o /tmp/qa_o1_wa_update.json -w "%{http_code}" -X PATCH "$API/whatsapp-grupo/solicitacoes/$WA_ID/status" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -H 'Content-Type: application/json' \
    -d '{"status":"APROVADA","observacaoAdmin":"Aprovado no QA"}')
  check_code "Whatsapp grupo aprovar solicitacao" "$wa_update_code" "200"

  wa_my_list_code=$(curl -s -o /tmp/qa_o1_wa_my_list.json -w "%{http_code}" "$API/whatsapp-grupo/minhas-solicitacoes" \
    -H "Authorization: Bearer $M_TOKEN")
  check_code "Whatsapp grupo listar minhas solicitacoes (morador)" "$wa_my_list_code" "200"
fi

# SSE token + handshake
sse_token_code=$(curl -s -o /tmp/qa_o1_sse_token.json -w "%{http_code}" -X POST "$API/auth/sse-token" \
  -H "Authorization: Bearer $ADMIN_TOKEN")
check_code "Auth SSE token" "$sse_token_code" "200"
SSE_TOKEN=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_o1_sse_token.json','utf8'));process.stdout.write(j.sse_token||'')")

if [ -n "$SSE_TOKEN" ]; then
  sse_code=$(curl -s --max-time 2 -o /tmp/qa_o1_sse.txt -w "%{http_code}" "$API/zeladoria/tarefas/stream?token=$SSE_TOKEN" || true)
  if [ "$sse_code" = "200" ]; then
    ok "Zeladoria SSE handshake"
  else
    ko "Zeladoria SSE handshake (HTTP $sse_code)"
  fi
else
  ko "SSE token ausente"
fi

echo ""
echo "Resumo Onda1: PASS=$PASS FAIL=$FAIL"

if [ "$FAIL" -gt 0 ]; then
  exit 1
fi

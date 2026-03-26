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
check_code_in_set() {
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

if [ -z "$EXPECT_MORADOR_LOGIN_CODE" ]; then
  if [ "$MORADOR_MODULE_ENABLED" = "false" ]; then
    EXPECT_MORADOR_LOGIN_CODE="401"
  else
    EXPECT_MORADOR_LOGIN_CODE="200"
  fi
fi

# tiny 1x1 png fixture for upload tests
base64 -d > /tmp/qa_pixel.png <<'B64'
iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9WnN6P8AAAAASUVORK5CYII=
B64

# Health básico
api_health_code=$(curl -s -o /tmp/qa_o1_health.json -w "%{http_code}" "$API/health")
check_code "API /health" "$api_health_code" "200"

front_code=$(curl_front_code /tmp/qa_o1_front.html "$FRONT")
check_code_in_set "Frontend root" "$front_code" "$FRONT_EXPECTED_CODES"

# Login Admin no portal correto
admin_login_code=$(curl -s -o /tmp/qa_o1_admin_login.json -w "%{http_code}" -X POST "$API/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\",\"portal\":\"ADMIN\"}")
check_code "Admin login (portal ADMIN)" "$admin_login_code" "200"

ADMIN_TOKEN=""
if [ "$admin_login_code" = "200" ] && [ -f /tmp/qa_o1_admin_login.json ]; then
  ADMIN_TOKEN=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_o1_admin_login.json','utf8'));process.stdout.write(j.access_token||'')")
fi
if [ "$admin_login_code" = "200" ] && [ -n "$ADMIN_TOKEN" ]; then
  ok "Admin token presente"
else
  ko "Admin token ausente"
  echo ""
  echo "Resumo Onda1: PASS=$PASS FAIL=$FAIL"
  exit 1
fi

prof_login_code=$(curl -s -o /tmp/qa_o1_prof_login.json -w "%{http_code}" -X POST "$API/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$PROF_EMAIL\",\"password\":\"$PROF_PASSWORD\",\"portal\":\"SINDICO_PROFISSIONAL\",\"tenantId\":\"$PROF_TENANT_ID\"}")
check_code "Administrador login (portal SINDICO_PROFISSIONAL)" "$prof_login_code" "200"

PROF_TOKEN=""
if [ "$prof_login_code" = "200" ] && [ -f /tmp/qa_o1_prof_login.json ]; then
  PROF_TOKEN=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_o1_prof_login.json','utf8'));process.stdout.write(j.access_token||'')")
fi
if [ "$prof_login_code" = "200" ] && [ -n "$PROF_TOKEN" ]; then
  ok "Administrador token presente"
else
  ko "Administrador token ausente"
fi

# Login Admin no portal errado deve falhar
admin_wrong_portal_code=$(curl -s -o /tmp/qa_o1_admin_wrong_portal.json -w "%{http_code}" -X POST "$API/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\",\"portal\":\"ZELADOR\"}")
check_code "Admin login (portal ZELADOR) bloqueado" "$admin_wrong_portal_code" "401"

# Criar zelador de teste
ts=$(date +%s)
Z_EMAIL="qa.zelador.$ts@condo.com"
Z_CPF="8${ts}"

zelador_create_code=$(curl -s -o /tmp/qa_o1_zelador_create.json -w "%{http_code}" -X POST "$API/users" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H 'Content-Type: application/json' \
  -d "{\"nome\":\"QA Zelador\",\"email\":\"$Z_EMAIL\",\"cpf\":\"$Z_CPF\",\"password\":\"12345678\",\"apto\":\"00\",\"bloco\":\"Adm\",\"role\":\"ZELADOR\"}")
check_code "Criar usuario ZELADOR" "$zelador_create_code" "201"

# Login Zelador no portal correto
zelador_login_code=$(curl -s -o /tmp/qa_o1_zelador_login.json -w "%{http_code}" -X POST "$API/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"matricula\":\"$Z_CPF\",\"password\":\"12345678\",\"portal\":\"ZELADOR\"}")
check_code "Zelador login (portal ZELADOR)" "$zelador_login_code" "200"

Z_TOKEN=""
if [ "$zelador_login_code" = "200" ] && [ -f /tmp/qa_o1_zelador_login.json ]; then
  Z_TOKEN=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_o1_zelador_login.json','utf8'));process.stdout.write(j.access_token||'')")
fi
if [ "$zelador_login_code" = "200" ] && [ -n "$Z_TOKEN" ]; then
  ok "Zelador token presente"
else
  ko "Zelador token ausente"
fi

# Login Zelador em portal errado deve falhar
zelador_wrong_portal_code=$(curl -s -o /tmp/qa_o1_zelador_wrong_portal.json -w "%{http_code}" -X POST "$API/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"matricula\":\"$Z_CPF\",\"password\":\"12345678\",\"portal\":\"ADMIN\"}")
check_code "Zelador login (portal ADMIN) bloqueado" "$zelador_wrong_portal_code" "401"

# Morador registrado; login esperado depende da flag de modulo
M_EMAIL="qa.morador.$ts@condo.com"
M_CPF="9${ts}"

morador_register_code=$(curl -s -o /tmp/qa_o1_morador_register.json -w "%{http_code}" -X POST "$API/auth/register" \
  -H 'Content-Type: application/json' \
  -d "{\"nome\":\"QA Morador\",\"email\":\"$M_EMAIL\",\"cpf\":\"$M_CPF\",\"apto\":\"101\",\"bloco\":\"A\",\"password\":\"12345678\"}")
check_code "Morador register" "$morador_register_code" "201"

morador_login_code=$(curl -s -o /tmp/qa_o1_morador_login.json -w "%{http_code}" -X POST "$API/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$M_EMAIL\",\"password\":\"12345678\",\"portal\":\"MORADOR\"}")
check_code "Morador login portal MORADOR" "$morador_login_code" "$EXPECT_MORADOR_LOGIN_CODE"
M_TOKEN=""
if [ "$morador_login_code" = "200" ] && [ -f /tmp/qa_o1_morador_login.json ]; then
  M_TOKEN=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_o1_morador_login.json','utf8'));process.stdout.write(j.access_token||'')")
fi
if [ "$morador_login_code" = "200" ] && [ -n "$M_TOKEN" ]; then
  ok "Morador token presente"
fi

# Fluxo Zeladoria Admin -> Zelador -> Finalizado
tarefa_create_code=$(curl -s -o /tmp/qa_o1_tarefa_create.json -w "%{http_code}" -X POST "$API/zeladoria/tarefas" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"titulo":"Inspecao Onda1","descricao":"Validacao local pre-deploy","local":"Portaria","prioridade":"ALTA","status":"ABERTA","enviarPush":true}')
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

tarefa_iniciar_code=$(curl -s -o /tmp/qa_o1_tarefa_iniciar.json -w "%{http_code}" -X PATCH "$API/zeladoria/tarefas/$TAREFA_ID/iniciar" \
  -H "Authorization: Bearer $Z_TOKEN" \
  -F "anexosAntes=@/tmp/qa_pixel.png;type=image/png")
check_code "Zeladoria iniciar tarefa com evidência antes" "$tarefa_iniciar_code" "200"

tarefa_finalizar_code=$(curl -s -o /tmp/qa_o1_tarefa_finalizar.json -w "%{http_code}" -X PATCH "$API/zeladoria/tarefas/$TAREFA_ID/finalizar" \
  -H "Authorization: Bearer $Z_TOKEN" \
  -F "observacaoFinal=Finalizada no QA Onda1" \
  -F "anexosDepois=@/tmp/qa_pixel.png;type=image/png")
check_code "Zeladoria concluir tarefa com evidência depois" "$tarefa_finalizar_code" "200"

checklist_zelador_code=$(curl -s -o /tmp/qa_o1_checklist_zelador.json -w "%{http_code}" "$API/zeladoria/checklist/semana" \
  -H "Authorization: Bearer $Z_TOKEN")
check_code "Rotinas zeladoria listar (zelador)" "$checklist_zelador_code" "200"

CHECKLIST_ID=""
ROTINA_TITULO="Rotina Onda1 $ts"
rotina_create_code=$(curl -s -o /tmp/qa_o1_rotina_create.json -w "%{http_code}" -X POST "$API/zeladoria/rotinas" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H 'Content-Type: application/json' \
  -d "{\"diaSemana\":1,\"categoria\":\"ZELADORIA\",\"titulo\":\"$ROTINA_TITULO\",\"descricao\":\"Validacao do fluxo de rotinas\",\"ativa\":true}")
check_code "Rotina zeladoria criar" "$rotina_create_code" "201"

rotina_create_prof_code=$(curl -s -o /tmp/qa_o1_rotina_create_prof.json -w "%{http_code}" -X POST "$API/zeladoria/rotinas" \
  -H "Authorization: Bearer $PROF_TOKEN" \
  -H 'Content-Type: application/json' \
  -d "{\"diaSemana\":1,\"categoria\":\"ZELADORIA\",\"titulo\":\"Rotina indevida $ts\",\"descricao\":\"Nao deveria criar\",\"ativa\":true}")
check_code "Rotina zeladoria criar por administrativo bloqueado" "$rotina_create_prof_code" "403"

checklist_zelador_code=$(curl -s -o /tmp/qa_o1_checklist_zelador.json -w "%{http_code}" "$API/zeladoria/checklist/semana" \
  -H "Authorization: Bearer $Z_TOKEN")
check_code "Rotinas zeladoria recarregar apos criacao" "$checklist_zelador_code" "200"

if [ -f /tmp/qa_o1_checklist_zelador.json ]; then
  CHECKLIST_ID=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_o1_checklist_zelador.json','utf8'));const title=process.argv[1];const item=(j.items||[]).find((x)=>x.titulo===title)||{};process.stdout.write(item.id||'')" "$ROTINA_TITULO")
fi
if [ -n "$CHECKLIST_ID" ]; then
  ok "Rotinas zeladoria com item disponível"
else
  ko "Rotinas zeladoria sem item disponível"
fi

checklist_toggle_blocked_code=$(curl -s -o /tmp/qa_o1_checklist_toggle_blocked.json -w "%{http_code}" -X PATCH "$API/zeladoria/checklist/items/$CHECKLIST_ID/toggle" \
  -H "Authorization: Bearer $Z_TOKEN")
check_code "Rotina zeladoria bloquear conclusao sem foto" "$checklist_toggle_blocked_code" "400"

checklist_evidencia_code=$(curl -s -o /tmp/qa_o1_checklist_evidencia.json -w "%{http_code}" -X PATCH "$API/zeladoria/checklist/items/$CHECKLIST_ID/evidencias" \
  -H "Authorization: Bearer $Z_TOKEN" \
  -F "anexosConclusao=@/tmp/qa_pixel.png;type=image/png")
check_code "Rotina zeladoria enviar foto de conclusao" "$checklist_evidencia_code" "200"

if [ -f /tmp/qa_o1_checklist_evidencia.json ]; then
  checklist_evidencia_ok=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_o1_checklist_evidencia.json','utf8'));const ok=Array.isArray(j.anexosConclusao)&&j.anexosConclusao.length>0;process.stdout.write(ok?'1':'0')")
  if [ "$checklist_evidencia_ok" = "1" ]; then
    ok "Rotina zeladoria armazenou foto de conclusao"
  else
    ko "Rotina zeladoria nao armazenou foto de conclusao"
  fi
fi

checklist_toggle_code=$(curl -s -o /tmp/qa_o1_checklist_toggle.json -w "%{http_code}" -X PATCH "$API/zeladoria/checklist/items/$CHECKLIST_ID/toggle" \
  -H "Authorization: Bearer $Z_TOKEN")
check_code "Rotina zeladoria concluir com foto" "$checklist_toggle_code" "200"

# Fluxo dedicado de Solicitações do Zelador
sol_zel_create_code=$(curl -s -o /tmp/qa_o1_sol_zel_create.json -w "%{http_code}" -X POST "$API/ouvidoria/solicitacoes-zelador" \
  -H "Authorization: Bearer $Z_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"assunto":"Solicitacao Onda1","mensagem":"Reposicao de materiais de limpeza","tipo":"SOLICITACAO_ZELADOR"}')
check_code "Solicitações zelador criar" "$sol_zel_create_code" "201"

if [ -f /tmp/qa_o1_sol_zel_create.json ]; then
  SOL_ZEL_ID=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_o1_sol_zel_create.json','utf8'));process.stdout.write(j.id||'')")
else
  SOL_ZEL_ID=""
fi
if [ -n "$SOL_ZEL_ID" ]; then
  ok "Solicitação do zelador criada com ID"
else
  ko "Solicitação do zelador sem ID"
fi

sol_zel_admin_list_code=$(curl -s -o /tmp/qa_o1_sol_zel_admin_list.json -w "%{http_code}" "$API/ouvidoria/solicitacoes-zelador" \
  -H "Authorization: Bearer $ADMIN_TOKEN")
check_code "Solicitações zelador listar (admin)" "$sol_zel_admin_list_code" "200"

sol_zel_prof_list_code=$(curl -s -o /tmp/qa_o1_sol_zel_prof_list.json -w "%{http_code}" "$API/ouvidoria/solicitacoes-zelador" \
  -H "Authorization: Bearer $PROF_TOKEN")
check_code "Solicitações zelador listar (administrador)" "$sol_zel_prof_list_code" "200"

ouv_moradores_admin_list_code=$(curl -s -o /tmp/qa_o1_ouv_moradores_admin_list.json -w "%{http_code}" "$API/ouvidoria/moradores" \
  -H "Authorization: Bearer $ADMIN_TOKEN")
check_code "Ouvidoria moradores listar (admin)" "$ouv_moradores_admin_list_code" "200"

ouv_moradores_prof_list_code=$(curl -s -o /tmp/qa_o1_ouv_moradores_prof_list.json -w "%{http_code}" "$API/ouvidoria/moradores" \
  -H "Authorization: Bearer $PROF_TOKEN")
check_code "Ouvidoria moradores listar (administrador)" "$ouv_moradores_prof_list_code" "200"

morador_aviso_create_code=$(curl -s -o /tmp/qa_o1_morador_aviso_create.json -w "%{http_code}" -X POST "$API/morador/avisos" \
  -H "Authorization: Bearer $M_TOKEN" \
  -F "titulo=Aviso Onda1" \
  -F "descricao=Aviso de teste para a carteira" \
  -F "tipo=INFORME" \
  -F "status=INICIADO" \
  -F "fotosAntes=@/tmp/qa_pixel.png;type=image/png")
check_code "Morador aviso criar" "$morador_aviso_create_code" "201"

morador_aviso_prof_list_code=$(curl -s -o /tmp/qa_o1_morador_aviso_prof_list.json -w "%{http_code}" "$API/morador/avisos?page=1&limit=10" \
  -H "Authorization: Bearer $PROF_TOKEN")
check_code "Morador aviso listar (administrador)" "$morador_aviso_prof_list_code" "200"

if [ -n "$SOL_ZEL_ID" ] && [ -f /tmp/qa_o1_ouv_moradores_admin_list.json ]; then
  sol_zel_isolated=$(node -e "const fs=require('fs');const list=JSON.parse(fs.readFileSync('/tmp/qa_o1_ouv_moradores_admin_list.json','utf8'));const id='$SOL_ZEL_ID';const found=(Array.isArray(list)?list:[]).some((item)=>item.id===id);process.stdout.write(found?'1':'0');")
  if [ "$sol_zel_isolated" = "0" ]; then
    ok "Solicitação zelador segregada da ouvidoria de moradores"
  else
    ko "Solicitação zelador apareceu indevidamente na ouvidoria de moradores"
  fi
fi

sol_zel_reply_code=$(curl -s -o /tmp/qa_o1_sol_zel_reply.json -w "%{http_code}" -X PATCH "$API/ouvidoria/solicitacoes-zelador/$SOL_ZEL_ID/responder" \
  -H "Authorization: Bearer $PROF_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"respostaAdmin":"Recebido no QA Onda1"}')
check_code "Solicitações zelador responder (administrador)" "$sol_zel_reply_code" "200"

sol_zel_zelador_list_code=$(curl -s -o /tmp/qa_o1_sol_zel_zelador_list.json -w "%{http_code}" "$API/ouvidoria/solicitacoes-zelador" \
  -H "Authorization: Bearer $Z_TOKEN")
check_code "Solicitações zelador listar (zelador)" "$sol_zel_zelador_list_code" "200"

if [ -n "$SOL_ZEL_ID" ] && [ -f /tmp/qa_o1_sol_zel_zelador_list.json ]; then
  sol_zel_status_ok=$(node -e "const fs=require('fs');const list=JSON.parse(fs.readFileSync('/tmp/qa_o1_sol_zel_zelador_list.json','utf8'));const id='$SOL_ZEL_ID';const item=(Array.isArray(list)?list:[]).find((x)=>x.id===id);const ok=item&&item.status==='RESPONDIDO'&&String(item.respostaAdmin||'').length>0;process.stdout.write(ok?'1':'0');")
  if [ "$sol_zel_status_ok" = "1" ]; then
    ok "Solicitação zelador respondida e visível para o zelador"
  else
    ko "Solicitação zelador sem resposta/status esperado"
  fi
fi

# Servicos agendados (ADMIN)
SERVICO_DATA=$(node -e "const d=new Date(Date.now()+24*60*60*1000);process.stdout.write(d.toISOString().replace(/\\.\\d{3}Z$/, 'Z'));")
servico_create_code=$(curl -s -o /tmp/qa_o1_servico_create.json -w "%{http_code}" -X POST "$API/servicos-agendados" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H 'Content-Type: application/json' \
  -d "{\"tipo\":\"LIMPEZA\",\"areas\":[\"Portaria social\"],\"agendadoPara\":\"$SERVICO_DATA\",\"fornecedorNome\":\"Empresa QA\",\"descricao\":\"Servico agendado em QA\"}")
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

  ouvidoria_sse_code=$(curl -s --max-time 2 -o /tmp/qa_o1_ouv_sse.txt -w "%{http_code}" "$API/ouvidoria/stream?token=$SSE_TOKEN" || true)
  if [ "$ouvidoria_sse_code" = "200" ]; then
    ok "Ouvidoria SSE handshake"
  else
    ko "Ouvidoria SSE handshake (HTTP $ouvidoria_sse_code)"
  fi
else
  ko "SSE token ausente"
fi

prof_sse_token_code=$(curl -s -o /tmp/qa_o1_prof_sse_token.json -w "%{http_code}" -X POST "$API/auth/sse-token" \
  -H "Authorization: Bearer $PROF_TOKEN")
check_code "Auth SSE token administrador" "$prof_sse_token_code" "200"
PROF_SSE_TOKEN=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_o1_prof_sse_token.json','utf8'));process.stdout.write(j.sse_token||'')")

if [ -n "$PROF_SSE_TOKEN" ]; then
  sse_prof_code=$(curl -s --max-time 2 -o /tmp/qa_o1_prof_sse.txt -w "%{http_code}" "$API/zeladoria/tarefas/stream?token=$PROF_SSE_TOKEN" || true)
  if [ "$sse_prof_code" = "200" ]; then
    ok "Zeladoria SSE handshake administrador"
  else
    ko "Zeladoria SSE handshake administrador (HTTP $sse_prof_code)"
  fi

  ouvidoria_prof_sse_code=$(curl -s --max-time 2 -o /tmp/qa_o1_prof_ouv_sse.txt -w "%{http_code}" "$API/ouvidoria/stream?token=$PROF_SSE_TOKEN" || true)
  if [ "$ouvidoria_prof_sse_code" = "200" ]; then
    ok "Ouvidoria SSE handshake administrador"
  else
    ko "Ouvidoria SSE handshake administrador (HTTP $ouvidoria_prof_sse_code)"
  fi

  morador_prof_sse_code=$(curl -s --max-time 2 -o /tmp/qa_o1_prof_mor_sse.txt -w "%{http_code}" "$API/morador/avisos/stream?token=$PROF_SSE_TOKEN" || true)
  if [ "$morador_prof_sse_code" = "200" ]; then
    ok "Morador SSE handshake administrador"
  else
    ko "Morador SSE handshake administrador (HTTP $morador_prof_sse_code)"
  fi
fi

echo ""
echo "Resumo Onda1: PASS=$PASS FAIL=$FAIL"

if [ "$FAIL" -gt 0 ]; then
  exit 1
fi

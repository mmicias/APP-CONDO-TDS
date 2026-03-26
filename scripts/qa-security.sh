#!/usr/bin/env bash
set -u

API="${API_URL:-http://localhost:3001}"
ADMIN_EMAIL="${ADMIN_EMAIL:-admin@condo.com}"
ADMIN_PASSWORD="${ADMIN_PASSWORD:-admin123}"

PASS=0
FAIL=0

ok(){ echo "[PASS] $1"; PASS=$((PASS+1)); }
ko(){ echo "[FAIL] $1"; FAIL=$((FAIL+1)); }
check_code(){
  local name="$1"; local got="$2"; local exp="$3"
  if [ "$got" = "$exp" ]; then ok "$name (HTTP $got)"; else ko "$name (HTTP $got, esperado $exp)"; fi
}
check_code_set() {
  local name="$1"; local got="$2"; local allowed_csv="$3"
  if printf ',%s,' "$allowed_csv" | grep -q ",$got,"; then
    ok "$name (HTTP $got)"
  else
    ko "$name (HTTP $got, esperado um de: $allowed_csv)"
  fi
}

printf 'arquivo invalido para upload\n' > /tmp/qa_security_invalid.txt

# Base auth
code=$(curl -s -o /tmp/qa_sec_health.json -w "%{http_code}" "$API/health")
check_code "API health" "$code" "200"

code=$(curl -s -o /tmp/qa_sec_admin_login.json -w "%{http_code}" -X POST "$API/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\",\"portal\":\"ADMIN\"}")
check_code "Admin login" "$code" "200"
ADMIN_TOKEN=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_sec_admin_login.json','utf8'));process.stdout.write(j.access_token||'')")
if [ -z "$ADMIN_TOKEN" ]; then
  ko "Token admin ausente"
  echo ""
  echo "Resumo seguranca: PASS=$PASS FAIL=$FAIL"
  exit 1
fi

ts=$(date +%s)
Z_EMAIL="qa.sec.zelador.$ts@condo.com"
Z_CPF="3${ts}"
M_EMAIL="qa.sec.morador.$ts@condo.com"
M_CPF="2${ts}"

code=$(curl -s -o /tmp/qa_sec_zelador_create.json -w "%{http_code}" -X POST "$API/users" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d "{\"nome\":\"QA Seguranca Zelador\",\"email\":\"$Z_EMAIL\",\"cpf\":\"$Z_CPF\",\"apto\":\"00\",\"bloco\":\"ADM\",\"password\":\"12345678\",\"role\":\"ZELADOR\"}")
check_code "Criar zelador de seguranca" "$code" "201"

code=$(curl -s -o /tmp/qa_sec_zelador_login.json -w "%{http_code}" -X POST "$API/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"matricula\":\"$Z_CPF\",\"password\":\"12345678\",\"portal\":\"ZELADOR\"}")
check_code "Login zelador" "$code" "200"
Z_TOKEN=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_sec_zelador_login.json','utf8'));process.stdout.write(j.access_token||'')")

code=$(curl -s -o /tmp/qa_sec_morador_register.json -w "%{http_code}" -X POST "$API/auth/register" \
  -H 'Content-Type: application/json' \
  -d "{\"nome\":\"QA Seguranca Morador\",\"email\":\"$M_EMAIL\",\"cpf\":\"$M_CPF\",\"apto\":\"201\",\"bloco\":\"B\",\"password\":\"12345678\"}")
check_code "Registrar morador de seguranca" "$code" "201"

code=$(curl -s -o /tmp/qa_sec_morador_login.json -w "%{http_code}" -X POST "$API/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$M_EMAIL\",\"password\":\"12345678\",\"portal\":\"MORADOR\"}")
check_code "Login morador" "$code" "200"
M_TOKEN=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_sec_morador_login.json','utf8'));process.stdout.write(j.access_token||'')")

# Sem autenticacao
code=$(curl -s -o /tmp/qa_sec_noauth_users.json -w "%{http_code}" "$API/users")
check_code "Sem token /users bloqueado" "$code" "401"
code=$(curl -s -o /tmp/qa_sec_noauth_occ.json -w "%{http_code}" "$API/ocorrencias")
check_code "Sem token /ocorrencias bloqueado" "$code" "401"
code=$(curl -s -o /tmp/qa_sec_noauth_sol_zel.json -w "%{http_code}" "$API/ouvidoria/solicitacoes-zelador")
check_code "Sem token /ouvidoria/solicitacoes-zelador bloqueado" "$code" "401"

# Cria ocorrencia para testes de permissao
code=$(curl -s -o /tmp/qa_sec_occ_create.json -w "%{http_code}" -X POST "$API/ocorrencias" \
  -H "Authorization: Bearer $M_TOKEN" \
  -F "titulo=Ocorrencia seguranca" \
  -F "descricao=Validacao RBAC" \
  -F "local=Bloco B")
check_code "Criar ocorrencia base" "$code" "201"
OCC_ID=$(node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('/tmp/qa_sec_occ_create.json','utf8'));process.stdout.write(j.id||'')")

# Controle de acesso por perfil
code=$(curl -s -o /tmp/qa_sec_morador_users_create.json -w "%{http_code}" -X POST "$API/users" \
  -H "Authorization: Bearer $M_TOKEN" -H 'Content-Type: application/json' \
  -d "{\"nome\":\"Invasor\",\"email\":\"invasor.$ts@condo.com\",\"cpf\":\"1${ts}\",\"password\":\"12345678\",\"role\":\"ADMIN\"}")
check_code "Morador nao cria usuarios" "$code" "403"

code=$(curl -s -o /tmp/qa_sec_morador_occ_status.json -w "%{http_code}" -X PATCH "$API/ocorrencias/$OCC_ID/status" \
  -H "Authorization: Bearer $M_TOKEN" -H 'Content-Type: application/json' \
  -d '{"status":"RESOLVIDO"}')
check_code "Morador nao altera status de ocorrencia" "$code" "403"

code=$(curl -s -o /tmp/qa_sec_morador_sol_zel_list.json -w "%{http_code}" "$API/ouvidoria/solicitacoes-zelador" \
  -H "Authorization: Bearer $M_TOKEN")
check_code "Morador nao acessa solicitacoes do zelador" "$code" "403"

code=$(curl -s -o /tmp/qa_sec_zelador_occ_delete.json -w "%{http_code}" -X DELETE "$API/ocorrencias/$OCC_ID" \
  -H "Authorization: Bearer $Z_TOKEN")
check_code "Zelador nao deleta ocorrencia" "$code" "403"

code=$(curl -s -o /tmp/qa_sec_zelador_com_create.json -w "%{http_code}" -X POST "$API/comunicados" \
  -H "Authorization: Bearer $Z_TOKEN" -H 'Content-Type: application/json' \
  -d '{"titulo":"Invalido","conteudo":"Invalido","tipo":"INFORMATIVO"}')
check_code "Zelador nao cria comunicado" "$code" "403"

code=$(curl -s -o /tmp/qa_sec_admin_sol_zel_create.json -w "%{http_code}" -X POST "$API/ouvidoria/solicitacoes-zelador" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"assunto":"Admin","mensagem":"Nao permitido","tipo":"SOLICITACAO_ZELADOR"}')
check_code "Admin nao cria solicitacao dedicada do zelador" "$code" "403"

# Validacao de entrada / hardening
code=$(curl -s -o /tmp/qa_sec_injection_login.json -w "%{http_code}" -X POST "$API/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"' OR '1'='1\",\"password\":\"qualquer\",\"portal\":\"MORADOR\"}")
check_code_set "Login com payload de injecao bloqueado" "$code" "400,401"

code=$(curl -s -o /tmp/qa_sec_invalid_upload.json -w "%{http_code}" -X POST "$API/ocorrencias" \
  -H "Authorization: Bearer $M_TOKEN" \
  -F "titulo=Upload invalido" \
  -F "descricao=Teste de extensao" \
  -F "local=Garagem" \
  -F "file=@/tmp/qa_security_invalid.txt;type=text/plain")
check_code "Upload invalido de ocorrencia bloqueado" "$code" "400"

code=$(curl -s -o /tmp/qa_sec_sse_invalid.json -w "%{http_code}" "$API/ocorrencias/stream?token=token-invalido")
check_code "SSE com token invalido bloqueado" "$code" "401"

SSE_ERR_HAS_STACK=$(grep -Eci 'stack|exception' /tmp/qa_sec_sse_invalid.json || true)
if [ "${SSE_ERR_HAS_STACK:-0}" -eq 0 ]; then
  ok "Resposta de erro SSE nao expoe stack trace"
else
  ko "Resposta de erro SSE expoe detalhes internos"
fi

code=$(curl -s -o /tmp/qa_sec_jwt_invalid.json -w "%{http_code}" "$API/auth/profile" \
  -H "Authorization: Bearer ${INVALID_JWT_TOKEN:-token.invalid.signature}")
check_code "JWT invalido bloqueado" "$code" "401"

# varredura simples de segredos no repositorio
if grep -R -E -n 'AKIA[0-9A-Z]{16}' --exclude-dir=.git --exclude-dir=node_modules --exclude-dir=.terraform --exclude-dir=dist -- . >/tmp/qa_sec_aws_keys.txt 2>/dev/null; then
  ko "Padrao de chave AWS encontrado no repositorio"
else
  ok "Sem padrao de chave AWS hardcoded"
fi

if grep -R -E -n '-----BEGIN (RSA|EC|OPENSSH|PRIVATE) KEY-----' --exclude-dir=.git --exclude-dir=node_modules --exclude-dir=.terraform --exclude-dir=dist -- . >/tmp/qa_sec_private_keys.txt 2>/dev/null; then
  ko "Material de chave privada encontrado no repositorio"
else
  ok "Sem chaves privadas hardcoded"
fi

echo ""
echo "Resumo seguranca: PASS=$PASS FAIL=$FAIL"
if [ "$FAIL" -gt 0 ]; then
  exit 1
fi

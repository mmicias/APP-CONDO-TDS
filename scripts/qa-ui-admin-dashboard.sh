#!/usr/bin/env bash
set -u

DASHBOARD_FILE="${DASHBOARD_FILE:-frontend/src/pages/Dashboard.tsx}"

PASS=0
FAIL=0

ok() {
  echo "[PASS] $1"
  PASS=$((PASS + 1))
}

ko() {
  echo "[FAIL] $1"
  FAIL=$((FAIL + 1))
}

check_contains() {
  local label="$1"
  local pattern="$2"

  if rg -Fq "$pattern" "$DASHBOARD_FILE"; then
    ok "$label"
  else
    ko "$label (padrao nao encontrado: $pattern)"
  fi
}

if [ ! -f "$DASHBOARD_FILE" ]; then
  echo "[FAIL] Arquivo nao encontrado: $DASHBOARD_FILE"
  exit 1
fi

echo "== QA UI Dashboard Admin =="
echo "Arquivo: $DASHBOARD_FILE"

check_contains "Card Central de Ocorrencias presente" "Central de Ocorrências"
check_contains "Descricao da Central de Ocorrencias atualizada" "Visualize e responda os reportes feito pelos moradores"
check_contains "Bloco Canais de Contato presente" "Canais de Contato"
check_contains "Botao WhatsApp Comunicados (label)" "Comunicados"
check_contains "Botao WhatsApp Comunicados (link)" "wa.me/5500000000000?text=Ol%C3%A1%2C%20sobre%20comunicados%20do%20condom%C3%ADnio."
check_contains "Modal Criar Usuarios e Status" "Criar Usuários e Status"
check_contains "Status de tarefas do zelador" "Tarefas Zelador"

echo ""
echo "Resumo QA UI Dashboard Admin: PASS=$PASS FAIL=$FAIL"

if [ "$FAIL" -gt 0 ]; then
  exit 1
fi

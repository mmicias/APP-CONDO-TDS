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

check_not_contains() {
  local label="$1"
  local pattern="$2"

  if rg -Fq "$pattern" "$DASHBOARD_FILE"; then
    ko "$label (padrao deveria estar ausente: $pattern)"
  else
    ok "$label"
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
check_contains "Card topo Solicitações Abertas" "Solicitações Abertas"
check_contains "Card topo Solicitações Resolvidas" "Solicitações Resolvidas"
check_contains "Card topo Lista de Moradores" "Lista de Moradores"
check_contains "Card topo Tarefas de Zeladores" "Tarefas de Zeladores"
check_contains "Bloco Canais de Contato presente" "Canais de Contato"
check_contains "Contato WhatsApp Administração" "Administração"
check_contains "Contato WhatsApp Sindica" "Síndica"
check_contains "Contato WhatsApp Portaria" "Portaria"
check_contains "Contato WhatsApp Zelador" "Zelador"
check_contains "Contato WhatsApp Terra Do Sol Moradores" "Terra Do Sol Moradores"
check_contains "Contato WhatsApp Casa Plan" "Casa Plan"
check_contains "Bloco Utilidade Pública presente" "Utilidade Pública"
check_contains "Contato 180 presente" "Violência contra a Mulher"
check_contains "Links Úteis presente" "Links Úteis"
check_contains "Modal Criar Usuarios e Status" "Criar Usuários e Status"
check_contains "Status de tarefas do zelador" "Tarefas Zelador"
check_contains "Status de solicitações do zelador" "Solicitações Zelador"
check_contains "Atalho para tela admin de solicitações zelador" "/admin/solicitacoes-zelador"
check_not_contains "Card Aprovação WhatsApp removido" "Aprovação WhatsApp"
check_not_contains "Rodapé de Segurança removido" "Rodapé de Segurança"
check_not_contains "Solicitar participação removido" "Solicitar participação no grupo"

echo ""
echo "Resumo QA UI Dashboard Admin: PASS=$PASS FAIL=$FAIL"

if [ "$FAIL" -gt 0 ]; then
  exit 1
fi

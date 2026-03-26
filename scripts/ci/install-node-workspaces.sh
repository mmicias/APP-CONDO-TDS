#!/usr/bin/env bash
set -euo pipefail

WORKSPACES="${WORKSPACES:-frontend}"

require_cmd() {
  command -v "$1" >/dev/null 2>&1 || {
    echo "Erro: comando obrigatorio nao encontrado: $1" >&2
    exit 1
  }
}

install_workspace() {
  local workspace="$1"

  if [ ! -d "$workspace" ]; then
    echo "Erro: workspace nao encontrado: $workspace" >&2
    exit 1
  fi

  echo "[deps] instalando dependencias de $workspace"
  (
    cd "$workspace"
    if [ -f package-lock.json ]; then
      npm ci
    else
      npm install
    fi
  )
}

require_cmd npm

IFS=',' read -r -a workspace_list <<<"$WORKSPACES"
for raw_workspace in "${workspace_list[@]}"; do
  workspace="$(echo "$raw_workspace" | xargs)"
  [ -n "$workspace" ] || continue
  install_workspace "$workspace"
done

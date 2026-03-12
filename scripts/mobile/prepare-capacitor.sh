#!/usr/bin/env bash
set -euo pipefail

# Prepara projeto mobile com Capacitor sem alterar fluxo web.
# - instala dependencias do frontend
# - build web
# - adiciona plataformas (se ausentes)
# - sincroniza android/ios

FRONTEND_DIR="${FRONTEND_DIR:-frontend}"
MOBILE_TARGETS="${MOBILE_TARGETS:-android}"
INSTALL_DEPS="${INSTALL_DEPS:-true}"
RUN_BUILD="${RUN_BUILD:-true}"
ADD_PLATFORM_IF_MISSING="${ADD_PLATFORM_IF_MISSING:-true}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if [[ "$FRONTEND_DIR" != /* ]]; then
  FRONTEND_DIR="$(pwd)/$FRONTEND_DIR"
fi

require_cmd() {
  command -v "$1" >/dev/null 2>&1 || {
    echo "Erro: comando obrigatorio nao encontrado: $1" >&2
    exit 1
  }
}

for cmd in npm npx; do
  require_cmd "$cmd"
done

if [ ! -d "$FRONTEND_DIR" ]; then
  echo "Erro: diretorio do frontend nao encontrado: $FRONTEND_DIR" >&2
  exit 1
fi

IFS=',' read -r -a targets <<<"$MOBILE_TARGETS"

cd "$FRONTEND_DIR"

if [ "$INSTALL_DEPS" = "true" ]; then
  echo "[mobile] instalando dependencias do frontend"
  if [ -f package-lock.json ]; then
    npm ci
  else
    npm install
  fi
fi

if [ "$RUN_BUILD" = "true" ]; then
  echo "[mobile] build web (vite)"
  npm run build
fi

for raw_target in "${targets[@]}"; do
  target="$(echo "$raw_target" | tr '[:upper:]' '[:lower:]' | xargs)"
  if [ -z "$target" ]; then
    continue
  fi

  if [ "$target" != "android" ] && [ "$target" != "ios" ]; then
    echo "Erro: target invalido '$target'. Use android, ios ou ambos (android,ios)." >&2
    exit 1
  fi

  if [ ! -d "$target" ] && [ "$ADD_PLATFORM_IF_MISSING" = "true" ]; then
    echo "[mobile] adicionando plataforma: $target"
    npx @capacitor/cli add "$target"
  fi

  if [ ! -d "$target" ]; then
    echo "Erro: plataforma '$target' nao existe. Rode com ADD_PLATFORM_IF_MISSING=true." >&2
    exit 1
  fi

  echo "[mobile] sincronizando plataforma: $target"
  npx @capacitor/cli sync "$target"
done

echo "[mobile] sincronizando metadata nativa"
FRONTEND_DIR="$FRONTEND_DIR" "$SCRIPT_DIR/sync-native-app-metadata.sh"

echo
echo "[OK] preparo mobile concluido."
echo "Proximos comandos:"
echo "  cd $FRONTEND_DIR"
echo "  npm run mobile:open:android   # Android Studio"
echo "  npm run mobile:open:ios       # Xcode (macOS)"

#!/usr/bin/env bash
set -euo pipefail

# Gera artefatos Android de release (AAB/APK) via Gradle.

FRONTEND_DIR="${FRONTEND_DIR:-frontend}"
SKIP_SYNC="${SKIP_SYNC:-false}"
BUILD_AAB="${BUILD_AAB:-true}"
BUILD_APK="${BUILD_APK:-true}"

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

cd "$FRONTEND_DIR"

if [ "$SKIP_SYNC" != "true" ]; then
  echo "[android] build web + sync capacitor"
  npm run build
  npx @capacitor/cli sync android
fi

if [ ! -x "android/gradlew" ]; then
  echo "Erro: android/gradlew nao encontrado. Rode scripts/mobile/prepare-capacitor.sh primeiro." >&2
  exit 1
fi

cd android

if [ "$BUILD_AAB" = "true" ]; then
  echo "[android] gerando Android App Bundle (AAB)"
  ./gradlew bundleRelease
fi

if [ "$BUILD_APK" = "true" ]; then
  echo "[android] gerando APK de release"
  ./gradlew assembleRelease
fi

echo
echo "[OK] build release concluido."
echo "Artefatos esperados:"
echo "  AAB: $FRONTEND_DIR/android/app/build/outputs/bundle/release/app-release.aab"
echo "  APK: $FRONTEND_DIR/android/app/build/outputs/apk/release/app-release.apk"
echo
echo "Importante: assine o build com keystore de producao antes de publicar na loja."

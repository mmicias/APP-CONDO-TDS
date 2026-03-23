#!/usr/bin/env bash
set -euo pipefail

# Build local de debug para Android usando o shell Capacitor do frontend.
# Reutiliza o fluxo oficial do projeto, mas permite apontar JDK/SDK locais
# sem exigir Android Studio completo instalado no sistema.

FRONTEND_DIR="${FRONTEND_DIR:-frontend}"
JAVA_HOME="${JAVA_HOME:-/tmp/jdk-21-condo}"
ANDROID_SDK_ROOT="${ANDROID_SDK_ROOT:-/tmp/android-sdk-condo}"
ANDROID_HOME="${ANDROID_HOME:-$ANDROID_SDK_ROOT}"
GRADLE_USER_HOME="${GRADLE_USER_HOME:-/tmp/gradle-app-condo}"
SKIP_SYNC="${SKIP_SYNC:-false}"
APK_PATH_REL="android/app/build/outputs/apk/debug/app-debug.apk"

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

if [ ! -x "$JAVA_HOME/bin/java" ]; then
  echo "Erro: JDK nao encontrado em $JAVA_HOME" >&2
  echo "Defina JAVA_HOME antes de rodar este script." >&2
  exit 1
fi

if [ ! -x "$ANDROID_SDK_ROOT/platform-tools/adb" ]; then
  echo "Erro: Android SDK incompleto ou ausente em $ANDROID_SDK_ROOT" >&2
  echo "Defina ANDROID_SDK_ROOT/ANDROID_HOME antes de rodar este script." >&2
  exit 1
fi

export JAVA_HOME
export PATH="$JAVA_HOME/bin:$PATH"
export ANDROID_SDK_ROOT
export ANDROID_HOME
export GRADLE_USER_HOME

cd "$FRONTEND_DIR"

mkdir -p android
printf 'sdk.dir=%s\n' "$ANDROID_SDK_ROOT" > android/local.properties

if [ "$SKIP_SYNC" != "true" ]; then
  echo "[android-debug] build web + sync capacitor"
  INSTALL_DEPS=false MOBILE_TARGETS=android ../scripts/mobile/prepare-capacitor.sh
fi

if [ ! -x "android/gradlew" ]; then
  echo "Erro: android/gradlew nao encontrado. Rode scripts/mobile/prepare-capacitor.sh primeiro." >&2
  exit 1
fi

echo "[android-debug] gerando APK debug"
(
  cd android
  ./gradlew --no-daemon assembleDebug
)

if [ ! -f "$APK_PATH_REL" ]; then
  echo "Erro: APK debug nao encontrado em $FRONTEND_DIR/$APK_PATH_REL" >&2
  exit 1
fi

echo
echo "[OK] build debug concluido."
echo "APK gerado em:"
echo "  $FRONTEND_DIR/$APK_PATH_REL"

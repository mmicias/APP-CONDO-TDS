#!/usr/bin/env bash
set -euo pipefail

FRONTEND_DIR="${FRONTEND_DIR:-frontend}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if [ ! -d "$FRONTEND_DIR" ]; then
  echo "Erro: diretorio do frontend nao encontrado: $FRONTEND_DIR" >&2
  exit 1
fi

node - "$FRONTEND_DIR" <<'NODE'
const fs = require('node:fs');
const path = require('node:path');

const frontendDir = process.argv[2];
const capacitorConfigPath = path.join(frontendDir, 'capacitor.config.json');

if (!fs.existsSync(capacitorConfigPath)) {
  throw new Error(`Arquivo nao encontrado: ${capacitorConfigPath}`);
}

const capacitorConfig = JSON.parse(fs.readFileSync(capacitorConfigPath, 'utf8'));
const appName = String(capacitorConfig.appName || '').trim();
const appId = String(capacitorConfig.appId || '').trim();

if (!appName || !appId) {
  throw new Error('capacitor.config.json precisa conter appName e appId validos.');
}

function updateFileIfExists(filePath, updater) {
  if (!fs.existsSync(filePath)) return false;
  const original = fs.readFileSync(filePath, 'utf8');
  const updated = updater(original);
  if (updated !== original) {
    fs.writeFileSync(filePath, updated);
  }
  return true;
}

const androidStringsPath = path.join(frontendDir, 'android', 'app', 'src', 'main', 'res', 'values', 'strings.xml');
updateFileIfExists(androidStringsPath, (content) => {
  if (/<string name="app_name">[\s\S]*?<\/string>/.test(content)) {
    return content.replace(/<string name="app_name">[\s\S]*?<\/string>/, `<string name="app_name">${appName}</string>`);
  }

  return content.replace('</resources>', `    <string name="app_name">${appName}</string>\n</resources>`);
});

const androidManifestPath = path.join(frontendDir, 'android', 'app', 'src', 'main', 'AndroidManifest.xml');
updateFileIfExists(androidManifestPath, (content) =>
  content.replace(/android:label="[^"]*"/, 'android:label="@string/app_name"')
);

const iosInfoPlistPath = path.join(frontendDir, 'ios', 'App', 'App', 'Info.plist');
updateFileIfExists(iosInfoPlistPath, (content) => {
  let updated = content;

  if (/<key>CFBundleDisplayName<\/key>\s*<string>[\s\S]*?<\/string>/.test(updated)) {
    updated = updated.replace(
      /<key>CFBundleDisplayName<\/key>\s*<string>[\s\S]*?<\/string>/,
      `<key>CFBundleDisplayName</key>\n\t<string>${appName}</string>`
    );
  }

  if (/<key>CFBundleName<\/key>\s*<string>[\s\S]*?<\/string>/.test(updated)) {
    updated = updated.replace(
      /<key>CFBundleName<\/key>\s*<string>[\s\S]*?<\/string>/,
      `<key>CFBundleName</key>\n\t<string>${appName}</string>`
    );
  }

  return updated;
});

console.log(`[mobile] metadata nativa sincronizada para "${appName}" (${appId})`);
NODE

if [ -d "$FRONTEND_DIR/android/app/src/main/res" ]; then
  node "$SCRIPT_DIR/generate-mobile-icons.cjs" "$FRONTEND_DIR"
fi

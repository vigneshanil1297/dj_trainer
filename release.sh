#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

if [ -z "${GH_TOKEN:-}" ]; then
  echo "ERROR: GH_TOKEN not set. Add to ~/.zshrc: export GH_TOKEN=ghp_xxx"
  exit 1
fi

if [ ! -x ".venv/bin/pyinstaller" ]; then
  echo "ERROR: .venv missing or pyinstaller not installed."
  echo "Run: python3 -m venv .venv && .venv/bin/pip install -r requirements.txt pyinstaller"
  exit 1
fi

if [ ! -d "node_modules" ]; then
  echo "node_modules missing — installing"
  npm install
fi

if [ ! -d "frontend/node_modules" ]; then
  echo "frontend/node_modules missing — installing"
  (cd frontend && npm install)
fi

CURRENT=$(node -p "require('./package.json').version")
IFS='.' read -r MAJ MIN PATCH <<< "$CURRENT"
BUMP="${1:-patch}"
case "$BUMP" in
  major) MAJ=$((MAJ+1)); MIN=0; PATCH=0 ;;
  minor) MIN=$((MIN+1)); PATCH=0 ;;
  patch) PATCH=$((PATCH+1)) ;;
  *) echo "Usage: $0 [major|minor|patch]"; exit 1 ;;
esac
NEW="${MAJ}.${MIN}.${PATCH}"

echo ">>> Version: $CURRENT -> $NEW"
node -e "
  const fs = require('fs');
  const p = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  p.version = '$NEW';
  fs.writeFileSync('package.json', JSON.stringify(p, null, 2) + '\n');
"

echo ">>> Cleaning prior build artefacts"
rm -rf dist build frontend/dist

echo ">>> Building frontend"
(cd frontend && npm run build)

echo ">>> Freezing backend (PyInstaller)"
.venv/bin/pyinstaller --noconfirm backend.spec

if [ ! -x "dist/dj-trainer-backend" ]; then
  echo "ERROR: PyInstaller did not produce dist/dj-trainer-backend"
  exit 1
fi

echo ">>> Building DMG + publishing to GitHub Releases"
CSC_IDENTITY_AUTO_DISCOVERY=false npx electron-builder --publish always

echo ""
echo ">>> Done. v$NEW published."
echo ">>> https://github.com/vigneshanil1297/dj_trainer/releases/tag/v$NEW"
echo ">>> Existing app users get update prompt on next launch."

#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DESKTOP_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/applications"
mkdir -p "$DESKTOP_DIR"

cd "$ROOT"
npm install
npm run build

sed "s|@NOCTURNE_ROOT@|$ROOT|g" "$ROOT/linux/nocturne.desktop" \
  > "$DESKTOP_DIR/nocturne.desktop"
chmod +x "$DESKTOP_DIR/nocturne.desktop"
update-desktop-database "$DESKTOP_DIR" >/dev/null 2>&1 || true
printf 'Nocturne installed. Launch it from your applications menu.\n'

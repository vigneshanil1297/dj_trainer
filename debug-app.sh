#!/usr/bin/env bash
# Launches the installed /Applications/DJ Trainer.app from Terminal so backend +
# Electron stdout/stderr stream live. Output also tee'd to /tmp/dj-trainer.log.
# Press Ctrl-C to quit the app.

set -uo pipefail

APP_BIN="/Applications/DJ Trainer.app/Contents/MacOS/DJ Trainer"
LOG="/tmp/dj-trainer.log"

if [ ! -x "$APP_BIN" ]; then
  echo "ERROR: $APP_BIN not found. Install the DMG into /Applications first."
  exit 1
fi

echo ">>> Killing any running instance"
osascript -e 'quit app "DJ Trainer"' 2>/dev/null || true
pkill -f "DJ Trainer.app/Contents/MacOS" 2>/dev/null || true
sleep 1

echo ">>> Launching $APP_BIN"
echo ">>> Live log also at: $LOG"
echo ">>> Ctrl-C to quit app"
echo "------------------------------------------------------------"

: > "$LOG"
exec "$APP_BIN" 2>&1 | tee "$LOG"

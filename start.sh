#!/bin/bash
set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

echo ""
echo "  DJ Trainer — starting up"
echo "  ─────────────────────────"

# ── Backend ──────────────────────────────────────────────────────────────────
cd "$SCRIPT_DIR"

if [ ! -d ".venv" ]; then
  echo "  Creating Python virtual environment…"
  python3 -m venv .venv
fi

source .venv/bin/activate
echo "  Installing Python dependencies…"
pip install -q -r requirements.txt

echo "  Starting backend on http://localhost:8000"
uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload &
BACKEND_PID=$!

# ── Frontend ──────────────────────────────────────────────────────────────────
cd "$SCRIPT_DIR/frontend"

if [ ! -d "node_modules" ]; then
  echo "  Installing frontend dependencies (first run, takes ~30s)…"
  npm install
fi

echo "  Starting frontend on http://localhost:5173"
npm run dev &
FRONTEND_PID=$!

echo ""
echo "  ✓ Backend:  http://localhost:8000"
echo "  ✓ Frontend: http://localhost:5173"
echo ""
echo "  Open http://localhost:5173 in Chrome."
echo "  Press Ctrl+C to stop."
echo ""

# Open in Chrome automatically (macOS)
sleep 4
open -a "Google Chrome" "http://localhost:5173" 2>/dev/null || true

# Wait and clean up on Ctrl+C
trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; echo '  Stopped.'; exit 0" INT TERM
wait

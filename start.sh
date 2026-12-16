#!/usr/bin/env bash
set -e

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"

if [ ! -f "$ROOT_DIR/client/.env" ] || [ ! -f "$ROOT_DIR/server/.env" ]; then
  echo "Missing .env files. Running ./setup.sh first..."
  bash "$ROOT_DIR/setup.sh"
fi

cleanup() {
  echo ""
  echo "Shutting down RozgaarHub services..."
  kill $PID_SERVER $PID_ML $PID_CLIENT 2>/dev/null || true
  exit 0
}
trap cleanup INT TERM

echo "Starting Express API on http://localhost:5001 ..."
npm --prefix "$ROOT_DIR/server" run dev &
PID_SERVER=$!

echo "Starting FastAPI ML Service on http://127.0.0.1:8000 ..."
"$ROOT_DIR/ml-service/.venv/bin/uvicorn" main:app --app-dir "$ROOT_DIR/ml-service" --port 8000 &
PID_ML=$!

echo "Starting React Frontend on http://localhost:5173 ..."
npm --prefix "$ROOT_DIR/client" run dev &
PID_CLIENT=$!

echo ""
echo "RozgaarHub is running:"
echo "  Frontend:    http://localhost:5173"
echo "  Express API: http://localhost:5001/api/health"
echo "  FastAPI ML:  http://127.0.0.1:8000/health"
echo "Press Ctrl+C to stop all services."

wait

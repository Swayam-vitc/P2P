#!/usr/bin/env bash
set -e

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
echo "=== RozgaarHub One-Command Setup ==="

# 1. Create .env files from examples if missing
if [ ! -f "$ROOT_DIR/client/.env" ]; then
  cp "$ROOT_DIR/client/.env.example" "$ROOT_DIR/client/.env"
  echo "[OK] Created client/.env from client/.env.example"
else
  echo "[OK] client/.env already exists"
fi

if [ ! -f "$ROOT_DIR/server/.env" ]; then
  cp "$ROOT_DIR/server/.env.example" "$ROOT_DIR/server/.env"
  echo "[OK] Created server/.env from server/.env.example"
else
  echo "[OK] server/.env already exists"
fi

# 2. Install Node dependencies
echo "Installing Express backend dependencies..."
npm --prefix "$ROOT_DIR/server" install

echo "Installing React frontend dependencies..."
npm --prefix "$ROOT_DIR/client" install

# 3. Setup Python FastAPI virtualenv
if [ ! -d "$ROOT_DIR/ml-service/.venv" ]; then
  echo "Creating Python virtual environment in ml-service/.venv..."
  python3 -m venv "$ROOT_DIR/ml-service/.venv"
fi

echo "Installing FastAPI ML service dependencies..."
"$ROOT_DIR/ml-service/.venv/bin/pip" install -r "$ROOT_DIR/ml-service/requirements.txt"

echo ""
echo "=== Setup Complete! ==="
echo "Run './start.sh' to start Frontend (5173), Express API (5001), and FastAPI ML (8000)."

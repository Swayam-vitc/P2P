# RozgaarHub

AI-powered placement-readiness platform connecting academics and industry.

## Quick Start (For Teammates)

### Prerequisites
- **Node.js** 18+ (`node -v`)
- **Python** 3.10+ (`python3 --version`)

### 1. Clone & Setup (One Command)
```bash
git clone https://github.com/Swayam-vitc/P2P.git
cd P2P
./setup.sh
```
`setup.sh` automatically:
- Creates `client/.env` and `server/.env` from `.env.example`
- Installs Node dependencies for `client/` and `server/`
- Creates `ml-service/.venv` and installs Python FastAPI dependencies

### 2. Run Everything (One Command)
```bash
./start.sh
```
This starts all 3 services together:
- **Frontend:** http://localhost:5173
- **Express API:** http://localhost:5001/api/health
- **FastAPI ML Service:** http://127.0.0.1:8000/health

Press `Ctrl+C` to stop all three services cleanly.

### Optional: Supabase & AI Keys
- If your Supabase project URL/key changes, update `client/.env` and `server/.env` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`).
- Ensure the SQL schema in `supabase/migrations/20261201000001_initial_schema.sql` has been run in your Supabase SQL Editor.
- Optional AI keys (`GEMINI_API_KEY`, etc.) can be added to `server/.env` — all modules work with built-in fallbacks even without external AI keys.

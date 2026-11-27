#!/usr/bin/env bash
# Linux/macOS equivalent of setup.ps1
set -e
cd "$(dirname "$0")/../backend"
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
[ -f .env ] || cp .env.example .env
alembic upgrade head && python -m scripts.seed_demo
cd ../frontend && ([ -f .env.local ] || cp .env.example .env.local) && npm install
echo "Done. Backend: cd backend && uvicorn app.main:app --reload | Frontend: cd frontend && npm run dev"

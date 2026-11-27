# VoxDesk setup for Windows 10 (PowerShell). Requires Python 3.11+ and Node 18+.
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot\..\backend
python -m venv .venv
.\.venv\Scripts\python -m pip install --upgrade pip
.\.venv\Scripts\pip install -r requirements.txt
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
.\.venv\Scripts\alembic upgrade head
.\.venv\Scripts\python -m scripts.seed_demo
Set-Location ..\frontend
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
npm install
Write-Host "Done. Run scripts\run-backend.ps1 and scripts\run-frontend.ps1 in two terminals. Login: demo@voxdesk.pk / Demo@12345"

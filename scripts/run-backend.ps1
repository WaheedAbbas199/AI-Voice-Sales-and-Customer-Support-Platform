Set-Location $PSScriptRoot\..\backend
.\.venv\Scripts\uvicorn app.main:app --reload --port 8000

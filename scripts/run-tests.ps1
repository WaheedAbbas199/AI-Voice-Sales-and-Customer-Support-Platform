Set-Location $PSScriptRoot\..\backend
.\.venv\Scripts\python -m pytest -q
.\.venv\Scripts\python -m evals.run_eval
Set-Location ..\frontend
npm run lint; npm test
# End-to-end (needs both servers running and `npx playwright install chromium` once):
npm run e2e

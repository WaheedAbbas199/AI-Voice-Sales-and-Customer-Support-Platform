# Local setup (8 GB RAM, CPU only, Windows 10)

## 1. Core app (no AI models needed)
```powershell
scripts\setup.ps1
scripts\run-backend.ps1
scripts\run-frontend.ps1
```
Open http://localhost:3000, sign in with `demo@voxdesk.pk` / `Demo@12345`, and take a test call on **Incoming calls**. The default engine is rule-based and uses about 150 MB of RAM.

## 2. Local language model (optional)
1. Install Ollama for Windows. 2. `ollama pull qwen3:1.7b` (about 1.4 GB). 3. In `backend\.env`: `LLM_PROVIDER=ollama`, `OLLAMA_MODEL=qwen3:1.7b`. 4. Restart the backend; **Voice settings** shows the model as ready.
Close other heavy apps first. If memory is tight, use a smaller model such as `qwen3:0.6b`. A 1.7B model will be noticeably weaker at Urdu than a cloud model; evaluate it with `python -m evals.run_eval` (it runs against whichever provider is configured). The engine falls back to its verified reply whenever the model fails, times out, or writes a number that is not in your data.

## 3. Local speech (optional)
* **STT:** `pip install faster-whisper`, set `STT_PROVIDER=faster_whisper`, `WHISPER_MODEL=base` (CPU, INT8, lazy-loaded). Test English **and** Urdu clips yourself; do not assume Urdu quality.
* **TTS:** download a Piper English voice, set `TTS_PROVIDER=piper`, `PIPER_BINARY`, `PIPER_VOICE`. Check the voice's licence before commercial use. Urdu TTS is experimental; until you have a verified voice the console speaks with your browser's voices (Chrome and Edge include Urdu on many systems).
* The console's microphone button uses the browser's speech recognition (Chrome/Edge). Set the mic language to Urdu for Urdu speech.

Because the machine is CPU-only, calls are **turn-based**: the caller speaks, the system transcribes, answers and speaks. Do not expect overlapping real-time conversation.

## 4. PostgreSQL (optional)
`docker compose -f docker-compose.postgres.yml up -d`, then set `DATABASE_URL=postgresql+psycopg://voxdesk:voxdesk@localhost:5432/voxdesk` and run `alembic upgrade head`. Untested in the build environment.

## Troubleshooting
* **Blank fonts / Urdu looks plain:** fonts load from Google Fonts; offline machines fall back to system fonts.
* **CORS error in the browser:** add your frontend origin to `CORS_ORIGINS`.
* **409 "already exists" when adding an inbound number:** numbers are globally unique.
* **Port in use:** change `--port` and `NEXT_PUBLIC_API_URL`.

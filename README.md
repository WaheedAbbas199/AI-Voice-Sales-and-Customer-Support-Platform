# VoxDesk: AI Voice Sales and Customer Support Platform with built-in CRM

Incoming and outgoing AI calls in Urdu and English, one shared conversation engine, a built-in CRM, a knowledge base, campaigns, analytics, multi-tenant organizations and role-based access.

**Read this first:** calls run through a **simulation provider** until you connect a real phone provider. Every simulated call is labelled as one in the UI and the API. The Twilio adapter is written and tested with a mocked provider, not against live Twilio. See `docs/KNOWN_LIMITATIONS.md` for everything that is and isn't verified.

## Quick start (Windows 10)

```powershell
scripts\setup.ps1          # venv, dependencies, migrations, demo data, npm install
scripts\run-backend.ps1    # http://localhost:8000  (API docs at /docs)
scripts\run-frontend.ps1   # http://localhost:3000
```
Login with the demo account: `demo@voxdesk.pk` / `Demo@12345` (created by the seed script; delete it before any real deployment).
Linux/macOS: `scripts/setup.sh`. No paid keys are needed.

## What is in the box

| Area | What works |
|---|---|
| Calls | Incoming and outgoing simulated calls, live console (typed or browser microphone), human handoff, silence and interruption handling, call summaries, lead classification |
| Shared engine | One `ConversationEngine` for both directions: intent, entities, product tools, RAG, objections, qualification, handoff, opt-out |
| Facts | Prices and stock come only from `products`. Optional LLM replies are number-checked against your data and replaced if they invent one |
| CRM | Customers, leads (CSV/XLSX import), pipeline board, products, categories, follow-ups, inquiries, support cases, sales reps, activities, notifications |
| Campaigns | Create, edit, duplicate, start, pause, resume, stop, retries, progress, compliance skips |
| Compliance | Consent, opt-out list, calling hours per organization timezone, duplicate-call guard, AI disclosure on every greeting |
| Knowledge base | PDF, DOCX, TXT, CSV; chunking, hybrid retrieval, versions, re-index, source citations, no-answer fallback, prompt-injection sanitising |
| Platform | JWT access and refresh tokens, bcrypt, RBAC (5 roles), tenant isolation, audit log, encrypted provider secrets, rate-limited auth, WebSocket live events |
| Providers | Interfaces and adapters for LLM (rule-based, Ollama), STT (Faster-Whisper), TTS (Piper), telephony (simulation, Twilio) chosen by configuration |

## Tests (see `docs/TEST_REPORT.md`)

```powershell
scripts\run-tests.ps1
```
Backend pytest, AI evaluation harness, frontend type-check, Vitest, and Playwright end-to-end.

## Documentation

`docs/ARCHITECTURE.md` (layers, ERD, call sequences), `docs/DECISIONS.md`, `docs/LOCAL_SETUP.md`, `docs/API.md`, `docs/TELEPHONY.md`, `docs/DEPLOYMENT.md`, `docs/PROGRESS.md`, `docs/KNOWN_LIMITATIONS.md`, `docs/TEST_REPORT.md`, `evals/report.md`.

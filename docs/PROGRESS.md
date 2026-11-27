# Progress

Status key: **Done** (built and covered by tests), **Partial** (works, with a stated gap), **Not done**.

| Phase | Status | Notes |
|---|---|---|
| 0 Existing project inspection | Skipped | No existing project was provided, so this was built from scratch. Architecture, ERD and sequences are in `docs/ARCHITECTURE.md` |
| 1 Local environment | Partial | Setup scripts, env files and adapters written. Ollama, Faster-Whisper, Piper and PostgreSQL+pgvector were **not installed or run** in the build environment (no GPU, no internet to model hosts), so none were benchmarked on an 8 GB Windows laptop |
| 2 Conversation engine | Done | Shared engine, state, intents (English, Urdu script, Roman Urdu), entities, tools, grounding, fallbacks |
| 3 Local voice assistant | Partial | Turn-based console with browser microphone and browser speech synthesis works. Server STT/TTS adapters exist but were not tested with real audio |
| 4 CRM foundation | Done | All CRM modules, CSV/XLSX import, pipeline board |
| 5 Outgoing calling | Done (simulation) | Campaign lifecycle, compliance gates, retries, personas for simulated customers. Real dialling through a provider is not wired into the dispatcher |
| 6 Incoming calling | Done (simulation) | Inbound numbers, customer match, inquiries, support cases, handoff and fallback, after-hours, abandoned-call expiry |
| 7 Knowledge base and RAG | Partial | Ingest, chunking, hybrid retrieval, versions, re-index, citations, injection sanitising. No reranker, no RAGAS, no pgvector, hashed n-gram embeddings only |
| 8 Frontend and admin | Done | 33 routes covering the 30 required pages |
| 9 Testing and AI evaluation | Partial | 52 backend, 18 unit, 8 end-to-end, 9-metric AI evaluation. No load testing or external security testing. Evaluation set is small and hand-written |
| 10 Real telephony | Partial | Twilio adapter and webhooks written, mock-tested. Not run against live Twilio |
| 11 Production readiness | Partial | Secret guard, audit log, encrypted provider secrets, health and readiness endpoints, migrations. No Dockerfile for the app, CI, monitoring, backups, billing or usage limits |

## Not built
HubSpot and Salesforce integrations; subscription and billing (only the `organizations.plan` field); call recording storage; `consent_records` writes; agent version history; reranking; Redis-backed rate limiting and events; OpenTelemetry.

# Test report

Run in the build environment (Linux, Python 3.12, Node 22, Chromium via Playwright).

| Suite | Command | Result |
|---|---|---|
| Backend (pytest) | `python -m pytest -q` | **52 passed** |
| AI evaluation | `python -m evals.run_eval` | 9 metrics, all 100% on the bundled set (see `AI_EVALUATION_REPORT.md`) |
| Frontend type-check | `npm run lint` (`tsc --noEmit`) | clean |
| Frontend production build | `npm run build` | 34 pages compiled |
| Frontend unit (Vitest + Testing Library) | `npm test` | **18 passed** |
| End-to-end (Playwright, real browser, real API) | `npm run e2e` | **8 passed** |

## What the backend tests cover
Authentication (register, login, refresh, token-type checks, rate limit config), tenant isolation (read, update, delete, cross-tenant foreign keys, knowledge base), RBAC, audit log, provider secrets never returned, production secret guard, Alembic upgrade and downgrade, CRM CRUD and validation, CSV and XLSX import, inbound flow (greeting with AI disclosure, DB-grounded price and stock, context carry-over, KB answers with sources, honest no-answer, Urdu and Roman Urdu, language switch-back, lead capture, customer match, complaints to support cases, human handoff with and without an available rep, opt-out and suppression, silence handling, disabled or unknown numbers, injection resistance, abandoned-call expiry), outbound flow (calling hours, suppression, consent, campaign state machine, personas, retries, give-up, skips, foreign products), RAG (sanitising, relevance, versioning, file types, isolation), voice status honesty, Twilio signature and mocked webhook flow, analytics, WebSocket events.

## What the end-to-end tests cover
Auth redirect, wrong-password message, adding a product through the UI, configuring an inbound number, a complete incoming test call (price from the product record, Roman Urdu reply, honest no-answer, opt-out ending the call and adding to the suppression list), call history and transcript page, empty states, and a viewer role that cannot see admin links or write controls.

## Bugs the tests found and that were fixed
* JSON call state mutated in place was never saved, so conversation context was lost between turns.
* Retrieval matched on stop-words ("and", "you") and produced a confident wrong answer; added stop-words, stemming and best-passage selection.
* Roman Urdu "kitne din" was read as a price question.
* The agent stayed in Roman Urdu after the caller switched to English.
* Retry attempts were counted before the call was placed, blocking the final retry.
* Naive versus timezone-aware datetimes crashed retry checks on SQLite.
* Transparent-opacity Tailwind classes (`/12`, `/18`) did not exist, so several chips and caller bubbles rendered without background.
* Console layout overflowed its grid; abandoned calls stayed "busy" on the line board forever.

## Not tested
Load and soak testing, external security testing, PostgreSQL server runs, real audio through Faster-Whisper or Piper, live Twilio, screen-reader walkthroughs (semantic roles and labels are present, but no assistive-technology audit was done).

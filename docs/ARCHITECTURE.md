# Architecture

A **modular monolith**: one FastAPI service with strict internal boundaries, one Next.js console. Microservices were not introduced because nothing here needs independent scaling yet.

## Layers and where they live

| Layer | Location | Rule |
|---|---|---|
| Frontend | `frontend/` | Talks only to `/api/v1` and `/ws/live` |
| API | `backend/app/api/` | Thin: validation, auth, tenancy, then call a service |
| Auth, RBAC, audit | `app/core/security.py`, `app/core/deps.py` | Every route declares the minimum role |
| Business and call logic | `app/services/calls.py`, `compliance.py` | No vendor SDK imports |
| AI intelligence and conversation | `app/services/conversation_engine.py` | One engine for inbound and outbound |
| Knowledge and RAG | `app/services/rag.py` | Hashed n-gram vectors now; `embed()` is the seam for a real model and pgvector |
| Providers (LLM, STT, TTS, telephony) | `app/providers/` | Interfaces in `base.py`, adapters per vendor, selected in `factory.py` |
| Live events | `app/services/events.py` | In-process pub/sub; swap for Redis when running several instances |
| Persistence | `app/models.py`, `alembic/` | Every business table has `org_id` |
| Analytics and evaluation | `app/api/analytics.py`, `evals/` | Evaluation runs against the real engine |

## Dependency direction

```
API routes -> services -> providers (interfaces) -> vendor adapters
                 |
                 +-> models / DB
```
The conversation engine imports no telephony code. Telephony webhooks (`api/telephony_hooks.py`) translate provider events into `take_turn()` calls.

## Incoming call

```mermaid
sequenceDiagram
  participant P as Phone provider / simulator
  participant H as Webhook or console API
  participant S as services.calls
  participant E as ConversationEngine
  participant DB as Database
  P->>H: incoming call (To, From)
  H->>S: start_inbound()
  S->>DB: find inbound number (org), match customer by phone
  S->>E: greeting() with AI disclosure
  loop each turn
    P->>H: caller speech (text)
    H->>S: take_turn()
    S->>E: handle_turn()
    E->>DB: product lookup / RAG search / create inquiry, case, follow-up
    E-->>P: reply (spoken by provider or browser)
  end
  S->>E: finalize(): classify lead, summary, activity, follow-up
  S->>DB: save call, notifications
```

## Outgoing call

Same engine; different entry. `start_outbound()` first runs `check_lead_callable()` (suppression, consent, do-not-call, calling hours, retry limits, duplicate active call) and refuses with a reason. Campaign dispatch calls the same function and records skips on the campaign lead.

## Entity relationships

```mermaid
erDiagram
  organizations ||--o{ users : has
  organizations ||--o{ customers : owns
  organizations ||--o{ leads : owns
  organizations ||--o{ products : owns
  organizations ||--o{ ai_agents : owns
  organizations ||--o{ campaigns : owns
  organizations ||--o{ inbound_numbers : owns
  organizations ||--o{ documents : owns
  product_categories ||--o{ products : groups
  customers ||--o{ leads : "may become"
  campaigns ||--o{ campaign_leads : targets
  leads ||--o{ campaign_leads : "is in"
  ai_agents ||--o{ campaigns : runs
  ai_agents ||--o{ inbound_numbers : answers
  customers ||--o{ calls : has
  leads ||--o{ calls : has
  campaigns ||--o{ calls : places
  calls ||--o{ conversation_messages : records
  calls ||--o{ call_events : logs
  calls ||--o{ activities : creates
  calls ||--o{ followups : schedules
  calls ||--o{ support_cases : opens
  calls ||--o{ customer_inquiries : captures
  documents ||--o{ document_chunks : split_into
  sales_reps ||--o{ followups : assigned
```

### Constraints worth knowing
* `inbound_numbers.phone_number` is globally unique, so a webhook identifies exactly one organization.
* `leads (org_id, phone)` is unique; `campaign_leads (campaign_id, lead_id)` is unique; `suppression_list (org_id, phone)` is unique.
* Foreign keys use `ON DELETE SET NULL` for history (calls, activities) and `CASCADE` for owned children.
* The generic CRUD layer verifies that any foreign key in a request points to a row in the caller's organization (tested).

### Tables from the master prompt that were consolidated
`customer_phone_numbers` -> `customers.extra_phones`; `inventory_records` -> product `stock_quantity` and `availability`; `agent_versions` -> `ai_agents.version` (no history table yet); `call_participants` and `call_recording_metadata` -> `calls.from_number`, `to_number`, `recording_allowed`; `roles`/`permissions`/`memberships` -> `users.role` with a fixed five-role ladder. `consent_records` exists in the schema but is not yet written by any endpoint.

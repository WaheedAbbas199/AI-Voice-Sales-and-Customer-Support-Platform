# API reference

Interactive docs: `http://localhost:8000/docs` (OpenAPI JSON at `/openapi.json`). All routes below are under `/api/v1` except `/health`, `/ready` and `/ws/live`.

**Auth:** `Authorization: Bearer <access token>`. Roles: viewer < agent < manager < admin < owner. Lists return `{items,total,page,page_size}` and accept `q`, `page`, `page_size` and resource filters.

**WebSocket:** `ws://host/ws/live?token=<access token>` streams `call.started`, `call.turn`, `call.ended` for your organization.

111 operations generated from the running app.

| Tag | Method | Path |
|---|---|---|
|  | GET | `/health` |
|  | GET | `/ready` |
| AI agent | GET | `/api/v1/agents` |
| AI agent | POST | `/api/v1/agents` |
| AI agent | DELETE | `/api/v1/agents/{id_}` |
| AI agent | GET | `/api/v1/agents/{id_}` |
| AI agent | PATCH | `/api/v1/agents/{id_}` |
| Activity | GET | `/api/v1/activities` |
| Activity | POST | `/api/v1/activities` |
| Activity | DELETE | `/api/v1/activities/{id_}` |
| Activity | GET | `/api/v1/activities/{id_}` |
| Activity | PATCH | `/api/v1/activities/{id_}` |
| Admin | GET | `/api/v1/audit-logs` |
| Admin | GET | `/api/v1/notifications` |
| Admin | POST | `/api/v1/notifications/read-all` |
| Admin | POST | `/api/v1/notifications/{nid}/read` |
| Admin | GET | `/api/v1/organization` |
| Admin | PATCH | `/api/v1/organization` |
| Admin | GET | `/api/v1/providers` |
| Admin | PUT | `/api/v1/providers/{kind}` |
| Admin | GET | `/api/v1/users` |
| Admin | POST | `/api/v1/users` |
| Admin | PATCH | `/api/v1/users/{uid}` |
| Analytics | GET | `/api/v1/analytics/overview` |
| Auth | POST | `/api/v1/auth/login` |
| Auth | GET | `/api/v1/auth/me` |
| Auth | POST | `/api/v1/auth/refresh` |
| Auth | POST | `/api/v1/auth/register` |
| Calls | GET | `/api/v1/calls` |
| Calls | GET | `/api/v1/calls/active` |
| Calls | POST | `/api/v1/calls/simulate/inbound` |
| Calls | POST | `/api/v1/calls/simulate/outbound` |
| Calls | GET | `/api/v1/calls/{cid}` |
| Calls | POST | `/api/v1/calls/{cid}/end` |
| Calls | POST | `/api/v1/calls/{cid}/silence` |
| Calls | POST | `/api/v1/calls/{cid}/turn` |
| Campaign | GET | `/api/v1/campaigns` |
| Campaign | POST | `/api/v1/campaigns` |
| Campaign | POST | `/api/v1/campaigns/{cid}/dispatch` |
| Campaign | POST | `/api/v1/campaigns/{cid}/duplicate` |
| Campaign | GET | `/api/v1/campaigns/{cid}/leads` |
| Campaign | POST | `/api/v1/campaigns/{cid}/leads` |
| Campaign | DELETE | `/api/v1/campaigns/{cid}/leads/{lead_id}` |
| Campaign | GET | `/api/v1/campaigns/{cid}/progress` |
| Campaign | POST | `/api/v1/campaigns/{cid}/{action}` |
| Campaign | DELETE | `/api/v1/campaigns/{id_}` |
| Campaign | GET | `/api/v1/campaigns/{id_}` |
| Campaign | PATCH | `/api/v1/campaigns/{id_}` |
| Customer | GET | `/api/v1/customers` |
| Customer | POST | `/api/v1/customers` |
| Customer | DELETE | `/api/v1/customers/{id_}` |
| Customer | GET | `/api/v1/customers/{id_}` |
| Customer | PATCH | `/api/v1/customers/{id_}` |
| Follow-up | GET | `/api/v1/followups` |
| Follow-up | POST | `/api/v1/followups` |
| Follow-up | DELETE | `/api/v1/followups/{id_}` |
| Follow-up | GET | `/api/v1/followups/{id_}` |
| Follow-up | PATCH | `/api/v1/followups/{id_}` |
| Inbound number | GET | `/api/v1/inbound-numbers` |
| Inbound number | POST | `/api/v1/inbound-numbers` |
| Inbound number | DELETE | `/api/v1/inbound-numbers/{id_}` |
| Inbound number | GET | `/api/v1/inbound-numbers/{id_}` |
| Inbound number | PATCH | `/api/v1/inbound-numbers/{id_}` |
| Inquiry | GET | `/api/v1/inquiries` |
| Inquiry | POST | `/api/v1/inquiries` |
| Inquiry | DELETE | `/api/v1/inquiries/{id_}` |
| Inquiry | GET | `/api/v1/inquiries/{id_}` |
| Inquiry | PATCH | `/api/v1/inquiries/{id_}` |
| Knowledge base | GET | `/api/v1/kb/documents` |
| Knowledge base | POST | `/api/v1/kb/documents` |
| Knowledge base | DELETE | `/api/v1/kb/documents/{did}` |
| Knowledge base | GET | `/api/v1/kb/documents/{did}/chunks` |
| Knowledge base | POST | `/api/v1/kb/documents/{did}/reindex` |
| Knowledge base | POST | `/api/v1/kb/search` |
| Lead | GET | `/api/v1/leads` |
| Lead | POST | `/api/v1/leads` |
| Lead | POST | `/api/v1/leads/import` |
| Lead | DELETE | `/api/v1/leads/{id_}` |
| Lead | GET | `/api/v1/leads/{id_}` |
| Lead | PATCH | `/api/v1/leads/{id_}` |
| Product | GET | `/api/v1/products` |
| Product | POST | `/api/v1/products` |
| Product | DELETE | `/api/v1/products/{id_}` |
| Product | GET | `/api/v1/products/{id_}` |
| Product | PATCH | `/api/v1/products/{id_}` |
| Product category | GET | `/api/v1/product-categories` |
| Product category | POST | `/api/v1/product-categories` |
| Product category | DELETE | `/api/v1/product-categories/{id_}` |
| Product category | GET | `/api/v1/product-categories/{id_}` |
| Product category | PATCH | `/api/v1/product-categories/{id_}` |
| Sales representative | GET | `/api/v1/sales-reps` |
| Sales representative | POST | `/api/v1/sales-reps` |
| Sales representative | DELETE | `/api/v1/sales-reps/{id_}` |
| Sales representative | GET | `/api/v1/sales-reps/{id_}` |
| Sales representative | PATCH | `/api/v1/sales-reps/{id_}` |
| Support case | GET | `/api/v1/support-cases` |
| Support case | POST | `/api/v1/support-cases` |
| Support case | DELETE | `/api/v1/support-cases/{id_}` |
| Support case | GET | `/api/v1/support-cases/{id_}` |
| Support case | PATCH | `/api/v1/support-cases/{id_}` |
| Suppression entry | GET | `/api/v1/suppression` |
| Suppression entry | POST | `/api/v1/suppression` |
| Suppression entry | DELETE | `/api/v1/suppression/{id_}` |
| Suppression entry | GET | `/api/v1/suppression/{id_}` |
| Suppression entry | PATCH | `/api/v1/suppression/{id_}` |
| Telephony webhooks | POST | `/api/v1/telephony/twilio/gather` |
| Telephony webhooks | POST | `/api/v1/telephony/twilio/status` |
| Telephony webhooks | POST | `/api/v1/telephony/twilio/voice` |
| Voice | GET | `/api/v1/voice/status` |
| Voice | POST | `/api/v1/voice/synthesize` |
| Voice | POST | `/api/v1/voice/transcribe` |

# Architecture decisions

1. **Modular monolith.** One deployable, strict module boundaries. Revisit when telephony media streaming needs separate scaling.
2. **SQLite by default, PostgreSQL by configuration.** Zero setup on an 8 GB laptop. Models use portable types (JSON columns). Alembic runs on both. pgvector is a planned migration of `document_chunks.embedding`; not done.
3. **Rule-based engine first, LLM optional.** A 1.7B CPU model is slow and error-prone. Deterministic, database-grounded replies make price, stock, opt-out and handoff reliable. The LLM only rephrases KB and product text, and a number guard rejects invented figures.
4. **Facts are tools, not prompts.** Price and availability are read from `products` at reply time.
5. **Shared engine, separate workflows.** Inbound and outbound differ only in how a call starts (`start_inbound`, `start_outbound`) and in compliance gates.
6. **Provider interfaces with a factory.** Vendors are added as adapters; business code never imports them.
7. **Simulation is a first-class provider.** Calls it creates are always `is_simulation=true`; real-provider webhooks return 404 until configured.
8. **Tenant isolation in one place.** The generic CRUD factory injects `org_id` and validates foreign keys; custom routes follow the same checks (covered by tests).
9. **Hashed n-gram embeddings.** No model download, works for Urdu script, good enough for small policy documents. Lexical hit is required for a result, which prevents confident nonsense. Replace `rag.embed()` for scale.
10. **JSON state copy.** The engine deep-copies `calls.state` because in-place mutation of a JSON column is invisible to SQLAlchemy (a real bug found by tests).
11. **Tokens in localStorage.** Simple for a console SPA; httpOnly cookies are safer against XSS and are the recommended hardening step (see deployment guide).

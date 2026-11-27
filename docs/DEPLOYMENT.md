# Deployment guide (starting point, not a hardened runbook)

1. **Secrets:** set a random `SECRET_KEY` (32+ chars) and `ENV=production`. The server refuses to start in production with the default key.
2. **Database:** PostgreSQL, `alembic upgrade head`, nightly backups with restore drills. Migrate `document_chunks.embedding` to pgvector before large knowledge bases.
3. **Backend:** `uvicorn app.main:app --workers 2` behind HTTPS (Caddy, Nginx or a platform load balancer). Set `CORS_ORIGINS` to your console origin and `PUBLIC_BASE_URL` to the public API URL.
4. **Frontend:** `npm run build && npm start`, or deploy `frontend/` to a Node host; set `NEXT_PUBLIC_API_URL` at build time.
5. **Scale-out:** the in-memory rate limiter and live-event hub are per process. Move both to Redis before running more than one instance.
6. **Hardening to do:** httpOnly cookie sessions instead of localStorage tokens, refresh-token rotation and revocation, per-route rate limits, malware scanning for uploads, structured logs and metrics (OpenTelemetry/Prometheus), a data-retention job for transcripts, and a Dockerfile/CI pipeline. None of these are implemented in this build.
7. **Seed data:** do not run `seed_demo` in production; delete the demo account.

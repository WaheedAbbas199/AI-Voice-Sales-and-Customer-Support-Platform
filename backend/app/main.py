import asyncio
import jwt
from contextlib import asynccontextmanager
from fastapi import Depends, FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import select, text
from .api import admin, analytics, auth, calls, campaigns, kb, leads_import, resources, telephony_hooks, voice
from .core.config import get_settings
from .core.db import SessionLocal, get_db
from .core.security import decode_token
from .models import Campaign, Organization, User
from .services import calls as calls_svc
from .services.events import hub

API = "/api/v1"


async def scheduler():
    """Dispatches simulated outbound calls for running campaigns. Off by default; enable with SCHEDULER_ENABLED=true."""
    s = get_settings()
    while True:
        await asyncio.sleep(s.scheduler_interval_seconds)
        try:
            with SessionLocal() as db:
                for camp in db.scalars(select(Campaign).where(Campaign.status == "running")):
                    org = db.get(Organization, camp.org_id)
                    calls_svc.dispatch_campaign(db, org, camp, limit=1)
        except Exception:
            pass


@asynccontextmanager
async def lifespan(app: FastAPI):
    task = asyncio.create_task(scheduler()) if get_settings().scheduler_enabled else None
    yield
    if task:
        task.cancel()


def create_app() -> FastAPI:
    s = get_settings()
    if s.env == "production" and (s.secret_key.startswith("change-me") or len(s.secret_key) < 32):
        raise RuntimeError("Refusing to start in production with the default or a short SECRET_KEY. Set a random 32+ character value.")
    app = FastAPI(title=f"{s.app_name} API", version="1.0.0", lifespan=lifespan,
                  description="AI Voice Sales & Customer Support Platform with built-in CRM. Calls via the simulation provider are labelled as simulations.")
    app.add_middleware(CORSMiddleware, allow_origins=[o.strip() for o in s.cors_origins.split(",") if o.strip()],
                       allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
    for r in (auth.router, resources.router, leads_import.router, campaigns.router, calls.router, voice.router, kb.router,
              analytics.router, admin.router, telephony_hooks.router):
        app.include_router(r, prefix=API)

    @app.get("/health")
    def health():
        return {"status": "ok"}

    @app.get("/ready")
    def ready(db=Depends(get_db)):
        try:
            db.execute(text("SELECT 1"))
            return {"status": "ready"}
        except Exception:
            return JSONResponse({"status": "database unavailable"}, status_code=503)

    @app.websocket("/ws/live")
    async def live(ws: WebSocket, token: str):
        try:
            data = decode_token(token, "access")
        except jwt.PyJWTError:
            await ws.close(code=4401); return
        await ws.accept()
        q = hub.subscribe(data["org"])
        try:
            while True:
                await ws.send_json(await q.get())
        except WebSocketDisconnect:
            pass
        finally:
            hub.unsubscribe(data["org"], q)

    return app


app = create_app()

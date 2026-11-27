from fastapi import APIRouter, Depends, HTTPException, Query, Request
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session
from ..core.db import get_db
from ..core.deps import RANK, audit, current_org, current_user, require
from ..core.security import encrypt_secret, hash_password
from ..models import AuditLog, Notification, Organization, ProviderConfig, User
from .crud import to_dict

router = APIRouter(tags=["Admin"])
ROLES = list(RANK)


def _user(u: User):
    return {"id": u.id, "email": u.email, "full_name": u.full_name, "role": u.role, "is_active": u.is_active,
            "created_at": u.created_at.isoformat()}


class UserIn(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=2)
    password: str = Field(min_length=8)
    role: str = "agent"


class UserPatch(BaseModel):
    full_name: str | None = None
    role: str | None = None
    is_active: bool | None = None
    password: str | None = Field(None, min_length=8)


@router.get("/users")
def users(db: Session = Depends(get_db), user: User = Depends(require("admin"))):
    return {"items": [_user(u) for u in db.scalars(select(User).where(User.org_id == user.org_id).order_by(User.id))]}


@router.post("/users", status_code=201)
def create_user(body: UserIn, request: Request, db: Session = Depends(get_db), user: User = Depends(require("admin"))):
    if body.role not in ROLES or (body.role == "owner" and user.role != "owner"):
        raise HTTPException(422, "Choose a valid role.")
    if RANK[body.role] > RANK[user.role]:
        raise HTTPException(403, "You can't grant a role higher than your own.")
    if db.scalar(select(User.id).where(User.email == body.email.lower())):
        raise HTTPException(409, "An account with this email already exists.")
    u = User(org_id=user.org_id, email=body.email.lower(), full_name=body.full_name, password_hash=hash_password(body.password), role=body.role)
    db.add(u); db.flush(); audit(db, user, "user.create", "User", u.id, {"role": u.role}, request); db.commit()
    return _user(u)


@router.patch("/users/{uid}")
def patch_user(uid: int, body: UserPatch, request: Request, db: Session = Depends(get_db), user: User = Depends(require("admin"))):
    u = db.get(User, uid)
    if not u or u.org_id != user.org_id:
        raise HTTPException(404, "User not found.")
    if RANK[u.role] > RANK[user.role]:
        raise HTTPException(403, "You can't change a user with a higher role.")
    if body.role is not None:
        if body.role not in ROLES or RANK[body.role] > RANK[user.role]:
            raise HTTPException(403, "You can't grant that role.")
        if u.role == "owner" and body.role != "owner" and db.scalar(select(func.count()).select_from(User).where(User.org_id == user.org_id, User.role == "owner")) <= 1:
            raise HTTPException(409, "An organization needs at least one owner.")
        u.role = body.role
    if body.full_name:
        u.full_name = body.full_name
    if body.is_active is not None:
        if u.id == user.id and not body.is_active:
            raise HTTPException(409, "You can't deactivate your own account.")
        u.is_active = body.is_active
    if body.password:
        u.password_hash = hash_password(body.password)
    audit(db, user, "user.update", "User", uid, body.model_dump(exclude={"password"}, exclude_none=True), request); db.commit()
    return _user(u)


@router.get("/audit-logs")
def audit_logs(page: int = Query(1, ge=1), page_size: int = Query(50, ge=1, le=200), action: str | None = None,
               db: Session = Depends(get_db), user: User = Depends(require("admin"))):
    stmt = select(AuditLog).where(AuditLog.org_id == user.org_id)
    if action:
        stmt = stmt.where(AuditLog.action.ilike(f"%{action}%"))
    total = db.scalar(select(func.count()).select_from(stmt.subquery()))
    rows = db.scalars(stmt.order_by(AuditLog.id.desc()).offset((page - 1) * page_size).limit(page_size))
    return {"items": [to_dict(a) for a in rows], "total": total}


class OrgPatch(BaseModel):
    name: str | None = None
    timezone: str | None = None
    calling_start: int | None = Field(None, ge=0, le=23)
    calling_end: int | None = Field(None, ge=1, le=24)
    business_description: str | None = None


@router.get("/organization")
def org_get(org: Organization = Depends(current_org), user: User = Depends(require("viewer"))):
    return to_dict(org)


@router.patch("/organization")
def org_patch(body: OrgPatch, request: Request, db: Session = Depends(get_db), org: Organization = Depends(current_org), user: User = Depends(require("admin"))):
    if body.timezone:
        from zoneinfo import ZoneInfo
        try:
            ZoneInfo(body.timezone)
        except Exception:
            raise HTTPException(422, "Unknown timezone. Use a name like Asia/Karachi.")
    for k, v in body.model_dump(exclude_none=True).items():
        setattr(org, k, v)
    audit(db, user, "organization.update", "Organization", org.id, body.model_dump(exclude_none=True), request); db.commit()
    return to_dict(org)


KINDS = {"llm": ["rule_based", "ollama", "openai", "gemini", "anthropic"], "stt": ["null", "faster_whisper", "deepgram"],
         "tts": ["null", "piper", "elevenlabs", "openai"], "telephony": ["simulation", "twilio", "sip"]}


class ProviderIn(BaseModel):
    provider: str
    settings: dict = {}
    secret: str | None = None
    enabled: bool = True


@router.get("/providers")
def providers(db: Session = Depends(get_db), user: User = Depends(require("admin"))):
    saved = {p.kind: p for p in db.scalars(select(ProviderConfig).where(ProviderConfig.org_id == user.org_id))}
    return {"kinds": KINDS, "items": [{"kind": k, "provider": p.provider, "settings": p.settings, "enabled": p.enabled,
                                       "has_secret": bool(p.secret_encrypted)} for k, p in saved.items()]}


@router.put("/providers/{kind}")
def put_provider(kind: str, body: ProviderIn, request: Request, db: Session = Depends(get_db), user: User = Depends(require("admin"))):
    if kind not in KINDS or body.provider not in KINDS[kind]:
        raise HTTPException(422, "Unknown provider.")
    p = db.scalar(select(ProviderConfig).where(ProviderConfig.org_id == user.org_id, ProviderConfig.kind == kind))
    if not p:
        p = ProviderConfig(org_id=user.org_id, kind=kind, provider=body.provider); db.add(p)
    p.provider, p.settings, p.enabled = body.provider, body.settings, body.enabled
    if body.secret:
        p.secret_encrypted = encrypt_secret(body.secret)  # never returned to the browser
    audit(db, user, "provider.update", "ProviderConfig", kind, {"provider": body.provider}, request); db.commit()
    return {"kind": kind, "provider": p.provider, "enabled": p.enabled, "has_secret": bool(p.secret_encrypted)}


@router.get("/notifications")
def notifications(unread: bool = False, db: Session = Depends(get_db), user: User = Depends(require("viewer"))):
    stmt = select(Notification).where(Notification.org_id == user.org_id)
    if unread:
        stmt = stmt.where(Notification.read == False)  # noqa: E712
    return {"items": [to_dict(n) for n in db.scalars(stmt.order_by(Notification.id.desc()).limit(100))]}


@router.post("/notifications/read-all")
def read_all(db: Session = Depends(get_db), user: User = Depends(require("viewer"))):
    for n in db.scalars(select(Notification).where(Notification.org_id == user.org_id, Notification.read == False)):  # noqa: E712
        n.read = True
    db.commit()
    return {"ok": True}


@router.post("/notifications/{nid}/read")
def read_one(nid: int, db: Session = Depends(get_db), user: User = Depends(require("viewer"))):
    n = db.get(Notification, nid)
    if not n or n.org_id != user.org_id:
        raise HTTPException(404, "Notification not found.")
    n.read = True; db.commit()
    return to_dict(n)

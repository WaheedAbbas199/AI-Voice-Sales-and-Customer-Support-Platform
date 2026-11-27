from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import or_, select, func
from sqlalchemy.orm import Session
from ..core.db import get_db
from ..core.deps import current_org, require
from ..models import Call, Customer, Lead, Organization, User, ConversationMessage
from ..services import calls as svc
from .crud import to_dict

router = APIRouter(prefix="/calls", tags=["Calls"])


def _call(db, user, cid) -> Call:
    c = db.get(Call, cid)
    if not c or c.org_id != user.org_id:
        raise HTTPException(404, "Call not found.")
    return c


def _brief(db: Session, c: Call) -> dict:
    d = to_dict(c)
    cust = db.get(Customer, c.customer_id) if c.customer_id else None
    lead = db.get(Lead, c.lead_id) if c.lead_id else None
    d["party_name"] = (cust.full_name if cust else (lead.full_name if lead else "")) or "Unknown caller"
    d["party_number"] = c.from_number if c.direction == "inbound" else c.to_number
    d.pop("state", None)
    return d


@router.get("")
def list_calls(direction: str | None = None, status: str | None = None, outcome: str | None = None, lead_class: str | None = None,
               campaign_id: int | None = None, q: str | None = None, page: int = Query(1, ge=1), page_size: int = Query(25, ge=1, le=200),
               db: Session = Depends(get_db), user: User = Depends(require("viewer"))):
    stmt = select(Call).where(Call.org_id == user.org_id)
    for col, val in ((Call.direction, direction), (Call.status, status), (Call.outcome, outcome), (Call.lead_class, lead_class),
                     (Call.campaign_id, campaign_id)):
        if val not in (None, ""):
            stmt = stmt.where(col == val)
    if q:
        stmt = stmt.where(or_(Call.from_number.ilike(f"%{q}%"), Call.to_number.ilike(f"%{q}%"), Call.summary.ilike(f"%{q}%")))
    total = db.scalar(select(func.count()).select_from(stmt.subquery()))
    rows = db.scalars(stmt.order_by(Call.id.desc()).offset((page - 1) * page_size).limit(page_size))
    return {"items": [_brief(db, c) for c in rows], "total": total, "page": page, "page_size": page_size}


def expire_stale(db: Session, org_id: int) -> int:
    """End calls nobody finished (browser closed, provider never sent a status event) once past their max duration + 60s grace."""
    from datetime import datetime, timezone
    n = 0
    for c in list(db.scalars(select(Call).where(Call.org_id == org_id, Call.status == "in_progress"))):
        started = c.started_at if c.started_at.tzinfo else c.started_at.replace(tzinfo=timezone.utc)
        limit = (c.state or {}).get("max_duration") or 600
        if (datetime.now(timezone.utc) - started).total_seconds() > limit + 60:
            svc.end_call(db, c, outcome="abandoned"); n += 1
    return n


@router.get("/active")
def active(db: Session = Depends(get_db), user: User = Depends(require("viewer"))):
    expire_stale(db, user.org_id)
    rows = db.scalars(select(Call).where(Call.org_id == user.org_id, Call.status == "in_progress").order_by(Call.id.desc()))
    return {"items": [_brief(db, c) for c in rows]}


@router.get("/{cid}")
def detail(cid: int, db: Session = Depends(get_db), user: User = Depends(require("viewer"))):
    c = _call(db, user, cid)
    d = _brief(db, c)
    d["messages"] = [to_dict(m) for m in c.messages]
    d["events"] = [to_dict(e) for e in c.events]
    d["signals"] = (c.state or {}).get("signals", {})
    d["handoff_rep"] = (c.state or {}).get("handoff_rep")
    return d


class SimInbound(BaseModel):
    to_number: str
    from_number: str = Field(min_length=5)
    agent_id: int | None = None


class SimOutbound(BaseModel):
    lead_id: int
    campaign_id: int | None = None
    ignore_calling_hours: bool = False  # simulation only; real campaigns can never bypass hours


class Turn(BaseModel):
    text: str = ""
    interrupted: bool = False


class EndIn(BaseModel):
    outcome: str | None = None


def _turn_out(res, call: Call):
    return {"reply": res.reply, "intent": res.intent, "language": res.language, "script": res.script, "end_call": res.end_call,
            "handoff": res.handoff, "tools": res.tools, "sources": res.sources, "call_status": call.status, "entities": res.entities}


@router.post("/simulate/inbound", status_code=201)
def sim_inbound(body: SimInbound, db: Session = Depends(get_db), user: User = Depends(require("agent")), org: Organization = Depends(current_org)):
    try:
        call, greeting = svc.start_inbound(db, org, body.to_number, body.from_number, agent_id=body.agent_id)
    except ValueError as e:
        raise HTTPException(422, str(e))
    return {"call": _brief(db, call), "greeting": greeting, "simulation": True}


@router.post("/simulate/outbound", status_code=201)
def sim_outbound(body: SimOutbound, db: Session = Depends(get_db), user: User = Depends(require("agent")), org: Organization = Depends(current_org)):
    from ..models import Campaign
    lead = db.get(Lead, body.lead_id)
    if not lead or lead.org_id != user.org_id:
        raise HTTPException(404, "Lead not found.")
    camp = db.get(Campaign, body.campaign_id) if body.campaign_id else None
    if body.campaign_id and (not camp or camp.org_id != user.org_id):
        raise HTTPException(404, "Campaign not found.")
    try:
        call, greeting = svc.start_outbound(db, org, lead, campaign=camp, enforce_hours=not body.ignore_calling_hours)
    except PermissionError as e:
        raise HTTPException(409, {"blocked": True, "reason": str(e)})
    return {"call": _brief(db, call), "greeting": greeting, "simulation": True}


@router.post("/{cid}/turn")
def turn(cid: int, body: Turn, db: Session = Depends(get_db), user: User = Depends(require("agent"))):
    call = _call(db, user, cid)
    try:
        res = svc.take_turn(db, call, body.text, body.interrupted)
    except ValueError as e:
        raise HTTPException(409, str(e))
    db.refresh(call)
    return _turn_out(res, call)


@router.post("/{cid}/silence")
def silence(cid: int, db: Session = Depends(get_db), user: User = Depends(require("agent"))):
    call = _call(db, user, cid)
    if call.status != "in_progress":
        raise HTTPException(409, "This call has already ended.")
    res = svc.silence(db, call); db.refresh(call)
    return _turn_out(res, call)


@router.post("/{cid}/end")
def end(cid: int, body: EndIn, db: Session = Depends(get_db), user: User = Depends(require("agent"))):
    call = _call(db, user, cid)
    result = svc.end_call(db, call, outcome=body.outcome)
    db.refresh(call)
    return {**result, "call": _brief(db, call)}

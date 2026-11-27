from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.orm import Session
from ..core.db import get_db
from ..core.deps import audit, current_org, require
from ..models import AIAgent, Campaign, CampaignLead, Lead, Organization, Product, User
from ..services import calls as calls_svc
from ..services.compliance import check_lead_callable
from .crud import crud_router, to_dict

FIELDS = ["name", "agent_id", "product_ids", "objective", "script", "language", "voice", "schedule_start", "max_retries",
          "retry_interval_minutes", "enforce_calling_hours"]


def _validate(db, user, data, obj):
    for pid in data.get("product_ids") or []:
        p = db.get(Product, pid)
        if not p or p.org_id != user.org_id:
            raise HTTPException(422, f"Product {pid} does not exist in your organization.")


router = APIRouter()
router.include_router(crud_router(Campaign, "campaigns", "Campaign", FIELDS, required=["name"], search=["name"],
                                  filters=["status"], write="manager", before_save=_validate))
actions = APIRouter(prefix="/campaigns", tags=["Campaign"])


def _get(db, user, cid) -> Campaign:
    c = db.get(Campaign, cid)
    if not c or c.org_id != user.org_id:
        raise HTTPException(404, "Campaign not found.")
    return c


class AddLeads(BaseModel):
    lead_ids: list[int] | None = None
    status: str | None = None


@actions.post("/{cid}/leads")
def add_leads(cid: int, body: AddLeads, db: Session = Depends(get_db), user: User = Depends(require("manager"))):
    c = _get(db, user, cid)
    stmt = select(Lead).where(Lead.org_id == user.org_id)
    if body.lead_ids:
        stmt = stmt.where(Lead.id.in_(body.lead_ids))
    elif body.status:
        stmt = stmt.where(Lead.status == body.status)
    else:
        raise HTTPException(422, "Choose leads by id or by status.")
    have = set(db.scalars(select(CampaignLead.lead_id).where(CampaignLead.campaign_id == cid)))
    added = 0
    for l in db.scalars(stmt):
        if l.id not in have:
            db.add(CampaignLead(org_id=user.org_id, campaign_id=cid, lead_id=l.id)); added += 1
    db.commit()
    return {"added": added}


@actions.delete("/{cid}/leads/{lead_id}", status_code=204)
def remove_lead(cid: int, lead_id: int, db: Session = Depends(get_db), user: User = Depends(require("manager"))):
    _get(db, user, cid)
    cl = db.scalar(select(CampaignLead).where(CampaignLead.campaign_id == cid, CampaignLead.lead_id == lead_id))
    if cl:
        db.delete(cl); db.commit()


@actions.get("/{cid}/leads")
def campaign_leads(cid: int, db: Session = Depends(get_db), user: User = Depends(require("viewer"))):
    _get(db, user, cid)
    rows = db.execute(select(CampaignLead, Lead).join(Lead, Lead.id == CampaignLead.lead_id).where(CampaignLead.campaign_id == cid)).all()
    return {"items": [{**to_dict(cl), "lead": {"id": l.id, "full_name": l.full_name, "phone": l.phone, "status": l.status}} for cl, l in rows]}


@actions.post("/{cid}/duplicate", status_code=201)
def duplicate(cid: int, db: Session = Depends(get_db), user: User = Depends(require("manager"))):
    c = _get(db, user, cid)
    new = Campaign(org_id=c.org_id, name=f"{c.name} (copy)", status="draft", agent_id=c.agent_id, product_ids=list(c.product_ids or []),
                   objective=c.objective, script=c.script, language=c.language, voice=c.voice, max_retries=c.max_retries,
                   retry_interval_minutes=c.retry_interval_minutes, enforce_calling_hours=c.enforce_calling_hours)
    db.add(new); db.commit()
    return to_dict(new)


class Dispatch(BaseModel):
    limit: int = 5
    persona: str | None = None
    ignore_calling_hours_in_simulation: bool = False


@actions.post("/{cid}/dispatch")
def dispatch(cid: int, body: Dispatch, db: Session = Depends(get_db), user: User = Depends(require("manager")),
             org: Organization = Depends(current_org)):
    """Place the next batch of calls. Provider is the simulation unless a real telephony provider is configured and enabled."""
    c = _get(db, user, cid)
    try:
        return calls_svc.dispatch_campaign(db, org, c, max(1, min(body.limit, 25)), body.persona,
                                           enforce_hours=False if body.ignore_calling_hours_in_simulation else None)
    except ValueError as e:
        raise HTTPException(409, str(e))


@actions.get("/{cid}/progress")
def progress(cid: int, db: Session = Depends(get_db), user: User = Depends(require("viewer"))):
    from ..models import Call
    c = _get(db, user, cid)
    by_status = dict(db.execute(select(CampaignLead.status, func.count()).where(CampaignLead.campaign_id == cid).group_by(CampaignLead.status)).all())
    skips = dict(db.execute(select(CampaignLead.skip_reason, func.count()).where(CampaignLead.campaign_id == cid, CampaignLead.status == "skipped").group_by(CampaignLead.skip_reason)).all())
    outcomes = dict(db.execute(select(Call.lead_class, func.count()).where(Call.campaign_id == cid, Call.lead_class != "").group_by(Call.lead_class)).all())
    call_outcomes = dict(db.execute(select(Call.outcome, func.count()).where(Call.campaign_id == cid).group_by(Call.outcome)).all())
    total = sum(by_status.values())
    done = by_status.get("done", 0) + by_status.get("failed", 0) + by_status.get("skipped", 0)
    return {"campaign": to_dict(c), "total": total, "by_status": by_status, "skipped_reasons": skips, "lead_classes": outcomes,
            "call_outcomes": call_outcomes, "percent_complete": round(100 * done / total) if total else 0}
TRANSITIONS = {"start": ({"draft", "scheduled", "stopped"}, "running"), "pause": ({"running"}, "paused"),
               "resume": ({"paused"}, "running"), "stop": ({"running", "paused", "scheduled"}, "stopped")}


@actions.post("/{cid}/{action}")
def transition(cid: int, action: str, request: Request, db: Session = Depends(get_db), user: User = Depends(require("manager")),
               org: Organization = Depends(current_org)):
    if action not in TRANSITIONS:
        raise HTTPException(404, "Unknown action.")
    c = _get(db, user, cid)
    allowed, target = TRANSITIONS[action]
    if c.status not in allowed:
        raise HTTPException(409, f"A {c.status} campaign can't be {action}ed.")
    if action == "start":
        n = db.scalar(select(func.count()).select_from(CampaignLead).where(CampaignLead.campaign_id == cid))
        if not n:
            raise HTTPException(422, "Add at least one lead before starting.")
        if not c.agent_id:
            raise HTTPException(422, "Choose an AI agent before starting.")
    c.status = target
    audit(db, user, f"campaign.{action}", "Campaign", cid, request=request)
    db.commit()
    return to_dict(c)


router.include_router(actions)

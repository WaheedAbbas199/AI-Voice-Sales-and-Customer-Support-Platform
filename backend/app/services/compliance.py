"""Outbound-call gatekeeping: consent, suppression, calling hours, retries, duplicates."""
from datetime import datetime, timezone
from zoneinfo import ZoneInfo
from sqlalchemy import select
from sqlalchemy.orm import Session
from ..models import Customer, Lead, Organization, SuppressionEntry, CampaignLead, Call


def aware(dt: datetime | None) -> datetime | None:
    """SQLite returns naive datetimes; PostgreSQL returns aware ones. Normalise to UTC-aware."""
    if dt is not None and dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


def normalize_phone(p: str) -> str:
    p = (p or "").strip()
    keep = "".join(ch for ch in p if ch.isdigit() or ch == "+")
    if keep.startswith("00"):
        keep = "+" + keep[2:]
    if keep.startswith("03") and len(keep) == 11:   # PK mobile local format
        keep = "+92" + keep[1:]
    return keep


def in_calling_hours(org: Organization, at: datetime | None = None) -> bool:
    at = at or datetime.now(timezone.utc)
    local = at.astimezone(ZoneInfo(org.timezone or "Asia/Karachi"))
    return org.calling_start <= local.hour < org.calling_end


def is_suppressed(db: Session, org_id: int, phone: str) -> bool:
    return db.scalar(select(SuppressionEntry.id).where(SuppressionEntry.org_id == org_id,
                                                        SuppressionEntry.phone == normalize_phone(phone))) is not None


def add_suppression(db: Session, org_id: int, phone: str, reason="opt_out", source="ai_call") -> None:
    phone = normalize_phone(phone)
    if phone and not is_suppressed(db, org_id, phone):
        db.add(SuppressionEntry(org_id=org_id, phone=phone, reason=reason, source=source))
    for c in db.scalars(select(Customer).where(Customer.org_id == org_id, Customer.phone == phone)):
        c.do_not_call = True; c.consent_status = "denied"
    for l in db.scalars(select(Lead).where(Lead.org_id == org_id, Lead.phone == phone)):
        l.status = "not_interested"; l.consent_status = "denied"


def check_lead_callable(db: Session, org: Organization, lead: Lead, cl: CampaignLead | None = None,
                        enforce_hours: bool = True, max_retries: int = 2, now: datetime | None = None) -> tuple[bool, str]:
    """Return (allowed, reason). Reason is stored on the campaign lead when skipped."""
    now = now or datetime.now(timezone.utc)
    if not lead.phone:
        return False, "no_phone"
    if is_suppressed(db, org.id, lead.phone):
        return False, "suppressed"
    if lead.consent_status == "denied":
        return False, "consent_denied"
    if lead.status in ("invalid", "not_interested"):
        return False, f"lead_{lead.status}"
    if lead.customer_id:
        cust = db.get(Customer, lead.customer_id)
        if cust and (cust.do_not_call or cust.consent_status == "denied"):
            return False, "customer_do_not_call"
    if enforce_hours and not in_calling_hours(org, now):
        return False, "outside_calling_hours"
    if cl is not None:
        if cl.attempts > max_retries:
            return False, "max_retries_reached"
        if cl.next_attempt_at and aware(cl.next_attempt_at) > now:
            return False, "retry_not_due"
        active = db.scalar(select(Call.id).where(Call.org_id == org.id, Call.lead_id == lead.id,
                                                  Call.status == "in_progress"))
        if active:
            return False, "duplicate_active_call"
    return True, "ok"

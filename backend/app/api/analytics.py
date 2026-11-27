from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session
from ..core.db import get_db
from ..core.deps import require
from ..models import (Call, Campaign, Customer, FollowUp, Inquiry, Lead, Notification, Product, SupportCase, User, AuditLog)

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("/overview")
def overview(days: int = Query(14, ge=1, le=90), db: Session = Depends(get_db), user: User = Depends(require("viewer"))):
    org = user.org_id
    since = datetime.now(timezone.utc) - timedelta(days=days)
    calls = list(db.scalars(select(Call).where(Call.org_id == org, Call.started_at >= since)))
    series: dict[str, dict] = {}
    for i in range(days):
        d = (datetime.now(timezone.utc) - timedelta(days=days - 1 - i)).date().isoformat()
        series[d] = {"date": d, "inbound": 0, "outbound": 0}
    for c in calls:
        d = c.started_at.date().isoformat()
        if d in series:
            series[d][c.direction] += 1
    answered = [c for c in calls if c.status != "missed"]
    durations = [c.duration_seconds for c in answered if c.duration_seconds]
    classes: dict[str, int] = {}
    outcomes: dict[str, int] = {}
    for c in calls:
        if c.lead_class:
            classes[c.lead_class] = classes.get(c.lead_class, 0) + 1
        if c.outcome:
            outcomes[c.outcome] = outcomes.get(c.outcome, 0) + 1
    handoffs = sum(1 for c in calls if c.handoff_requested)
    guard_hits = sum((c.state or {}).get("guard_hits", 0) for c in calls)
    pipeline = dict(db.execute(select(Lead.status, func.count()).where(Lead.org_id == org).group_by(Lead.status)).all())
    top_products: dict[int, int] = {}
    for c in calls:
        for pid in set((c.state or {}).get("products", [])):
            top_products[pid] = top_products.get(pid, 0) + 1
    names = {p.id: p.name for p in db.scalars(select(Product).where(Product.org_id == org))}
    camps = []
    for camp in db.scalars(select(Campaign).where(Campaign.org_id == org).order_by(Campaign.id.desc()).limit(6)):
        cc = list(db.scalars(select(Call).where(Call.campaign_id == camp.id)))
        camps.append({"id": camp.id, "name": camp.name, "status": camp.status, "calls": len(cc),
                      "hot": sum(1 for c in cc if c.lead_class == "hot"), "warm": sum(1 for c in cc if c.lead_class == "warm")})
    count = lambda m, *w: db.scalar(select(func.count()).select_from(m).where(m.org_id == org, *w))  # noqa: E731
    return {
        "period_days": days,
        "totals": {"calls": len(calls), "inbound": sum(1 for c in calls if c.direction == "inbound"),
                   "outbound": sum(1 for c in calls if c.direction == "outbound"), "answered": len(answered),
                   "missed": sum(1 for c in calls if c.status == "missed"),
                   "avg_duration_seconds": round(sum(durations) / len(durations)) if durations else 0,
                   "handoff_rate": round(100 * handoffs / len(calls)) if calls else 0,
                   "hot_leads": classes.get("hot", 0), "simulated_calls": sum(1 for c in calls if c.is_simulation),
                   "hallucination_guard_hits": guard_hits},
        "series": list(series.values()), "lead_classes": classes, "outcomes": outcomes, "pipeline": pipeline,
        "top_products": [{"name": names.get(pid, f"#{pid}"), "mentions": n} for pid, n in sorted(top_products.items(), key=lambda x: -x[1])[:5]],
        "campaigns": camps,
        "crm": {"customers": count(Customer), "leads": count(Lead), "products": count(Product),
                "open_followups": count(FollowUp, FollowUp.status == "open"), "open_cases": count(SupportCase, SupportCase.status.in_(("open", "in_progress"))),
                "open_inquiries": count(Inquiry, Inquiry.status == "open"), "unread_notifications": count(Notification, Notification.read == False)},  # noqa: E712
    }

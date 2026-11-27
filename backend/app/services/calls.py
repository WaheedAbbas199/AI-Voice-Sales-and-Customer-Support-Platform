"""Call lifecycle. Telephony-agnostic: the same functions serve simulated, Twilio, or future providers."""
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo
from sqlalchemy import select, func
from sqlalchemy.orm import Session
from ..models import (AIAgent, Call, CallEvent, Campaign, CampaignLead, Customer, InboundNumber, Lead, Organization,
                      Product, Notification, now)
from ..providers.factory import get_llm
from .compliance import check_lead_callable, normalize_phone
from .conversation_engine import ConversationEngine, TurnResult
from .events import hub


def _emit(call: Call, type_: str, db: Session, data: dict | None = None):
    db.add(CallEvent(org_id=call.org_id, call_id=call.id, type=type_, data=data or {}))
    hub.publish(call.org_id, {"type": type_, "call_id": call.id, "direction": call.direction, "status": call.status,
                              "at": datetime.now(timezone.utc).isoformat(), **(data or {})})


def _default_agent(db: Session, org_id: int, direction: str) -> AIAgent | None:
    flag = AIAgent.allow_inbound if direction == "inbound" else AIAgent.allow_outbound
    return db.scalars(select(AIAgent).where(AIAgent.org_id == org_id, AIAgent.active == True, flag == True)  # noqa: E712
                      .order_by(AIAgent.id)).first()


def engine_for(db: Session, call: Call) -> ConversationEngine:
    org = db.get(Organization, call.org_id)
    agent = db.get(AIAgent, call.agent_id) if call.agent_id else None
    return ConversationEngine(db, org, agent, call, get_llm())


def match_customer(db: Session, org_id: int, phone: str) -> Customer | None:
    p = normalize_phone(phone)
    if not p:
        return None
    for c in db.scalars(select(Customer).where(Customer.org_id == org_id)):
        if normalize_phone(c.phone) == p or p in [normalize_phone(x) for x in (c.extra_phones or [])]:
            return c
    return None


def start_inbound(db: Session, org: Organization, to_number: str, from_number: str, *, simulation=True,
                  provider="simulation", provider_call_id="", agent_id: int | None = None) -> tuple[Call, str]:
    num = db.scalar(select(InboundNumber).where(InboundNumber.org_id == org.id,
                                                InboundNumber.phone_number == normalize_phone(to_number)))
    if num is None:
        raise ValueError("This number is not configured for inbound calls in your organization.")
    if not num.enabled:
        raise ValueError("Inbound AI calls are disabled for this number.")
    agent = db.get(AIAgent, agent_id or num.agent_id) if (agent_id or num.agent_id) else _default_agent(db, org.id, "inbound")
    cust = match_customer(db, org.id, from_number)
    lead = db.scalar(select(Lead).where(Lead.org_id == org.id, Lead.phone == normalize_phone(from_number)))
    call = Call(org_id=org.id, direction="inbound", is_simulation=simulation, provider=provider, provider_call_id=provider_call_id,
                from_number=normalize_phone(from_number), to_number=normalize_phone(to_number), customer_id=cust.id if cust else None,
                lead_id=lead.id if lead else None, agent_id=agent.id if agent else None, answered_at=now(),
                language=(cust.language if cust and cust.language in ("ur", "en") else "en"),
                state={"handoff_enabled": num.handoff_enabled, "inbound_number_id": num.id,
                       "known_caller": bool(cust), "max_duration": num.max_duration_seconds})
    db.add(call); db.flush()
    eng = ConversationEngine(db, org, agent, call, get_llm())
    greet = num.greeting.format(biz=org.name, agent=agent.name if agent else "Assistant") if num.greeting and "{" in num.greeting else (num.greeting or "")
    if agent and greet:
        agent_greeting = agent.greeting; agent.greeting = greet
        text = eng.greeting(cust.full_name if cust else ""); agent.greeting = agent_greeting
    else:
        text = eng.greeting(cust.full_name if cust else "")
    local = datetime.now(timezone.utc).astimezone(ZoneInfo(org.timezone or "Asia/Karachi"))
    if not (num.business_hours_start <= local.hour < num.business_hours_end):
        after = num.after_hours_message or None
        from .conversation_engine import pick
        extra = after or pick("after_hours", eng.state["script"])
        text = f"{text} {extra}"
        call.state = {**call.state, "after_hours": True}
    _emit(call, "call.started", db, {"caller": call.from_number, "known": bool(cust), "simulation": simulation})
    db.commit()
    return call, text


def start_outbound(db: Session, org: Organization, lead: Lead, *, campaign: Campaign | None = None, agent: AIAgent | None = None,
                   cl: CampaignLead | None = None, simulation=True, provider="simulation", enforce_hours=True,
                   provider_call_id="") -> tuple[Call | None, str]:
    ok, reason = check_lead_callable(db, org, lead, cl, enforce_hours, campaign.max_retries if campaign else 2)
    if not ok:
        raise PermissionError(reason)
    agent = agent or (db.get(AIAgent, campaign.agent_id) if campaign and campaign.agent_id else None) or _default_agent(db, org.id, "outbound")
    call = Call(org_id=org.id, direction="outbound", is_simulation=simulation, provider=provider, provider_call_id=provider_call_id,
                from_number="", to_number=lead.phone, customer_id=lead.customer_id, lead_id=lead.id,
                campaign_id=campaign.id if campaign else None, agent_id=agent.id if agent else None, answered_at=now(),
                language=lead.language if lead.language in ("ur", "en") else "en", state={"handoff_enabled": True})
    db.add(call); db.flush()
    eng = ConversationEngine(db, org, agent, call, get_llm())
    if campaign and campaign.language in ("ur", "en"):
        eng.state["script"] = campaign.language
    if campaign and campaign.script.strip() and not (agent and agent.greeting):
        pass
    text = eng.greeting(lead.full_name.split(" ")[0] if lead.full_name else "")
    if lead.status == "new":
        lead.status = "contacted"
    _emit(call, "call.started", db, {"callee": lead.phone, "simulation": simulation, "campaign_id": campaign.id if campaign else None})
    db.commit()
    return call, text


def take_turn(db: Session, call: Call, text: str, interrupted=False) -> TurnResult:
    if call.status not in ("in_progress",):
        raise ValueError("This call has already ended.")
    res = engine_for(db, call).handle_turn(text, interrupted)
    _emit(call, "call.turn", db, {"intent": res.intent, "reply": res.reply[:200], "handoff": res.handoff})
    db.commit()
    if res.end_call:
        end_call(db, call, status="handoff" if res.handoff else "completed")
    return res


def silence(db: Session, call: Call) -> TurnResult:
    res = engine_for(db, call).handle_silence()
    db.commit()
    if res.end_call:
        end_call(db, call, status="completed", outcome="no_response")
    return res


def end_call(db: Session, call: Call, status="completed", outcome: str | None = None, duration: int | None = None) -> dict:
    if call.ended_at is not None:
        return {"lead_class": call.lead_class, "summary": call.summary, "outcome": call.outcome}
    eng = engine_for(db, call)
    # unknown inbound caller who showed buying interest becomes a lead
    sig_score = eng.state["signals"]["score"]
    if call.direction == "inbound" and call.lead_id is None and sig_score >= 30 and call.from_number:
        name = db.get(Customer, call.customer_id).full_name if call.customer_id else "Unknown caller"
        lead = Lead(org_id=call.org_id, customer_id=call.customer_id, full_name=name, phone=call.from_number, source="inbound_call",
                    language=call.language, consent_status="granted")
        db.add(lead); db.flush(); call.lead_id = lead.id
    result = eng.finalize(outcome)
    call.status = status if status != "completed" or call.status != "handoff" else "handoff"
    call.ended_at = now()
    started = call.started_at if call.started_at.tzinfo else call.started_at.replace(tzinfo=timezone.utc)
    call.duration_seconds = duration if duration is not None else int((call.ended_at - started).total_seconds())
    _emit(call, "call.ended", db, {"outcome": call.outcome, "lead_class": call.lead_class})
    if call.lead_class == "hot":
        db.add(Notification(org_id=call.org_id, kind="hot_lead", title="Hot lead from an AI call", body=call.summary[:200], link=f"/calls/{call.id}"))
    db.commit()
    return result


# ---------- outbound campaign simulation ----------
PERSONAS = ["interested", "price_objection", "not_interested", "callback", "urdu_curious", "no_answer", "opt_out"]


def persona_script(persona: str, product_name: str) -> list[str]:
    p = product_name or "your product"
    return {
        "interested": ["Yes I have a minute", f"What is the price of {p}?", f"Is {p} available?", f"I want to buy {p}, my name is Ayesha Khan and my email is ayesha@example.com"],
        "price_objection": ["Sure go ahead", f"How much is {p}?", "That is too expensive for me", "My budget is 40000 rupees"],
        "not_interested": ["Not interested, thank you"],
        "callback": ["I am busy right now, call me tomorrow"],
        "urdu_curious": ["ji haan boliye", f"{p} ki qeemat kya hai", f"mujhe {p} chahiye abhi"],
        "opt_out": ["Please do not call me again"],
        "no_answer": [],
    }.get(persona, [])


def run_simulated_outbound(db: Session, org: Organization, campaign: Campaign, cl: CampaignLead, persona: str | None = None,
                           enforce_hours: bool | None = None) -> dict:
    lead = db.get(Lead, cl.lead_id)
    enforce = campaign.enforce_calling_hours if enforce_hours is None else enforce_hours
    try:
        ok, reason = check_lead_callable(db, org, lead, cl, enforce, campaign.max_retries)
        if not ok:
            raise PermissionError(reason)
    except PermissionError as e:
        reason = str(e)
        if reason in ("outside_calling_hours", "retry_not_due", "duplicate_active_call"):
            return {"lead_id": lead.id, "status": "deferred", "reason": reason}
        cl.status, cl.skip_reason = "skipped", reason
        db.commit()
        return {"lead_id": lead.id, "status": "skipped", "reason": reason}
    persona = persona or PERSONAS[lead.id % len(PERSONAS)]
    prod_name = ""
    if campaign.product_ids:
        pr = db.get(Product, campaign.product_ids[0])
        prod_name = pr.name if pr else ""
    call, _ = start_outbound(db, org, lead, campaign=campaign, cl=cl, enforce_hours=enforce)
    cl.attempts += 1  # counted only once the call was actually placed
    if persona == "no_answer":
        call.status, call.outcome, call.ended_at = "missed", "no_answer", now()
        cl.status = "retry" if cl.attempts <= campaign.max_retries else "failed"
        cl.next_attempt_at = now() + timedelta(minutes=campaign.retry_interval_minutes)
        cl.last_outcome = "no_answer"
        _emit(call, "call.ended", db, {"outcome": "no_answer"})
        db.commit()
        return {"lead_id": lead.id, "call_id": call.id, "status": "no_answer", "persona": persona}
    for line in persona_script(persona, prod_name):
        res = take_turn(db, call, line)
        if res.end_call:
            break
    db.refresh(call)
    if call.ended_at is None:
        end_call(db, call, duration=40 + 12 * len(persona_script(persona, prod_name)))
    else:
        call.duration_seconds = 25 + 11 * (call.state or {}).get("turns", 1)
    cl.status, cl.last_outcome = "done", call.outcome
    db.commit()
    return {"lead_id": lead.id, "call_id": call.id, "status": "completed", "persona": persona, "outcome": call.outcome, "lead_class": call.lead_class}


def dispatch_campaign(db: Session, org: Organization, campaign: Campaign, limit: int = 5, persona: str | None = None,
                      enforce_hours: bool | None = None) -> dict:
    if campaign.status != "running":
        raise ValueError("Start the campaign before dispatching calls.")
    rows = list(db.scalars(select(CampaignLead).where(CampaignLead.campaign_id == campaign.id,
                                                       CampaignLead.status.in_(("pending", "retry"))).order_by(CampaignLead.id)))
    results = []
    for cl in rows:
        if len([r for r in results if r["status"] != "deferred" and r["status"] != "skipped"]) >= limit:
            break
        results.append(run_simulated_outbound(db, org, campaign, cl, persona, enforce_hours))
    remaining = db.scalar(select(func.count()).select_from(CampaignLead).where(CampaignLead.campaign_id == campaign.id,
                                                                             CampaignLead.status.in_(("pending", "retry", "calling"))))
    if remaining == 0:
        campaign.status = "completed"
        db.commit()
    return {"results": results, "remaining": remaining, "campaign_status": campaign.status}

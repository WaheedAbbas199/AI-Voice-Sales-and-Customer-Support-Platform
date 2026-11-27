"""Provider webhooks (Twilio shape). Active only when TELEPHONY_PROVIDER=twilio with credentials.
Speech recognition here uses the provider's <Gather input="speech">; the shared Conversation Engine does the thinking."""
from xml.sax.saxutils import escape
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy import select
from sqlalchemy.orm import Session
from ..core.config import get_settings
from ..core.db import get_db
from ..models import Call, InboundNumber, Organization
from ..providers.factory import get_telephony
from ..services import calls as svc
from ..services.compliance import normalize_phone

router = APIRouter(prefix="/telephony/twilio", tags=["Telephony webhooks"])


def _twiml(body: str) -> Response:
    return Response(f'<?xml version="1.0" encoding="UTF-8"?><Response>{body}</Response>', media_type="application/xml")


def _say(text: str, lang: str) -> str:
    return f'<Say language="{"ur-PK" if lang == "ur" else "en-US"}">{escape(text)}</Say>'


def _gather(lang: str) -> str:
    s = get_settings()
    return (f'<Gather input="speech" language="{"ur-PK" if lang == "ur" else "en-US"}" speechTimeout="auto" '
            f'action="{s.public_base_url}/api/v1/telephony/twilio/gather" method="POST"/>')


async def _verified(request: Request) -> dict:
    prov = get_telephony()
    if prov.is_simulation:
        raise HTTPException(404, "Telephony provider is not configured.")
    form = dict((await request.form()).items())
    url = f"{get_settings().public_base_url}{request.url.path}"
    if not prov.verify_webhook(url, form, request.headers.get("X-Twilio-Signature", "")):
        raise HTTPException(403, "Invalid webhook signature.")
    return form


@router.post("/voice")
async def voice(request: Request, db: Session = Depends(get_db)):
    form = await _verified(request)
    num = db.scalar(select(InboundNumber).where(InboundNumber.phone_number == normalize_phone(form.get("To", ""))))
    if not num:
        return _twiml('<Say>This number is not in service.</Say><Hangup/>')
    org = db.get(Organization, num.org_id)
    try:
        call, greeting = svc.start_inbound(db, org, form["To"], form.get("From", ""), simulation=False, provider="twilio",
                                           provider_call_id=form.get("CallSid", ""))
    except ValueError:
        return _twiml('<Say>Sorry, we cannot take your call right now.</Say><Hangup/>')
    return _twiml(_say(greeting, call.language) + _gather(call.language))


@router.post("/gather")
async def gather(request: Request, db: Session = Depends(get_db)):
    form = await _verified(request)
    call = db.scalar(select(Call).where(Call.provider_call_id == form.get("CallSid", ""), Call.provider == "twilio"))
    if not call:
        return _twiml("<Hangup/>")
    speech = form.get("SpeechResult", "")
    res = svc.take_turn(db, call, speech) if speech else svc.silence(db, call)
    db.refresh(call)
    if res.handoff and call.state.get("handoff_rep"):
        org_num = db.get(InboundNumber, call.state.get("inbound_number_id"))
        target = org_num.handoff_number if org_num else ""
        return _twiml(_say(res.reply, res.language) + (f"<Dial>{escape(target)}</Dial>" if target else "<Hangup/>"))
    if res.end_call:
        return _twiml(_say(res.reply, res.language) + "<Hangup/>")
    return _twiml(_say(res.reply, res.language) + _gather(res.language))


@router.post("/status")
async def status(request: Request, db: Session = Depends(get_db)):
    form = await _verified(request)
    call = db.scalar(select(Call).where(Call.provider_call_id == form.get("CallSid", ""), Call.provider == "twilio"))
    if call and form.get("CallStatus") in ("completed", "failed", "busy", "no-answer", "canceled") and call.ended_at is None:
        svc.end_call(db, call, status="missed" if form["CallStatus"] in ("no-answer", "busy") else "completed",
                     duration=int(form.get("CallDuration", "0") or 0))
    return Response(status_code=204)

import csv, io
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy import select
from sqlalchemy.orm import Session
from ..core.db import get_db
from ..core.deps import audit, require
from ..models import Lead, SuppressionEntry, User
from ..services.compliance import normalize_phone

router = APIRouter(prefix="/leads", tags=["Lead"])
ALIASES = {"full_name": ["full_name", "name", "customer", "full name"], "phone": ["phone", "mobile", "number", "phone_number", "contact"],
           "email": ["email", "e-mail"], "source": ["source"], "interest": ["interest", "product"], "language": ["language", "lang"]}


def _rows(filename: str, data: bytes) -> list[dict]:
    if filename.lower().endswith((".xlsx", ".xlsm")):
        from openpyxl import load_workbook
        ws = load_workbook(io.BytesIO(data), read_only=True).active
        it = iter(ws.iter_rows(values_only=True))
        head = [str(h or "").strip().lower() for h in next(it, [])]
        return [dict(zip(head, ["" if v is None else str(v) for v in r])) for r in it]
    if filename.lower().endswith(".csv"):
        return [{(k or "").strip().lower(): (v or "").strip() for k, v in row.items()}
                for row in csv.DictReader(io.StringIO(data.decode("utf-8-sig", errors="ignore")))]
    raise HTTPException(415, "Upload a .csv or .xlsx file.")


@router.post("/import")
async def import_leads(file: UploadFile = File(...), db: Session = Depends(get_db), user: User = Depends(require("agent"))):
    data = await file.read()
    if len(data) > 5 * 1024 * 1024:
        raise HTTPException(413, "File is larger than 5 MB.")
    rows = _rows(file.filename or "", data)
    existing = {p for p in db.scalars(select(Lead.phone).where(Lead.org_id == user.org_id))}
    suppressed = {p for p in db.scalars(select(SuppressionEntry.phone).where(SuppressionEntry.org_id == user.org_id))}
    created, dup, invalid, supp = 0, 0, [], 0
    for i, row in enumerate(rows, start=2):
        def pick(field):
            for a in ALIASES[field]:
                if row.get(a):
                    return row[a]
            return ""
        phone = normalize_phone(pick("phone"))
        name = pick("full_name") or "Unknown"
        if len(phone.lstrip("+")) < 10:
            invalid.append({"row": i, "reason": "invalid phone"}); continue
        if phone in existing:
            dup += 1; continue
        lead = Lead(org_id=user.org_id, full_name=name, phone=phone, email=pick("email"), source=pick("source") or "import",
                    interest=pick("interest"), language=pick("language") if pick("language") in ("en", "ur") else "en",
                    status="new")
        if phone in suppressed:
            lead.status, lead.consent_status = "not_interested", "denied"; supp += 1
        db.add(lead); existing.add(phone); created += 1
    audit(db, user, "leads.import", "Lead", "", {"created": created, "duplicates": dup})
    db.commit()
    return {"created": created, "duplicates": dup, "invalid": invalid[:50], "suppressed_marked": supp, "total_rows": len(rows)}

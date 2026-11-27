import os
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, Request
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session
from ..core.config import get_settings
from ..core.db import get_db
from ..core.deps import audit, require
from ..models import Document, DocumentChunk, User
from ..services import rag
from .crud import to_dict

router = APIRouter(prefix="/kb", tags=["Knowledge base"])


@router.post("/documents", status_code=201)
async def upload(request: Request, file: UploadFile = File(...), db: Session = Depends(get_db), user: User = Depends(require("manager"))):
    name = os.path.basename(file.filename or "")
    data = await file.read()
    if len(data) > get_settings().max_upload_mb * 1024 * 1024:
        raise HTTPException(413, f"File is larger than {get_settings().max_upload_mb} MB.")
    try:
        doc = rag.ingest(db, user.org_id, name, data)
    except ValueError as e:
        raise HTTPException(422, str(e))
    except Exception:
        raise HTTPException(422, "This file could not be read. Check that it isn't corrupted or password protected.")
    audit(db, user, "kb.upload", "Document", doc.id, {"file": name}, request); db.commit()
    return to_dict(doc)


@router.get("/documents")
def documents(db: Session = Depends(get_db), user: User = Depends(require("viewer"))):
    rows = db.scalars(select(Document).where(Document.org_id == user.org_id).order_by(Document.id.desc()))
    return {"items": [to_dict(d) for d in rows]}


@router.get("/documents/{did}/chunks")
def chunks(did: int, db: Session = Depends(get_db), user: User = Depends(require("viewer"))):
    d = db.get(Document, did)
    if not d or d.org_id != user.org_id:
        raise HTTPException(404, "Document not found.")
    return {"items": [{"id": c.id, "position": c.position, "text": c.text} for c in d.chunks]}


@router.delete("/documents/{did}", status_code=204)
def delete(did: int, request: Request, db: Session = Depends(get_db), user: User = Depends(require("manager"))):
    d = db.get(Document, did)
    if not d or d.org_id != user.org_id:
        raise HTTPException(404, "Document not found.")
    db.delete(d); audit(db, user, "kb.delete", "Document", did, request=request); db.commit()


@router.post("/documents/{did}/reindex")
def reindex(did: int, db: Session = Depends(get_db), user: User = Depends(require("manager"))):
    d = db.get(Document, did)
    if not d or d.org_id != user.org_id:
        raise HTTPException(404, "Document not found.")
    return {"reindexed_chunks": rag.reindex(db, d)}


class SearchIn(BaseModel):
    query: str
    top_k: int = 3


@router.post("/search")
def search(body: SearchIn, db: Session = Depends(get_db), user: User = Depends(require("viewer"))):
    hits = rag.search(db, user.org_id, body.query, min(body.top_k, 8))
    return {"items": hits, "answerable": bool(hits)}

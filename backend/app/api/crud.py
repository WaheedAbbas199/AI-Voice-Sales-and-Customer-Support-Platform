"""Tenant-safe generic CRUD factory. org_id is injected server-side; foreign keys are verified to belong to the same org."""
from datetime import datetime
from typing import Any
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from pydantic import create_model, ConfigDict
from sqlalchemy import or_, select, func, inspect as sa_inspect
from sqlalchemy.orm import Session
from ..core.db import get_db
from ..core.deps import audit, require
from ..core.config import get_settings
from ..models import User, Base


def to_dict(obj) -> dict:
    out = {}
    for col in sa_inspect(obj).mapper.column_attrs:
        v = getattr(obj, col.key)
        out[col.key] = v.isoformat() if isinstance(v, datetime) else v
    return out


def make_schema(model, name: str, include: list[str], required: list[str] = ()):
    fields: dict[str, Any] = {}
    cols = {c.key: c for c in sa_inspect(model).mapper.column_attrs}
    for key in include:
        col = cols[key].columns[0]
        try:
            py = col.type.python_type
        except NotImplementedError:
            py = dict if "JSON" in str(col.type) else str
        if str(col.type).startswith("JSON"):
            py = Any
        if key in required:
            fields[key] = (py, ...)
        else:
            fields[key] = (py | None, None)
    return create_model(name, __config__=ConfigDict(extra="forbid"), **fields)


def crud_router(model, path: str, tag: str, fields: list[str], required: list[str] = (), search: list[str] = (),
                filters: list[str] = (), write="agent", delete="manager", read="viewer", order_desc=True,
                before_save=None, after_create=None) -> APIRouter:
    r = APIRouter(prefix=f"/{path}", tags=[tag])
    Create = make_schema(model, f"{model.__name__}Create", fields, required)
    Update = make_schema(model, f"{model.__name__}Update", fields)
    fk_checks = {}
    for key in fields:
        col = sa_inspect(model).mapper.column_attrs[key].columns[0]
        for fk in col.foreign_keys:
            fk_checks[key] = fk.column.table.name

    def verify_fks(db: Session, user: User, data: dict):
        for key, table in fk_checks.items():
            val = data.get(key)
            if val is None:
                continue
            target = next(m.class_ for m in Base.registry.mappers if m.class_.__tablename__ == table)
            if not hasattr(target, "org_id"):
                continue
            row = db.get(target, val)
            if row is None or row.org_id != user.org_id:
                raise HTTPException(422, f"{key} does not exist in your organization.")

    def get_or_404(db: Session, user: User, id_: int):
        obj = db.get(model, id_)
        if obj is None or obj.org_id != user.org_id:
            raise HTTPException(404, f"{tag} not found.")
        return obj

    @r.get("")
    def list_(q: str | None = None, page: int = Query(1, ge=1), page_size: int = Query(25, ge=1, le=200),
              db: Session = Depends(get_db), user: User = Depends(require(read)), request: Request = None):
        stmt = select(model).where(model.org_id == user.org_id)
        if q and search:
            stmt = stmt.where(or_(*[getattr(model, s).ilike(f"%{q}%") for s in search]))
        for f in filters:
            v = request.query_params.get(f)
            if v not in (None, ""):
                stmt = stmt.where(getattr(model, f) == (int(v) if v.lstrip("-").isdigit() and f.endswith("_id") else v))
        total = db.scalar(select(func.count()).select_from(stmt.subquery()))
        stmt = stmt.order_by(model.id.desc() if order_desc else model.id.asc()).offset((page - 1) * page_size).limit(page_size)
        return {"items": [to_dict(o) for o in db.scalars(stmt)], "total": total, "page": page, "page_size": page_size}

    @r.post("", status_code=201)
    def create(payload: Create, request: Request, db: Session = Depends(get_db), user: User = Depends(require(write))):
        data = payload.model_dump(exclude_none=True)
        verify_fks(db, user, data)
        if before_save:
            before_save(db, user, data, None)
        obj = model(org_id=user.org_id, **data)
        db.add(obj)
        try:
            db.flush()
        except Exception as e:  # unique constraint etc.
            db.rollback()
            raise HTTPException(409, "A record with these details already exists.") from e
        if after_create:
            after_create(db, user, obj)
        audit(db, user, f"{path}.create", model.__name__, obj.id, request=request)
        db.commit()
        return to_dict(obj)

    @r.get("/{id_}")
    def read_(id_: int, db: Session = Depends(get_db), user: User = Depends(require(read))):
        return to_dict(get_or_404(db, user, id_))

    @r.patch("/{id_}")
    def update(id_: int, payload: Update, request: Request, db: Session = Depends(get_db), user: User = Depends(require(write))):
        obj = get_or_404(db, user, id_)
        data = payload.model_dump(exclude_unset=True)
        verify_fks(db, user, data)
        if before_save:
            before_save(db, user, data, obj)
        for k, v in data.items():
            setattr(obj, k, v)
        try:
            db.flush()
        except Exception as e:
            db.rollback()
            raise HTTPException(409, "Those details conflict with an existing record.") from e
        audit(db, user, f"{path}.update", model.__name__, obj.id, {"fields": list(data)}, request)
        db.commit()
        return to_dict(obj)

    @r.delete("/{id_}", status_code=204)
    def remove(id_: int, request: Request, db: Session = Depends(get_db), user: User = Depends(require(delete))):
        obj = get_or_404(db, user, id_)
        db.delete(obj)
        audit(db, user, f"{path}.delete", model.__name__, id_, request=request)
        db.commit()

    return r

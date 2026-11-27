import re
import jwt
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import select
from sqlalchemy.orm import Session
from ..core.config import get_settings
from ..core.db import get_db
from ..core.deps import audit, current_user
from ..core.security import (create_access_token, create_refresh_token, decode_token, hash_password, limiter, verify_password)
from ..models import AIAgent, Organization, User

router = APIRouter(prefix="/auth", tags=["Auth"])


class RegisterIn(BaseModel):
    organization_name: str = Field(min_length=2, max_length=160)
    full_name: str = Field(min_length=2, max_length=160)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class RefreshIn(BaseModel):
    refresh_token: str


def _guard(request: Request):
    key = f"auth:{request.client.host if request.client else 'x'}"
    if not limiter.allow(key, get_settings().rate_limit_auth_per_minute):
        raise HTTPException(429, "Too many attempts. Wait a minute and try again.")


def _tokens(u: User):
    return {"access_token": create_access_token(u.id, u.org_id), "refresh_token": create_refresh_token(u.id, u.org_id),
            "token_type": "bearer", "user": user_out(u)}


def user_out(u: User):
    return {"id": u.id, "email": u.email, "full_name": u.full_name, "role": u.role, "org_id": u.org_id}


@router.post("/register", status_code=201)
def register(body: RegisterIn, request: Request, db: Session = Depends(get_db)):
    _guard(request)
    if db.scalar(select(User.id).where(User.email == body.email.lower())):
        raise HTTPException(409, "An account with this email already exists.")
    slug = re.sub(r"[^a-z0-9]+", "-", body.organization_name.lower()).strip("-") or "org"
    base, n = slug, 1
    while db.scalar(select(Organization.id).where(Organization.slug == slug)):
        n += 1; slug = f"{base}-{n}"
    s = get_settings()
    org = Organization(name=body.organization_name, slug=slug, timezone=s.default_timezone,
                       calling_start=s.calling_hours_start, calling_end=s.calling_hours_end)
    db.add(org); db.flush()
    user = User(org_id=org.id, email=body.email.lower(), full_name=body.full_name, password_hash=hash_password(body.password), role="owner")
    db.add(user)
    db.add(AIAgent(org_id=org.id, name="Sara", role="hybrid", business_name=body.organization_name,
                   objectives="Answer product questions accurately, qualify interest, and capture contact details."))
    audit(db, user, "auth.register", "Organization", org.id, request=request, org_id=org.id)
    db.commit()
    return _tokens(user)


@router.post("/login")
def login(body: LoginIn, request: Request, db: Session = Depends(get_db)):
    _guard(request)
    user = db.scalar(select(User).where(User.email == body.email.lower()))
    if not user or not verify_password(body.password, user.password_hash) or not user.is_active:
        raise HTTPException(401, "Email or password is incorrect.")
    audit(db, user, "auth.login", request=request); db.commit()
    return _tokens(user)


@router.post("/refresh")
def refresh(body: RefreshIn, db: Session = Depends(get_db)):
    try:
        data = decode_token(body.refresh_token, "refresh")
    except jwt.PyJWTError:
        raise HTTPException(401, "Your session expired. Sign in again.")
    user = db.get(User, int(data["sub"]))
    if not user or not user.is_active:
        raise HTTPException(401, "This account is not active.")
    return _tokens(user)


@router.get("/me")
def me(user: User = Depends(current_user), db: Session = Depends(get_db)):
    from ..models import Organization
    org = db.get(Organization, user.org_id)
    return {**user_out(user), "organization": {"id": org.id, "name": org.name, "timezone": org.timezone, "plan": org.plan}}

import jwt
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session
from .db import get_db
from .security import decode_token
from ..models import AuditLog, Organization, User

bearer = HTTPBearer(auto_error=False)
RANK = {"viewer": 1, "agent": 2, "manager": 3, "admin": 4, "owner": 5}


def current_user(cred: HTTPAuthorizationCredentials | None = Depends(bearer), db: Session = Depends(get_db)) -> User:
    if cred is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Sign in to continue.")
    try:
        data = decode_token(cred.credentials, "access")
    except jwt.PyJWTError:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Your session expired. Sign in again.")
    user = db.get(User, int(data["sub"]))
    if not user or not user.is_active or user.org_id != data["org"]:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "This account is not active.")
    return user


def require(min_role: str):
    def dep(user: User = Depends(current_user)) -> User:
        if RANK[user.role] < RANK[min_role]:
            raise HTTPException(status.HTTP_403_FORBIDDEN, f"This action needs the {min_role} role or higher.")
        return user
    return dep


def current_org(user: User = Depends(current_user), db: Session = Depends(get_db)) -> Organization:
    return db.get(Organization, user.org_id)


def audit(db: Session, user: User | None, action: str, entity="", entity_id="", detail=None, request: Request | None = None, org_id=None):
    db.add(AuditLog(org_id=org_id or (user.org_id if user else 0), user_id=user.id if user else None,
                    user_email=user.email if user else "", action=action, entity=entity, entity_id=str(entity_id),
                    detail=detail or {}, ip=(request.client.host if request and request.client else "")))

import base64, hashlib, time
from datetime import datetime, timedelta, timezone
import bcrypt, jwt
from cryptography.fernet import Fernet
from .config import get_settings


def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode()[:72], bcrypt.gensalt()).decode()


def verify_password(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode()[:72], hashed.encode())
    except ValueError:
        return False


def _token(sub: int, org_id: int, kind: str, delta: timedelta) -> str:
    s = get_settings()
    now = datetime.now(timezone.utc)
    return jwt.encode({"sub": str(sub), "org": org_id, "typ": kind, "iat": now, "exp": now + delta},
                      s.secret_key, algorithm="HS256")


def create_access_token(user_id: int, org_id: int) -> str:
    return _token(user_id, org_id, "access", timedelta(minutes=get_settings().access_token_minutes))


def create_refresh_token(user_id: int, org_id: int) -> str:
    return _token(user_id, org_id, "refresh", timedelta(days=get_settings().refresh_token_days))


def decode_token(token: str, kind: str) -> dict:
    data = jwt.decode(token, get_settings().secret_key, algorithms=["HS256"])
    if data.get("typ") != kind:
        raise jwt.InvalidTokenError("wrong token type")
    return data


def _fernet() -> Fernet:
    key = base64.urlsafe_b64encode(hashlib.sha256(get_settings().secret_key.encode()).digest())
    return Fernet(key)


def encrypt_secret(value: str) -> str:
    return _fernet().encrypt(value.encode()).decode()


def decrypt_secret(value: str) -> str:
    return _fernet().decrypt(value.encode()).decode()


class RateLimiter:
    """Small in-memory sliding-window limiter (single process). Use Redis for multi-instance."""
    def __init__(self):
        self.hits: dict[str, list[float]] = {}

    def allow(self, key: str, limit: int, window: int = 60) -> bool:
        now = time.time()
        q = [t for t in self.hits.get(key, []) if now - t < window]
        if len(q) >= limit:
            self.hits[key] = q
            return False
        q.append(now)
        self.hits[key] = q
        return True

    def reset(self):
        self.hits.clear()


limiter = RateLimiter()

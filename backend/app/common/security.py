"""Common Layer: JWT encode/decode and password hashing utilities."""
from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from typing import Any, Optional

import bcrypt
import jwt

from app.common.config import settings
from app.common.constants import Role
from app.common.exceptions import UnauthorizedError


@dataclass(frozen=True)
class TokenPayload:
    user_id: int
    company_id: Optional[int]
    role: Role
    email: str


def hash_password(plain: str) -> str:
    return bcrypt.hashpw(plain.encode("utf-8"), bcrypt.gensalt(settings.BCRYPT_ROUNDS)).decode()


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))
    except (ValueError, TypeError):
        return False


def create_access_token(
    *, user_id: int, company_id: Optional[int], role: Role, email: str
) -> str:
    now = datetime.now(timezone.utc)
    payload: dict[str, Any] = {
        "sub": str(user_id),
        "userId": user_id,
        "companyId": company_id,
        "role": role.value if isinstance(role, Role) else str(role),
        "email": email,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(minutes=settings.JWT_EXPIRE_MINUTES)).timestamp()),
    }
    return jwt.encode(payload, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)


def decode_access_token(token: str) -> TokenPayload:
    try:
        data = jwt.decode(token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM])
    except jwt.ExpiredSignatureError as exc:
        raise UnauthorizedError("Token expired") from exc
    except jwt.InvalidTokenError as exc:
        raise UnauthorizedError("Invalid token") from exc

    try:
        return TokenPayload(
            user_id=int(data["userId"]),
            company_id=int(data["companyId"]) if data.get("companyId") is not None else None,
            role=Role(data["role"]),
            email=str(data["email"]),
        )
    except (KeyError, ValueError) as exc:
        raise UnauthorizedError("Malformed token payload") from exc

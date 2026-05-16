"""Control Layer Middleware: the four-step request authorization pipeline.

For every protected endpoint we run the following checks in strict order:

    1. Validate the JWT token (signature + expiry)               -> 401
    2. Verify the caller's role is permitted on the endpoint     -> 403
    3. Confirm the resource lives in the caller's company_id     -> 403
       (the company_id is always pulled from the JWT, NEVER from
        request body, query, or headers controlled by the client)
    4. For PM actions, confirm project ownership                 -> 403

Steps 1-2 are implemented here as reusable FastAPI dependencies. Steps 3-4
live in the Domain services because they require business-object knowledge
(they reject with ``ForbiddenError`` which the central exception handler
translates to HTTP 403).
"""
from __future__ import annotations

from typing import Callable

from fastapi import Depends, Request
from fastapi.security.utils import get_authorization_scheme_param
from sqlalchemy.orm import Session

from app.common.constants import Role
from app.common.exceptions import ForbiddenError, UnauthorizedError
from app.common.security import TokenPayload, decode_access_token
from app.resource.database import get_db
from app.resource.repositories.user_repository import UserRepository


# ----------------------------------------------------------------------
# Step 1 — Authentication
# ----------------------------------------------------------------------
def get_current_principal(
    request: Request, db: Session = Depends(get_db)
) -> TokenPayload:
    """Decode the JWT and re-load the user from the DB.

    Per the security spec the JWT alone is not trusted: ``role``,
    ``company_id`` and ``is_active`` are re-read from the DB on every request
    so a stolen or stale token cannot grant privileges the user has lost.
    """
    auth_header = request.headers.get("Authorization")
    scheme, token = get_authorization_scheme_param(auth_header)
    if not auth_header or scheme.lower() != "bearer" or not token:
        raise UnauthorizedError("Missing or malformed Authorization header")

    payload = decode_access_token(token)

    user = UserRepository(db).get(payload.user_id)
    if not user or not user.is_active:
        raise UnauthorizedError("User no longer exists or is inactive")

    # Re-issue the in-memory principal from the *database* — defence in depth.
    return TokenPayload(
        user_id=user.id,
        company_id=user.company_id,
        role=Role(user.role),
        email=user.email,
    )


# ----------------------------------------------------------------------
# Step 2 — Role gate (reusable dependency factory)
# ----------------------------------------------------------------------
def require_roles(*allowed: Role) -> Callable[[TokenPayload], TokenPayload]:
    """Return a FastAPI dependency that 403s when the caller's role is not in ``allowed``."""

    def _checker(
        principal: TokenPayload = Depends(get_current_principal),
    ) -> TokenPayload:
        if principal.role not in allowed:
            raise ForbiddenError(
                f"Role '{principal.role.value}' is not permitted for this endpoint"
            )
        return principal

    return _checker


# Convenience dependencies for the three role gates we use repeatedly.
require_admin = require_roles(Role.ADMIN)
require_pm = require_roles(Role.PM)
require_team_member = require_roles(Role.TEAM_MEMBER)
require_admin_or_pm = require_roles(Role.ADMIN, Role.PM)
require_any_authenticated = get_current_principal

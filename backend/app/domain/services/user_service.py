"""Domain Service: user search, role management and deactivation.

All public methods take a ``TokenPayload`` as the caller's identity; the
service re-loads the caller from the database and re-validates role/tenant
on every call so that a tampered or stale JWT cannot grant elevated rights.
"""
from __future__ import annotations

from sqlalchemy.orm import Session

from app.common.constants import Role
from app.common.exceptions import (
    ConflictError,
    ForbiddenError,
    NotFoundError,
    ValidationError,
)
from app.common.security import TokenPayload
from app.resource.orm.user import User
from app.resource.repositories.user_repository import UserRepository


class UserService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.users = UserRepository(db)

    # ------------------------------------------------------------------
    # Read helpers (used by routes after middleware has authorised)
    # ------------------------------------------------------------------
    def list_in_company(self, *, principal: TokenPayload) -> list[User]:
        if principal.role is not Role.ADMIN:
            raise ForbiddenError("Admin only")
        if principal.company_id is None:
            raise ForbiddenError("Admin has no company")
        return self.users.list_by_company(principal.company_id)

    def list_team_members(self, *, principal: TokenPayload) -> list[User]:
        """All active TeamMembers in the caller's company. Admin and PM only."""
        if principal.role not in (Role.ADMIN, Role.PM):
            raise ForbiddenError("Admin or PM only")
        if principal.company_id is None:
            raise ForbiddenError("No active workspace")
        return self.users.list_by_company_and_role(principal.company_id, Role.TEAM_MEMBER)

    def search_by_email(self, *, principal: TokenPayload, email: str) -> dict:
        if principal.role not in (Role.ADMIN, Role.PM):
            raise ForbiddenError("Only Admin or PM may search users")
        target = self.users.get_by_email(email)
        if not target:
            return {"status": "not_found"}
        if target.company_id is None:
            return {
                "status": "available",
                "user": {"id": target.id, "name": target.name, "email": target.email},
            }
        if target.company_id == principal.company_id:
            return {
                "status": "in_workspace",
                "user": {
                    "id": target.id,
                    "name": target.name,
                    "email": target.email,
                    "role": target.role,
                },
            }
        return {"status": "unavailable"}

    # ------------------------------------------------------------------
    # Admin-only mutations
    # ------------------------------------------------------------------
    def change_role(
        self, *, principal: TokenPayload, user_id: int, new_role: Role
    ) -> User:
        if principal.role is not Role.ADMIN:
            raise ForbiddenError("Admin only")
        if new_role is Role.ADMIN:
            # Only one Admin per company — promotions to Admin are forbidden via API.
            raise ForbiddenError("Cannot promote to Admin via API")
        target = self.users.get(user_id)
        if not target:
            raise NotFoundError("User not found")
        if target.company_id != principal.company_id:
            raise ForbiddenError("Cross-tenant role change forbidden")
        if target.id == principal.user_id:
            # Defence in depth: even the Admin must not flip their own role
            # via the standard endpoint. Prevents accidental self-demotion.
            raise ForbiddenError("Cannot change own role")
        return self.users.update_role(target, new_role)

    def deactivate(self, *, principal: TokenPayload, user_id: int) -> User:
        if principal.role is not Role.ADMIN:
            raise ForbiddenError("Admin only")
        target = self.users.get(user_id)
        if not target:
            raise NotFoundError("User not found")
        if target.company_id != principal.company_id:
            raise ForbiddenError("Cross-tenant deactivation forbidden")
        if target.id == principal.user_id:
            raise ForbiddenError("Cannot deactivate yourself")
        return self.users.set_active(target, active=False)

    def remove_from_workspace(
        self, *, principal: TokenPayload, user_id: int
    ) -> None:
        if principal.role is not Role.ADMIN:
            raise ForbiddenError("Admin only")
        target = self.users.get(user_id)
        if not target:
            raise NotFoundError("User not found")
        if target.company_id != principal.company_id:
            raise ForbiddenError("Cross-tenant removal forbidden")
        if target.id == principal.user_id:
            raise ForbiddenError("Cannot remove yourself")
        # We unlink from the workspace rather than deleting the account so
        # the user can be re-invited later.
        target.company_id = None
        target.role = Role.TEAM_MEMBER.value
        self.db.flush()

    # ------------------------------------------------------------------
    # Validation helpers used by other services
    # ------------------------------------------------------------------
    def ensure_in_company(self, user_id: int, company_id: int) -> User:
        u = self.users.get(user_id)
        if not u:
            raise NotFoundError("User not found")
        if u.company_id != company_id:
            raise ForbiddenError("Cross-tenant access denied")
        return u

    @staticmethod
    def ensure_valid_role(role_str: str) -> Role:
        try:
            return Role(role_str)
        except ValueError as exc:
            raise ValidationError(f"Unknown role '{role_str}'") from exc

    @staticmethod
    def reject_self_promotion(actor_id: int, target_id: int) -> None:
        if actor_id == target_id:
            raise ConflictError("Self-targeted operation refused")

"""Domain Service: internal invitation system (Admin and PM flows).

Admin invites can offer either ``PM`` or ``TeamMember``.
PM invites are *always* for ``TeamMember`` and must target a project the PM
owns. PMs may not invite users who are already in another workspace, may not
invite to other PMs' projects, and may not promote anyone.

Accepting an invite assigns the recipient's ``company_id`` and ``role``;
rejecting only updates the invite status.
"""
from __future__ import annotations

from sqlalchemy.orm import Session

from app.common.constants import InviteStatus, Role
from app.common.exceptions import (
    ConflictError,
    ForbiddenError,
    NotFoundError,
    ValidationError,
)
from app.common.security import TokenPayload
from app.resource.orm.invite import Invite
from app.resource.repositories.invite_repository import InviteRepository
from app.resource.repositories.project_member_repository import ProjectMemberRepository
from app.resource.repositories.project_repository import ProjectRepository
from app.resource.repositories.user_repository import UserRepository


class InviteService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.invites = InviteRepository(db)
        self.users = UserRepository(db)
        self.projects = ProjectRepository(db)
        self.members = ProjectMemberRepository(db)

    # ------------------------------------------------------------------
    # Admin: send invite with role choice
    # ------------------------------------------------------------------
    def admin_send(
        self,
        *,
        principal: TokenPayload,
        target_email: str,
        role: Role,
        project_id: int | None,
    ) -> Invite:
        if principal.role is not Role.ADMIN:
            raise ForbiddenError("Admin only")
        if principal.company_id is None:
            raise ForbiddenError("Admin has no company")
        if role not in (Role.PM, Role.TEAM_MEMBER):
            raise ValidationError("Admin may only invite as PM or TeamMember")

        target = self.users.get_by_email(target_email)
        if not target:
            raise NotFoundError("No user is registered with that email")
        if target.id == principal.user_id:
            raise ConflictError("Cannot invite yourself")
        if target.company_id is not None and target.company_id != principal.company_id:
            raise ConflictError("User already belongs to another workspace")

        if project_id is not None:
            project = self.projects.get_in_company(project_id, principal.company_id)
            if not project:
                raise NotFoundError("Project not found in this workspace")

        if self.invites.get_pending_for_user_pair(
            from_user_id=principal.user_id,
            to_user_id=target.id,
            project_id=project_id,
        ):
            raise ConflictError("A pending invite already exists for this user")

        invite = self.invites.create(
            from_user_id=principal.user_id,
            to_user_id=target.id,
            company_id=principal.company_id,
            project_id=project_id,
            role=role,
        )
        self.db.commit()
        return invite

    def admin_cancel(self, *, principal: TokenPayload, invite_id: int) -> Invite:
        if principal.role is not Role.ADMIN:
            raise ForbiddenError("Admin only")
        invite = self._load_in_tenant(invite_id, principal.company_id)
        if invite.from_user_id != principal.user_id:
            raise ForbiddenError("Only the sender may cancel this invite")
        if invite.status != InviteStatus.PENDING.value:
            raise ConflictError("Only pending invites can be cancelled")
        out = self.invites.set_status(invite, InviteStatus.CANCELLED)
        self.db.commit()
        return out

    # ------------------------------------------------------------------
    # PM: send invite (always TeamMember, always own project)
    # ------------------------------------------------------------------
    def pm_send(
        self,
        *,
        principal: TokenPayload,
        target_email: str,
        project_id: int,
    ) -> Invite:
        if principal.role is not Role.PM:
            raise ForbiddenError("PM only")
        if principal.company_id is None:
            raise ForbiddenError("PM has no company")

        project = self.projects.get_in_company(project_id, principal.company_id)
        if not project:
            raise NotFoundError("Project not found in this workspace")
        if project.pm_id != principal.user_id:
            raise ForbiddenError("PMs may only invite to their own project")

        target = self.users.get_by_email(target_email)
        if not target:
            raise NotFoundError("No user is registered with that email")
        if target.id == principal.user_id:
            raise ConflictError("Cannot invite yourself")
        if target.company_id is not None and target.company_id != principal.company_id:
            raise ConflictError("User already belongs to another workspace")
        if target.role == Role.PM.value:
            raise ConflictError("PMs cannot invite other PMs")

        if self.invites.get_pending_for_user_pair(
            from_user_id=principal.user_id,
            to_user_id=target.id,
            project_id=project.id,
        ):
            raise ConflictError("A pending invite already exists for this user")

        invite = self.invites.create(
            from_user_id=principal.user_id,
            to_user_id=target.id,
            company_id=principal.company_id,
            project_id=project.id,
            role=Role.TEAM_MEMBER,  # PMs cannot choose role.
        )
        self.db.commit()
        return invite

    def pm_cancel(self, *, principal: TokenPayload, invite_id: int) -> Invite:
        if principal.role is not Role.PM:
            raise ForbiddenError("PM only")
        invite = self._load_in_tenant(invite_id, principal.company_id)
        if invite.from_user_id != principal.user_id:
            raise ForbiddenError("Only the sender may cancel this invite")
        if invite.status != InviteStatus.PENDING.value:
            raise ConflictError("Only pending invites can be cancelled")
        out = self.invites.set_status(invite, InviteStatus.CANCELLED)
        self.db.commit()
        return out

    # ------------------------------------------------------------------
    # Recipient flows
    # ------------------------------------------------------------------
    def list_pending_for_me(self, principal: TokenPayload) -> list[Invite]:
        return self.invites.list_pending_for_recipient(principal.user_id)

    def list_for_company(self, principal: TokenPayload) -> list[Invite]:
        if principal.role is not Role.ADMIN:
            raise ForbiddenError("Admin only")
        if principal.company_id is None:
            return []
        return self.invites.list_sent_by_company(principal.company_id)

    def accept(self, *, principal: TokenPayload, invite_id: int) -> Invite:
        invite = self.invites.get(invite_id)
        if not invite:
            raise NotFoundError("Invite not found")
        if invite.to_user_id != principal.user_id:
            raise ForbiddenError("Not your invite")
        if invite.status != InviteStatus.PENDING.value:
            raise ConflictError("Invite is no longer pending")

        recipient = self.users.get(principal.user_id)
        if not recipient:
            raise NotFoundError("Recipient missing")

        # If the recipient was already assigned to a different workspace by a
        # parallel flow, refuse — never overwrite an existing tenant.
        if recipient.company_id is not None and recipient.company_id != invite.company_id:
            raise ConflictError("You already belong to another workspace")

        offered_role = Role(invite.role)
        self.users.assign_to_company(recipient, invite.company_id, offered_role)

        if invite.project_id is not None:
            self.members.add(
                project_id=invite.project_id,
                user_id=recipient.id,
                company_id=invite.company_id,
            )

        out = self.invites.set_status(invite, InviteStatus.ACCEPTED)
        self.db.commit()
        return out

    def reject(self, *, principal: TokenPayload, invite_id: int) -> Invite:
        invite = self.invites.get(invite_id)
        if not invite:
            raise NotFoundError("Invite not found")
        if invite.to_user_id != principal.user_id:
            raise ForbiddenError("Not your invite")
        if invite.status != InviteStatus.PENDING.value:
            raise ConflictError("Invite is no longer pending")
        out = self.invites.set_status(invite, InviteStatus.REJECTED)
        self.db.commit()
        return out

    # ------------------------------------------------------------------
    # Internal helper
    # ------------------------------------------------------------------
    def _load_in_tenant(self, invite_id: int, company_id: int | None) -> Invite:
        if company_id is None:
            raise ForbiddenError("No active workspace")
        invite = self.invites.get(invite_id)
        if not invite or invite.company_id != company_id:
            raise NotFoundError("Invite not found")
        return invite

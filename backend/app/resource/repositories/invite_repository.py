"""Resource Layer Repository: Invite persistence operations."""
from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.common.constants import InviteStatus, Role
from app.resource.orm.invite import Invite


class InviteRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get(self, invite_id: int) -> Invite | None:
        return self.db.get(Invite, invite_id)

    def get_pending_for_user_pair(
        self, *, from_user_id: int, to_user_id: int, project_id: int | None
    ) -> Invite | None:
        q = self.db.query(Invite).filter(
            Invite.from_user_id == from_user_id,
            Invite.to_user_id == to_user_id,
            Invite.status == InviteStatus.PENDING.value,
        )
        if project_id is None:
            q = q.filter(Invite.project_id.is_(None))
        else:
            q = q.filter(Invite.project_id == project_id)
        return q.one_or_none()

    def has_any_pending_for_user(self, *, to_user_id: int) -> bool:
        return (
            self.db.query(Invite)
            .filter(
                Invite.to_user_id == to_user_id,
                Invite.status == InviteStatus.PENDING.value,
            )
            .first()
            is not None
        )

    def list_sent_by_company(self, company_id: int) -> list[Invite]:
        return (
            self.db.query(Invite)
            .filter(Invite.company_id == company_id)
            .order_by(Invite.sent_at.desc())
            .all()
        )

    def list_pending_for_recipient(self, user_id: int) -> list[Invite]:
        return (
            self.db.query(Invite)
            .filter(
                Invite.to_user_id == user_id,
                Invite.status == InviteStatus.PENDING.value,
            )
            .order_by(Invite.sent_at.desc())
            .all()
        )

    def create(
        self,
        *,
        from_user_id: int,
        to_user_id: int,
        company_id: int,
        project_id: int | None,
        role: Role,
    ) -> Invite:
        invite = Invite(
            from_user_id=from_user_id,
            to_user_id=to_user_id,
            company_id=company_id,
            project_id=project_id,
            role=role.value,
            status=InviteStatus.PENDING.value,
        )
        self.db.add(invite)
        self.db.flush()
        return invite

    def set_status(self, invite: Invite, status: InviteStatus) -> Invite:
        invite.status = status.value
        invite.responded_at = datetime.now(timezone.utc)
        self.db.flush()
        return invite

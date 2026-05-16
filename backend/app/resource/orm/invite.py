"""Resource Layer ORM: Internal invites (Admin or PM)."""
from __future__ import annotations

from datetime import datetime
from typing import Optional

from sqlalchemy import DateTime, ForeignKey, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.common.constants import InviteStatus
from app.resource.database import Base


class Invite(Base):
    __tablename__ = "invites"

    id: Mapped[int] = mapped_column(primary_key=True)

    from_user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    to_user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    company_id: Mapped[int] = mapped_column(
        ForeignKey("companies.id", ondelete="CASCADE"), nullable=False, index=True
    )
    project_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("projects.id", ondelete="SET NULL"), nullable=True
    )

    role: Mapped[str] = mapped_column(String(32), nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default=InviteStatus.PENDING.value)

    sent_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    responded_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    to_user: Mapped["User"] = relationship(  # type: ignore[name-defined]
        "User", foreign_keys=[to_user_id], lazy="joined"
    )
    from_user: Mapped["User"] = relationship(  # type: ignore[name-defined]
        "User", foreign_keys=[from_user_id], lazy="joined"
    )
    company: Mapped["Company"] = relationship(  # type: ignore[name-defined]
        "Company", foreign_keys=[company_id], lazy="joined"
    )
    project: Mapped[Optional["Project"]] = relationship(  # type: ignore[name-defined]
        "Project", foreign_keys=[project_id], lazy="joined"
    )

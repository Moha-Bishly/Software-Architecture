"""Resource Layer Repository: User persistence operations.

Every method that fetches more than one row exposes a ``company_id`` filter
parameter so the Domain layer can satisfy tenant-isolation invariants.
"""
from __future__ import annotations

from sqlalchemy.orm import Session

from app.common.constants import Role
from app.resource.orm.user import User


class UserRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get(self, user_id: int) -> User | None:
        return self.db.get(User, user_id)

    def get_by_email(self, email: str) -> User | None:
        return self.db.query(User).filter(User.email == email.lower()).one_or_none()

    def list_by_company(self, company_id: int) -> list[User]:
        return (
            self.db.query(User)
            .filter(User.company_id == company_id)
            .order_by(User.created_at.desc())
            .all()
        )

    def list_by_company_and_role(self, company_id: int, role: "Role") -> list[User]:
        return (
            self.db.query(User)
            .filter(
                User.company_id == company_id,
                User.role == role.value,
                User.is_active.is_(True),
            )
            .order_by(User.name)
            .all()
        )

    def create(
        self,
        *,
        name: str,
        email: str,
        password_hash: str,
        role: Role = Role.TEAM_MEMBER,
        company_id: int | None = None,
    ) -> User:
        user = User(
            name=name,
            email=email.lower(),
            password_hash=password_hash,
            role=role.value,
            company_id=company_id,
        )
        self.db.add(user)
        self.db.flush()
        return user

    def update_role(self, user: User, role: Role) -> User:
        user.role = role.value
        self.db.flush()
        return user

    def assign_to_company(self, user: User, company_id: int, role: Role) -> User:
        user.company_id = company_id
        user.role = role.value
        self.db.flush()
        return user

    def set_active(self, user: User, *, active: bool) -> User:
        user.is_active = active
        self.db.flush()
        return user

    def delete(self, user: User) -> None:
        self.db.delete(user)
        self.db.flush()

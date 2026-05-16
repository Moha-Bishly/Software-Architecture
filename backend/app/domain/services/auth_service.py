"""Domain Service: authentication and self-registration.

Enforces:
- Self-registered users default to Team Member with ``company_id = NULL``.
- Users may never choose their own role on any public form.
- Login always re-reads role from the database, never trusting client input.
"""
from __future__ import annotations

import re
from dataclasses import dataclass

from sqlalchemy.orm import Session

from app.common.constants import Role
from app.common.exceptions import ConflictError, UnauthorizedError, ValidationError
from app.common.security import (
    create_access_token,
    hash_password,
    verify_password,
)
from app.resource.repositories.company_repository import CompanyRepository
from app.resource.repositories.user_repository import UserRepository

_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


@dataclass
class LoginResult:
    token: str
    user_id: int
    email: str
    role: Role
    company_id: int | None
    name: str


class AuthService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.users = UserRepository(db)
        self.companies = CompanyRepository(db)

    # ------------------------------------------------------------------
    # Registration
    # ------------------------------------------------------------------
    def register(self, *, name: str, email: str, password: str) -> LoginResult:
        name = (name or "").strip()
        email = (email or "").strip().lower()
        if not name:
            raise ValidationError("Name is required")
        if not _EMAIL_RE.match(email):
            raise ValidationError("Invalid email")
        if len(password) < 8:
            raise ValidationError("Password must be at least 8 characters")

        if self.users.get_by_email(email):
            raise ConflictError("Email is already registered")

        # Self-registration ALWAYS yields a Team Member with no company.
        # This is enforced server-side regardless of any client-supplied role.
        user = self.users.create(
            name=name,
            email=email,
            password_hash=hash_password(password),
            role=Role.TEAM_MEMBER,
            company_id=None,
        )
        self.db.commit()

        token = create_access_token(
            user_id=user.id,
            company_id=user.company_id,
            role=Role(user.role),
            email=user.email,
        )
        return LoginResult(
            token=token,
            user_id=user.id,
            email=user.email,
            role=Role(user.role),
            company_id=user.company_id,
            name=user.name,
        )

    # ------------------------------------------------------------------
    # Admin Registration (creates company + admin account in one step)
    # ------------------------------------------------------------------
    def register_admin(
        self, *, name: str, email: str, password: str, company_name: str
    ) -> LoginResult:
        name = (name or "").strip()
        email = (email or "").strip().lower()
        company_name = (company_name or "").strip()
        if not name:
            raise ValidationError("Name is required")
        if not _EMAIL_RE.match(email):
            raise ValidationError("Invalid email")
        if len(password) < 8:
            raise ValidationError("Password must be at least 8 characters")
        if not company_name:
            raise ValidationError("Company name is required")

        if self.users.get_by_email(email):
            raise ConflictError("Email is already registered")
        if self.companies.get_by_name(company_name):
            raise ConflictError("A workspace with that company name already exists")

        company = self.companies.create(name=company_name)
        user = self.users.create(
            name=name,
            email=email,
            password_hash=hash_password(password),
            role=Role.ADMIN,
            company_id=company.id,
        )
        self.db.commit()

        token = create_access_token(
            user_id=user.id,
            company_id=user.company_id,
            role=Role(user.role),
            email=user.email,
        )
        return LoginResult(
            token=token,
            user_id=user.id,
            email=user.email,
            role=Role(user.role),
            company_id=user.company_id,
            name=user.name,
        )

    # ------------------------------------------------------------------
    # Login
    # ------------------------------------------------------------------
    def login(self, *, email: str, password: str) -> LoginResult:
        email = (email or "").strip().lower()
        user = self.users.get_by_email(email)
        # Constant-ish error to avoid leaking which emails exist.
        if not user or not verify_password(password, user.password_hash):
            raise UnauthorizedError("Invalid email or password")
        if not user.is_active:
            raise UnauthorizedError("Account is deactivated")

        token = create_access_token(
            user_id=user.id,
            company_id=user.company_id,
            role=Role(user.role),
            email=user.email,
        )
        return LoginResult(
            token=token,
            user_id=user.id,
            email=user.email,
            role=Role(user.role),
            company_id=user.company_id,
            name=user.name,
        )

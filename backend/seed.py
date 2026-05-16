"""Seed a company + Admin account.

Usage:
    python seed.py --company "TechCorp" --admin-name "John Admin" \
        --admin-email admin@techcorp.test --admin-password "Str0ngPass!"

The development team runs this once per onboarded company. There is no
public self-registration path for Admin accounts.
"""
from __future__ import annotations

import argparse
import sys

from app.common.constants import Role
from app.common.security import hash_password
from app.resource.database import SessionLocal, init_db
from app.resource.repositories.company_repository import CompanyRepository
from app.resource.repositories.user_repository import UserRepository


def main() -> int:
    parser = argparse.ArgumentParser(description="Seed a company + Admin user")
    parser.add_argument("--company", required=True)
    parser.add_argument("--admin-name", required=True)
    parser.add_argument("--admin-email", required=True)
    parser.add_argument("--admin-password", required=True)
    args = parser.parse_args()

    init_db()

    with SessionLocal() as db:
        companies = CompanyRepository(db)
        users = UserRepository(db)

        if companies.get_by_name(args.company):
            print(f"Company '{args.company}' already exists.", file=sys.stderr)
            return 1

        if users.get_by_email(args.admin_email):
            print(f"User '{args.admin_email}' already exists.", file=sys.stderr)
            return 1

        company = companies.create(name=args.company)
        admin = users.create(
            name=args.admin_name,
            email=args.admin_email,
            password_hash=hash_password(args.admin_password),
            role=Role.ADMIN,
            company_id=company.id,
        )
        db.commit()
        print(f"Created company id={company.id} '{company.name}'")
        print(f"Created admin id={admin.id} email={admin.email}")
        return 0


if __name__ == "__main__":
    raise SystemExit(main())

"""Resource Layer Repository: Company persistence operations."""
from __future__ import annotations

from sqlalchemy.orm import Session

from app.resource.orm.company import Company


class CompanyRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get(self, company_id: int) -> Company | None:
        return self.db.get(Company, company_id)

    def get_by_name(self, name: str) -> Company | None:
        return self.db.query(Company).filter(Company.name == name).one_or_none()

    def create(self, *, name: str) -> Company:
        company = Company(name=name)
        self.db.add(company)
        self.db.flush()
        return company

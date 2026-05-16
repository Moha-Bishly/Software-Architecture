"""Resource Layer Repository: Project persistence operations."""
from __future__ import annotations

from sqlalchemy.orm import Session

from app.common.constants import ProjectStatus
from app.resource.orm.project import Project


class ProjectRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get(self, project_id: int) -> Project | None:
        return self.db.get(Project, project_id)

    def get_in_company(self, project_id: int, company_id: int) -> Project | None:
        return (
            self.db.query(Project)
            .filter(Project.id == project_id, Project.company_id == company_id)
            .one_or_none()
        )

    def list_for_company(self, company_id: int) -> list[Project]:
        return (
            self.db.query(Project)
            .filter(Project.company_id == company_id)
            .order_by(Project.created_at.desc())
            .all()
        )

    def list_owned_by_pm(self, *, pm_id: int, company_id: int) -> list[Project]:
        return (
            self.db.query(Project)
            .filter(Project.company_id == company_id, Project.pm_id == pm_id)
            .order_by(Project.created_at.desc())
            .all()
        )

    def create(
        self,
        *,
        name: str,
        description: str | None,
        company_id: int,
        pm_id: int,
    ) -> Project:
        project = Project(
            name=name,
            description=description,
            company_id=company_id,
            pm_id=pm_id,
            status=ProjectStatus.ACTIVE.value,
        )
        self.db.add(project)
        self.db.flush()
        return project

    def reassign_pm(self, project: Project, pm_id: int) -> Project:
        project.pm_id = pm_id
        self.db.flush()
        return project

    def set_status(self, project: Project, status: ProjectStatus) -> Project:
        project.status = status.value
        self.db.flush()
        return project

    def delete(self, project: Project) -> None:
        self.db.delete(project)
        self.db.flush()

"""Resource Layer Repository: Project membership persistence operations."""
from __future__ import annotations

from sqlalchemy.orm import Session

from app.resource.orm.project_member import ProjectMember
from app.resource.orm.user import User


class ProjectMemberRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def exists(self, *, project_id: int, user_id: int) -> bool:
        return (
            self.db.query(ProjectMember)
            .filter(
                ProjectMember.project_id == project_id,
                ProjectMember.user_id == user_id,
            )
            .first()
            is not None
        )

    def add(self, *, project_id: int, user_id: int, company_id: int) -> ProjectMember:
        if self.exists(project_id=project_id, user_id=user_id):
            return (
                self.db.query(ProjectMember)
                .filter(
                    ProjectMember.project_id == project_id,
                    ProjectMember.user_id == user_id,
                )
                .one()
            )
        link = ProjectMember(project_id=project_id, user_id=user_id, company_id=company_id)
        self.db.add(link)
        self.db.flush()
        return link

    def remove(self, *, project_id: int, user_id: int) -> None:
        self.db.query(ProjectMember).filter(
            ProjectMember.project_id == project_id,
            ProjectMember.user_id == user_id,
        ).delete()
        self.db.flush()

    def list_members(self, project_id: int) -> list[User]:
        return (
            self.db.query(User)
            .join(ProjectMember, ProjectMember.user_id == User.id)
            .filter(ProjectMember.project_id == project_id)
            .all()
        )

    def list_projects_for_user(self, *, user_id: int, company_id: int) -> list[int]:
        rows = (
            self.db.query(ProjectMember.project_id)
            .filter(
                ProjectMember.user_id == user_id,
                ProjectMember.company_id == company_id,
            )
            .all()
        )
        return [row[0] for row in rows]

"""Domain Service: project lifecycle management.

Authorisation matrix:
- Admin: full CRUD on any project inside their company.
- PM: may create projects assigned to themselves and read/update projects
  they own only.
- Team Member: read-only access to projects they belong to (via ProjectMember).
"""
from __future__ import annotations

from sqlalchemy.orm import Session

from app.common.constants import ProjectStatus, Role
from app.common.exceptions import ForbiddenError, NotFoundError, ValidationError
from app.common.security import TokenPayload
from app.resource.orm.project import Project
from app.resource.repositories.project_member_repository import ProjectMemberRepository
from app.resource.repositories.project_repository import ProjectRepository
from app.resource.repositories.user_repository import UserRepository


class ProjectService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.projects = ProjectRepository(db)
        self.users = UserRepository(db)
        self.members = ProjectMemberRepository(db)

    # ------------------------------------------------------------------
    # Read
    # ------------------------------------------------------------------
    def list_visible_to(self, principal: TokenPayload) -> list[Project]:
        if principal.company_id is None:
            return []
        if principal.role is Role.ADMIN:
            return self.projects.list_for_company(principal.company_id)
        if principal.role is Role.PM:
            return self.projects.list_owned_by_pm(
                pm_id=principal.user_id, company_id=principal.company_id
            )
        # Team Member: projects they are a member of.
        project_ids = self.members.list_projects_for_user(
            user_id=principal.user_id, company_id=principal.company_id
        )
        return [p for p in (self.projects.get(pid) for pid in project_ids) if p]

    def get_for_principal(self, principal: TokenPayload, project_id: int) -> Project:
        project = self._load_in_tenant(project_id, principal.company_id)
        if principal.role is Role.ADMIN:
            return project
        if principal.role is Role.PM:
            if project.pm_id != principal.user_id:
                raise ForbiddenError("PMs may only access projects they own")
            return project
        # Team Member — must be a project member.
        if not self.members.exists(project_id=project.id, user_id=principal.user_id):
            raise ForbiddenError("Not a member of this project")
        return project

    # ------------------------------------------------------------------
    # Create (Admin and PM)
    # ------------------------------------------------------------------
    def create(
        self,
        *,
        principal: TokenPayload,
        name: str,
        description: str | None,
        pm_id: int | None,
    ) -> Project:
        if principal.company_id is None:
            raise ForbiddenError("No active workspace")
        if not name or not name.strip():
            raise ValidationError("Project name is required")

        if principal.role is Role.ADMIN:
            if pm_id is None:
                raise ValidationError("Admin must assign a PM when creating a project")
            pm = self.users.get(pm_id)
            if not pm or pm.company_id != principal.company_id or pm.role != Role.PM.value:
                raise ValidationError("PM does not exist in this workspace")
            assigned_pm_id = pm.id
        elif principal.role is Role.PM:
            # PMs always own the projects they create — they cannot assign a
            # different owner. We intentionally ignore any client-supplied pm_id.
            assigned_pm_id = principal.user_id
        else:
            raise ForbiddenError("Team Members cannot create projects")

        project = self.projects.create(
            name=name.strip(),
            description=description,
            company_id=principal.company_id,
            pm_id=assigned_pm_id,
        )
        # The PM is implicitly a project member.
        self.members.add(
            project_id=project.id,
            user_id=assigned_pm_id,
            company_id=principal.company_id,
        )
        self.db.commit()
        return project

    # ------------------------------------------------------------------
    # Admin-only mutations
    # ------------------------------------------------------------------
    def reassign_pm(
        self, *, principal: TokenPayload, project_id: int, new_pm_id: int
    ) -> Project:
        if principal.role is not Role.ADMIN:
            raise ForbiddenError("Admin only")
        project = self._load_in_tenant(project_id, principal.company_id)
        new_pm = self.users.get(new_pm_id)
        if (
            not new_pm
            or new_pm.company_id != principal.company_id
            or new_pm.role != Role.PM.value
        ):
            raise ValidationError("New PM must be a PM in this workspace")
        result = self.projects.reassign_pm(project, new_pm_id)
        self.members.add(
            project_id=project.id,
            user_id=new_pm_id,
            company_id=principal.company_id,
        )
        self.db.commit()
        return result

    def archive(self, *, principal: TokenPayload, project_id: int) -> Project:
        if principal.role is not Role.ADMIN:
            raise ForbiddenError("Admin only")
        project = self._load_in_tenant(project_id, principal.company_id)
        out = self.projects.set_status(project, ProjectStatus.ARCHIVED)
        self.db.commit()
        return out

    def delete(self, *, principal: TokenPayload, project_id: int) -> None:
        if principal.role is not Role.ADMIN:
            raise ForbiddenError("Admin only")
        project = self._load_in_tenant(project_id, principal.company_id)
        self.projects.delete(project)
        self.db.commit()

    # ------------------------------------------------------------------
    # Membership helpers (used by PM remove-from-team and by invite accept)
    # ------------------------------------------------------------------
    def list_members(self, *, principal: TokenPayload, project_id: int):
        project = self.get_for_principal(principal, project_id)
        return self.members.list_members(project.id)

    def remove_member(
        self, *, principal: TokenPayload, project_id: int, user_id: int
    ) -> None:
        project = self._load_in_tenant(project_id, principal.company_id)
        if principal.role is Role.ADMIN:
            pass  # Admin may remove anyone
        elif principal.role is Role.PM:
            if project.pm_id != principal.user_id:
                raise ForbiddenError("PMs may only manage their own projects")
            if user_id == project.pm_id:
                raise ForbiddenError("PMs cannot remove themselves from their project")
        else:
            raise ForbiddenError("Team Members cannot remove project members")
        self.members.remove(project_id=project_id, user_id=user_id)
        self.db.commit()

    # ------------------------------------------------------------------
    # Internal helpers
    # ------------------------------------------------------------------
    def _load_in_tenant(self, project_id: int, company_id: int | None) -> Project:
        if company_id is None:
            raise ForbiddenError("No active workspace")
        project = self.projects.get_in_company(project_id, company_id)
        if not project:
            raise NotFoundError("Project not found")
        return project

"""Domain Service: task CRUD with role-aware authorisation.

The hot path here is PATCH /tasks/:id/status invoked by Team Members. The
service guarantees a TM may only update tasks where ``assignee_id`` matches
their own ``user_id`` AND the task is in their tenant.
"""
from __future__ import annotations

from datetime import datetime

from sqlalchemy.orm import Session

from app.common.constants import Role, TaskStatus
from app.common.exceptions import ForbiddenError, NotFoundError, ValidationError
from app.common.security import TokenPayload
from app.resource.orm.task import Task
from app.resource.repositories.project_member_repository import ProjectMemberRepository
from app.resource.repositories.project_repository import ProjectRepository
from app.resource.repositories.task_repository import TaskRepository
from app.resource.repositories.user_repository import UserRepository


class TaskService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.tasks = TaskRepository(db)
        self.projects = ProjectRepository(db)
        self.users = UserRepository(db)
        self.members = ProjectMemberRepository(db)

    # ------------------------------------------------------------------
    # Create (Admin or owning PM)
    # ------------------------------------------------------------------
    def create_in_project(
        self,
        *,
        principal: TokenPayload,
        project_id: int,
        title: str,
        description: str | None,
        assignee_id: int | None,
        due_date: datetime | None,
        priority: str = "Medium",
    ) -> Task:
        if principal.company_id is None:
            raise ForbiddenError("No active workspace")
        if not title or not title.strip():
            raise ValidationError("Title is required")

        project = self.projects.get_in_company(project_id, principal.company_id)
        if not project:
            raise NotFoundError("Project not found")

        if principal.role is Role.ADMIN:
            pass
        elif principal.role is Role.PM:
            if project.pm_id != principal.user_id:
                raise ForbiddenError("PMs may only manage tasks on their own projects")
        else:
            raise ForbiddenError("Team Members cannot create tasks")

        if assignee_id is not None:
            assignee = self.users.get(assignee_id)
            if not assignee or assignee.company_id != principal.company_id:
                raise ValidationError("Assignee not found in this workspace")
            if Role(assignee.role) is not Role.TEAM_MEMBER:
                raise ValidationError("Tasks can only be assigned to Team Members")

        task = self.tasks.create(
            title=title.strip(),
            description=description,
            project_id=project.id,
            company_id=principal.company_id,
            assignee_id=assignee_id,
            due_date=due_date,
            priority=priority,
        )
        self.db.commit()
        return task

    # ------------------------------------------------------------------
    # Full update (Admin / owning PM)
    # ------------------------------------------------------------------
    def update(
        self,
        *,
        principal: TokenPayload,
        task_id: int,
        title: str | None,
        description: str | None,
        status: TaskStatus | None,
        assignee_id: int | None,
        due_date: datetime | None,
        priority: str | None = None,
    ) -> Task:
        task = self._load_in_tenant(task_id, principal.company_id)
        project = self.projects.get(task.project_id)
        if not project:
            raise NotFoundError("Project not found")

        if principal.role is Role.ADMIN:
            pass
        elif principal.role is Role.PM:
            if project.pm_id != principal.user_id:
                raise ForbiddenError("PMs may only update tasks on their own projects")
        else:
            raise ForbiddenError("Team Members may only update status on their own tasks")

        if assignee_id is not None:
            assignee = self.users.get(assignee_id)
            if not assignee or assignee.company_id != principal.company_id:
                raise ValidationError("Assignee not found in this workspace")
            if Role(assignee.role) is not Role.TEAM_MEMBER:
                raise ValidationError("Tasks can only be assigned to Team Members")

        out = self.tasks.update(
            task,
            title=title,
            description=description,
            status=status,
            assignee_id=assignee_id,
            due_date=due_date,
            priority=priority,
        )
        self.db.commit()
        return out

    # ------------------------------------------------------------------
    # Hot path: Team Member status update on their own task
    # ------------------------------------------------------------------
    def update_status_as_assignee(
        self,
        *,
        principal: TokenPayload,
        task_id: int,
        new_status: TaskStatus,
    ) -> Task:
        task = self._load_in_tenant(task_id, principal.company_id)

        # Admin and PM (if owner) may also use this endpoint as a shortcut,
        # but the strict TM rule is enforced here for safety.
        if principal.role is Role.TEAM_MEMBER:
            if task.assignee_id != principal.user_id:
                raise ForbiddenError("Team Members may only update tasks assigned to them")
        elif principal.role is Role.PM:
            project = self.projects.get(task.project_id)
            if not project or project.pm_id != principal.user_id:
                raise ForbiddenError("PMs may only update tasks on their own projects")
        # Admin: any task in their tenant (tenant already checked).

        out = self.tasks.update(task, status=new_status)
        self.db.commit()
        return out

    # ------------------------------------------------------------------
    # Delete (Admin / owning PM)
    # ------------------------------------------------------------------
    def delete(self, *, principal: TokenPayload, task_id: int) -> None:
        task = self._load_in_tenant(task_id, principal.company_id)
        if principal.role is Role.ADMIN:
            self.tasks.delete(task)
            self.db.commit()
            return
        if principal.role is Role.PM:
            project = self.projects.get(task.project_id)
            if not project or project.pm_id != principal.user_id:
                raise ForbiddenError("PMs may only delete tasks on their own projects")
            self.tasks.delete(task)
            self.db.commit()
            return
        raise ForbiddenError("Team Members cannot delete tasks")

    # ------------------------------------------------------------------
    # Read queries
    # ------------------------------------------------------------------
    def list_for_project(self, *, principal: TokenPayload, project_id: int) -> list[Task]:
        if principal.company_id is None:
            raise ForbiddenError("No active workspace")
        project = self.projects.get_in_company(project_id, principal.company_id)
        if not project:
            raise NotFoundError("Project not found")
        if principal.role is Role.ADMIN:
            pass
        elif principal.role is Role.PM:
            if project.pm_id != principal.user_id:
                raise ForbiddenError("Not your project")
        else:
            if not self.members.exists(project_id=project.id, user_id=principal.user_id):
                raise ForbiddenError("Not a member of this project")
            # Team Members only ever see their own tasks.
            return [
                t
                for t in self.tasks.list_for_project(project.id, principal.company_id)
                if t.assignee_id == principal.user_id
            ]
        return self.tasks.list_for_project(project.id, principal.company_id)

    def my_tasks(self, *, principal: TokenPayload) -> list[Task]:
        if principal.company_id is None:
            return []
        return self.tasks.list_for_assignee(
            user_id=principal.user_id, company_id=principal.company_id
        )

    # ------------------------------------------------------------------
    # Internals
    # ------------------------------------------------------------------
    def _load_in_tenant(self, task_id: int, company_id: int | None) -> Task:
        if company_id is None:
            raise ForbiddenError("No active workspace")
        t = self.tasks.get_in_company(task_id, company_id)
        if not t:
            raise NotFoundError("Task not found")
        return t

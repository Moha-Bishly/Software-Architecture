"""Resource Layer Repository: Task persistence operations."""
from __future__ import annotations

from datetime import datetime

from sqlalchemy.orm import Session

from app.common.constants import TaskStatus
from app.resource.orm.task import Task


class TaskRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_in_company(self, task_id: int, company_id: int) -> Task | None:
        return (
            self.db.query(Task)
            .filter(Task.id == task_id, Task.company_id == company_id)
            .one_or_none()
        )

    def list_for_project(self, project_id: int, company_id: int) -> list[Task]:
        return (
            self.db.query(Task)
            .filter(Task.project_id == project_id, Task.company_id == company_id)
            .order_by(Task.created_at.desc())
            .all()
        )

    def has_task_in_project(self, *, user_id: int, project_id: int) -> bool:
        return (
            self.db.query(Task)
            .filter(Task.assignee_id == user_id, Task.project_id == project_id)
            .first()
            is not None
        )

    def list_for_assignee(self, *, user_id: int, company_id: int) -> list[Task]:
        return (
            self.db.query(Task)
            .filter(Task.assignee_id == user_id, Task.company_id == company_id)
            .order_by(Task.created_at.desc())
            .all()
        )

    def create(
        self,
        *,
        title: str,
        description: str | None,
        project_id: int,
        company_id: int,
        assignee_id: int | None,
        due_date: datetime | None,
        priority: str = "Medium",
    ) -> Task:
        task = Task(
            title=title,
            description=description,
            project_id=project_id,
            company_id=company_id,
            assignee_id=assignee_id,
            due_date=due_date,
            status=TaskStatus.TODO.value,
            priority=priority,
        )
        self.db.add(task)
        self.db.flush()
        return task

    def update(
        self,
        task: Task,
        *,
        title: str | None = None,
        description: str | None = None,
        status: TaskStatus | None = None,
        assignee_id: int | None = None,
        due_date: datetime | None = None,
        priority: str | None = None,
    ) -> Task:
        if title is not None:
            task.title = title
        if description is not None:
            task.description = description
        if status is not None:
            task.status = status.value
        if assignee_id is not None:
            task.assignee_id = assignee_id
        if due_date is not None:
            task.due_date = due_date
        if priority is not None:
            task.priority = priority
        self.db.flush()
        return task

    def delete(self, task: Task) -> None:
        self.db.delete(task)
        self.db.flush()

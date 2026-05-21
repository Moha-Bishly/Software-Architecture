"""Control Layer Routes: task-scoped endpoints (/tasks/*).

Includes the hot-path PATCH /tasks/:id/status used by Team Members.
"""
from __future__ import annotations

from fastapi import APIRouter, Depends
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.common.constants import TaskStatus
from app.common.exceptions import ValidationError
from app.common.security import TokenPayload
from app.control.middleware.auth_middleware import (
    require_admin_or_pm,
    require_any_authenticated,
)
from app.control.routes._mapping import task_dto
from app.domain.services.task_service import TaskService
from app.presentation.schemas.task import (
    TaskResponse,
    TaskStatusUpdateRequest,
    TaskUpdateRequest,
)
from app.resource.database import get_db

router = APIRouter(prefix="/tasks", tags=["tasks"])


def _parse_status(raw: str) -> TaskStatus:
    try:
        return TaskStatus(raw)
    except ValueError as exc:
        raise ValidationError(
            f"Invalid status '{raw}' — expected ToDo, InProgress, or Done"
        ) from exc


@router.patch("/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: int,
    body: TaskUpdateRequest,
    principal: TokenPayload = Depends(require_admin_or_pm),
    db: Session = Depends(get_db),
) -> TaskResponse:
    return task_dto(
        TaskService(db).update(
            principal=principal,
            task_id=task_id,
            title=body.title,
            description=body.description,
            status=_parse_status(body.status) if body.status else None,
            assignee_id=body.assigneeId,
            due_date=body.dueDate,
            priority=body.priority,
        )
    )


@router.delete("/{task_id}")
def delete_task(
    task_id: int,
    principal: TokenPayload = Depends(require_admin_or_pm),
    db: Session = Depends(get_db),
) -> Response:
    TaskService(db).delete(principal=principal, task_id=task_id)
    return Response(status_code=204)


@router.patch("/{task_id}/status", response_model=TaskResponse)
def update_task_status(
    task_id: int,
    body: TaskStatusUpdateRequest,
    principal: TokenPayload = Depends(require_any_authenticated),
    db: Session = Depends(get_db),
) -> TaskResponse:
    # The full 4-step security pipeline runs here:
    #   1) JWT decode + DB rehydration in `require_any_authenticated`
    #   2) Role permission — TMs are allowed on this endpoint but the service
    #      enforces "only your own task"
    #   3) Tenant check — service loads the task filtered by company_id
    #   4) Resource ownership — service rejects if TM is not the assignee
    return task_dto(
        TaskService(db).update_status_as_assignee(
            principal=principal,
            task_id=task_id,
            new_status=_parse_status(body.status),
        )
    )

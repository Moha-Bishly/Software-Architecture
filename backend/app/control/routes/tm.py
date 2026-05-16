"""Control Layer Routes: Team Member self-service endpoints (/my/*, /invites/*)."""
from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.common.security import TokenPayload
from app.control.middleware.auth_middleware import require_any_authenticated
from app.control.routes._mapping import invite_dto, project_dto, task_dto
from app.domain.services.invite_service import InviteService
from app.domain.services.project_service import ProjectService
from app.domain.services.task_service import TaskService
from app.presentation.schemas.invite import InviteResponse
from app.presentation.schemas.project import ProjectResponse
from app.presentation.schemas.task import TaskResponse
from app.resource.database import get_db

router = APIRouter(tags=["me"])


@router.get("/my/tasks", response_model=list[TaskResponse])
def my_tasks(
    principal: TokenPayload = Depends(require_any_authenticated),
    db: Session = Depends(get_db),
) -> list[TaskResponse]:
    return [task_dto(t) for t in TaskService(db).my_tasks(principal=principal)]


@router.get("/my/projects", response_model=list[ProjectResponse])
def my_projects(
    principal: TokenPayload = Depends(require_any_authenticated),
    db: Session = Depends(get_db),
) -> list[ProjectResponse]:
    return [project_dto(p) for p in ProjectService(db).list_visible_to(principal)]


@router.get("/invites/my", response_model=list[InviteResponse])
def my_pending_invites(
    principal: TokenPayload = Depends(require_any_authenticated),
    db: Session = Depends(get_db),
) -> list[InviteResponse]:
    return [invite_dto(i) for i in InviteService(db).list_pending_for_me(principal)]


@router.patch("/invites/{invite_id}/accept", response_model=InviteResponse)
def accept_invite(
    invite_id: int,
    principal: TokenPayload = Depends(require_any_authenticated),
    db: Session = Depends(get_db),
) -> InviteResponse:
    return invite_dto(
        InviteService(db).accept(principal=principal, invite_id=invite_id)
    )


@router.patch("/invites/{invite_id}/reject", response_model=InviteResponse)
def reject_invite(
    invite_id: int,
    principal: TokenPayload = Depends(require_any_authenticated),
    db: Session = Depends(get_db),
) -> InviteResponse:
    return invite_dto(
        InviteService(db).reject(principal=principal, invite_id=invite_id)
    )

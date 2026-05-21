"""Control Layer Routes: PM & shared project endpoints (/projects/*).

Admin endpoints for projects also live in /admin/projects; this router covers
the PM-facing surface and project-scoped reads/writes for any authenticated
caller (further authorised inside the Domain layer).
"""
from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.common.security import TokenPayload
from app.control.middleware.auth_middleware import (
    require_admin_or_pm,
    require_any_authenticated,
)
from app.control.routes._mapping import project_dto, task_dto, user_dto
from app.domain.services.invite_service import InviteService
from app.domain.services.project_service import ProjectService
from app.domain.services.task_service import TaskService
from app.domain.services.user_service import UserService
from app.presentation.schemas.invite import PMInviteRequest, InviteResponse
from app.presentation.schemas.project import ProjectCreateRequest, ProjectResponse
from app.presentation.schemas.task import TaskCreateRequest, TaskResponse
from app.presentation.schemas.user import UserResponse, UserSearchResponse
from app.resource.database import get_db
from app.control.routes._mapping import invite_dto

router = APIRouter(tags=["projects"])


# ----------------------------------------------------------------------
# Projects
# ----------------------------------------------------------------------
@router.get("/projects", response_model=list[ProjectResponse])
def list_projects(
    principal: TokenPayload = Depends(require_any_authenticated),
    db: Session = Depends(get_db),
) -> list[ProjectResponse]:
    return [project_dto(p) for p in ProjectService(db).list_visible_to(principal)]


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def pm_create_project(
    body: ProjectCreateRequest,
    principal: TokenPayload = Depends(require_admin_or_pm),
    db: Session = Depends(get_db),
) -> ProjectResponse:
    return project_dto(
        ProjectService(db).create(
            principal=principal,
            name=body.name,
            description=body.description,
            pm_id=body.pmId,
        )
    )


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: int,
    principal: TokenPayload = Depends(require_any_authenticated),
    db: Session = Depends(get_db),
) -> ProjectResponse:
    return project_dto(
        ProjectService(db).get_for_principal(principal, project_id)
    )


# ----------------------------------------------------------------------
# Tasks within a project
# ----------------------------------------------------------------------
@router.get("/projects/{project_id}/tasks", response_model=list[TaskResponse])
def list_project_tasks(
    project_id: int,
    principal: TokenPayload = Depends(require_any_authenticated),
    db: Session = Depends(get_db),
) -> list[TaskResponse]:
    return [
        task_dto(t)
        for t in TaskService(db).list_for_project(principal=principal, project_id=project_id)
    ]


@router.post(
    "/projects/{project_id}/tasks", response_model=TaskResponse, status_code=201
)
def create_task(
    project_id: int,
    body: TaskCreateRequest,
    principal: TokenPayload = Depends(require_admin_or_pm),
    db: Session = Depends(get_db),
) -> TaskResponse:
    return task_dto(
        TaskService(db).create_in_project(
            principal=principal,
            project_id=project_id,
            title=body.title,
            description=body.description,
            assignee_id=body.assigneeId,
            due_date=body.dueDate,
            priority=body.priority or "Medium",
        )
    )


# ----------------------------------------------------------------------
# Members of a project
# ----------------------------------------------------------------------
@router.get("/projects/{project_id}/members", response_model=list[UserResponse])
def list_members(
    project_id: int,
    principal: TokenPayload = Depends(require_any_authenticated),
    db: Session = Depends(get_db),
) -> list[UserResponse]:
    return [
        user_dto(u)
        for u in ProjectService(db).list_members(principal=principal, project_id=project_id)
    ]


@router.delete("/projects/{project_id}/members/{user_id}")
def remove_member(
    project_id: int,
    user_id: int,
    principal: TokenPayload = Depends(require_admin_or_pm),
    db: Session = Depends(get_db),
) -> Response:
    ProjectService(db).remove_member(
        principal=principal, project_id=project_id, user_id=user_id
    )
    return Response(status_code=204)


@router.get("/projects/{project_id}/progress")
def project_progress(
    project_id: int,
    principal: TokenPayload = Depends(require_any_authenticated),
    db: Session = Depends(get_db),
) -> dict:
    tasks = TaskService(db).list_for_project(principal=principal, project_id=project_id)
    total = len(tasks)
    done = sum(1 for t in tasks if t.status == "Done")
    in_progress = sum(1 for t in tasks if t.status == "InProgress")
    return {
        "projectId": project_id,
        "total": total,
        "done": done,
        "inProgress": in_progress,
        "completion": round(done / total, 3) if total else 0.0,
    }


# ----------------------------------------------------------------------
# PM-side user search and invites (mirrors Admin search, but scoped)
# ----------------------------------------------------------------------
@router.get("/users/team-members", response_model=list[UserResponse])
def list_team_members_company(
    principal: TokenPayload = Depends(require_any_authenticated),
    db: Session = Depends(get_db),
) -> list[UserResponse]:
    return [user_dto(u) for u in UserService(db).list_team_members(principal=principal)]


@router.get("/users/search", response_model=UserSearchResponse)
def pm_search_user(
    email: str = Query(min_length=3),
    principal: TokenPayload = Depends(require_admin_or_pm),
    db: Session = Depends(get_db),
) -> UserSearchResponse:
    return UserSearchResponse(
        **UserService(db).search_by_email(principal=principal, email=email)
    )


pm_router = APIRouter(prefix="/pm", tags=["pm"])


@pm_router.post("/invites", response_model=InviteResponse, status_code=201)
def pm_send_invite(
    body: PMInviteRequest,
    principal: TokenPayload = Depends(require_admin_or_pm),
    db: Session = Depends(get_db),
) -> InviteResponse:
    # The service enforces "PM only" — Admins should use /admin/invites instead.
    return invite_dto(
        InviteService(db).pm_send(
            principal=principal,
            target_email=body.email,
            project_id=body.projectId,
        )
    )


@pm_router.delete("/invites/{invite_id}", response_model=InviteResponse)
def pm_cancel_invite(
    invite_id: int,
    principal: TokenPayload = Depends(require_admin_or_pm),
    db: Session = Depends(get_db),
) -> InviteResponse:
    return invite_dto(
        InviteService(db).pm_cancel(principal=principal, invite_id=invite_id)
    )

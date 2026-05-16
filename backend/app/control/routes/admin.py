"""Control Layer Routes: Admin-only endpoints (/admin/*)."""
from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.common.constants import Role
from app.common.security import TokenPayload
from app.control.middleware.auth_middleware import require_admin
from app.control.routes._mapping import (
    invite_dto,
    project_dto,
    user_dto,
)
from app.domain.services.invite_service import InviteService
from app.domain.services.project_service import ProjectService
from app.domain.services.user_service import UserService
from app.presentation.schemas.invite import AdminInviteRequest, InviteResponse
from app.presentation.schemas.project import (
    ProjectCreateRequest,
    ProjectReassignRequest,
    ProjectResponse,
)
from app.presentation.schemas.user import (
    ChangeRoleRequest,
    UserResponse,
    UserSearchResponse,
)
from app.resource.database import get_db

router = APIRouter(prefix="/admin", tags=["admin"])


# ----------------------------------------------------------------------
# Users
# ----------------------------------------------------------------------
@router.get("/users", response_model=list[UserResponse])
def list_users(
    principal: TokenPayload = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[UserResponse]:
    return [user_dto(u) for u in UserService(db).list_in_company(principal=principal)]


@router.get("/users/search", response_model=UserSearchResponse)
def search_user(
    email: str = Query(min_length=3),
    principal: TokenPayload = Depends(require_admin),
    db: Session = Depends(get_db),
) -> UserSearchResponse:
    return UserSearchResponse(
        **UserService(db).search_by_email(principal=principal, email=email)
    )


@router.patch("/users/{user_id}/role", response_model=UserResponse)
def change_role(
    user_id: int,
    body: ChangeRoleRequest,
    principal: TokenPayload = Depends(require_admin),
    db: Session = Depends(get_db),
) -> UserResponse:
    new_role = UserService.ensure_valid_role(body.role)
    return user_dto(
        UserService(db).change_role(
            principal=principal, user_id=user_id, new_role=new_role
        )
    )


@router.patch("/users/{user_id}/deactivate", response_model=UserResponse)
def deactivate_user(
    user_id: int,
    principal: TokenPayload = Depends(require_admin),
    db: Session = Depends(get_db),
) -> UserResponse:
    return user_dto(UserService(db).deactivate(principal=principal, user_id=user_id))


@router.delete("/users/{user_id}")
def remove_user(
    user_id: int,
    principal: TokenPayload = Depends(require_admin),
    db: Session = Depends(get_db),
) -> Response:
    UserService(db).remove_from_workspace(principal=principal, user_id=user_id)
    return Response(status_code=204)


# ----------------------------------------------------------------------
# Projects
# ----------------------------------------------------------------------
@router.get("/projects", response_model=list[ProjectResponse])
def list_projects(
    principal: TokenPayload = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[ProjectResponse]:
    return [project_dto(p) for p in ProjectService(db).list_visible_to(principal)]


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(
    body: ProjectCreateRequest,
    principal: TokenPayload = Depends(require_admin),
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


@router.delete("/projects/{project_id}")
def delete_project(
    project_id: int,
    principal: TokenPayload = Depends(require_admin),
    db: Session = Depends(get_db),
) -> Response:
    ProjectService(db).delete(principal=principal, project_id=project_id)
    return Response(status_code=204)


@router.patch("/projects/{project_id}/archive", response_model=ProjectResponse)
def archive_project(
    project_id: int,
    principal: TokenPayload = Depends(require_admin),
    db: Session = Depends(get_db),
) -> ProjectResponse:
    return project_dto(
        ProjectService(db).archive(principal=principal, project_id=project_id)
    )


@router.patch("/projects/{project_id}/reassign", response_model=ProjectResponse)
def reassign_project(
    project_id: int,
    body: ProjectReassignRequest,
    principal: TokenPayload = Depends(require_admin),
    db: Session = Depends(get_db),
) -> ProjectResponse:
    return project_dto(
        ProjectService(db).reassign_pm(
            principal=principal, project_id=project_id, new_pm_id=body.pmId
        )
    )


# ----------------------------------------------------------------------
# Invites
# ----------------------------------------------------------------------
@router.post("/invites", response_model=InviteResponse, status_code=201)
def send_invite(
    body: AdminInviteRequest,
    principal: TokenPayload = Depends(require_admin),
    db: Session = Depends(get_db),
) -> InviteResponse:
    role = UserService.ensure_valid_role(body.role)
    return invite_dto(
        InviteService(db).admin_send(
            principal=principal,
            target_email=body.email,
            role=role,
            project_id=body.projectId,
        )
    )


@router.get("/invites", response_model=list[InviteResponse])
def list_invites(
    principal: TokenPayload = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[InviteResponse]:
    return [invite_dto(i) for i in InviteService(db).list_for_company(principal)]


@router.delete("/invites/{invite_id}", response_model=InviteResponse)
def cancel_invite(
    invite_id: int,
    principal: TokenPayload = Depends(require_admin),
    db: Session = Depends(get_db),
) -> InviteResponse:
    return invite_dto(
        InviteService(db).admin_cancel(principal=principal, invite_id=invite_id)
    )


# ----------------------------------------------------------------------
# Reports
# ----------------------------------------------------------------------
@router.get("/reports")
def reports(
    principal: TokenPayload = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict:
    from app.resource.orm.project import Project as ProjectORM
    from app.resource.orm.task import Task as TaskORM

    proj_count = (
        db.query(ProjectORM).filter(ProjectORM.company_id == principal.company_id).count()
    )
    task_count = db.query(TaskORM).filter(TaskORM.company_id == principal.company_id).count()
    done_count = (
        db.query(TaskORM)
        .filter(TaskORM.company_id == principal.company_id, TaskORM.status == "Done")
        .count()
    )
    return {
        "companyId": principal.company_id,
        "projects": proj_count,
        "tasks": task_count,
        "doneTasks": done_count,
        "completionRate": round(done_count / task_count, 3) if task_count else 0.0,
    }

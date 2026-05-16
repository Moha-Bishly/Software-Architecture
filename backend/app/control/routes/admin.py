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
    from datetime import datetime, timedelta, timezone

    from app.resource.orm.invite import Invite as InviteORM
    from app.resource.orm.project import Project as ProjectORM
    from app.resource.orm.task import Task as TaskORM

    cid = principal.company_id
    week_ago = datetime.now(timezone.utc) - timedelta(days=7)

    active_projects = (
        db.query(ProjectORM)
        .filter(ProjectORM.company_id == cid, ProjectORM.status == "Active")
        .count()
    )
    open_tasks = (
        db.query(TaskORM)
        .filter(TaskORM.company_id == cid, TaskORM.status != "Done")
        .count()
    )
    done_this_week = (
        db.query(TaskORM)
        .filter(
            TaskORM.company_id == cid,
            TaskORM.status == "Done",
            TaskORM.updated_at >= week_ago,
        )
        .count()
    )
    pending_invites = (
        db.query(InviteORM)
        .filter(InviteORM.company_id == cid, InviteORM.status == "Pending")
        .count()
    )
    total_tasks = db.query(TaskORM).filter(TaskORM.company_id == cid).count()
    done_tasks = db.query(TaskORM).filter(TaskORM.company_id == cid, TaskORM.status == "Done").count()

    return {
        "companyId": cid,
        "activeProjects": active_projects,
        "openTasks": open_tasks,
        "doneThisWeek": done_this_week,
        "pendingInvites": pending_invites,
        "doneTasks": done_tasks,
        "tasks": total_tasks,
        "completionRate": round(done_tasks / total_tasks, 3) if total_tasks else 0.0,
    }


# ----------------------------------------------------------------------
# Activity feed
# ----------------------------------------------------------------------
@router.get("/activity")
def activity(
    principal: TokenPayload = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[dict]:
    from datetime import datetime, timedelta, timezone

    from sqlalchemy.orm import joinedload

    from app.resource.orm.invite import Invite as InviteORM
    from app.resource.orm.project import Project as ProjectORM
    from app.resource.orm.task import Task as TaskORM
    from app.resource.orm.user import User as UserORM

    cid = principal.company_id
    cutoff = datetime.now(timezone.utc) - timedelta(days=60)
    events: list[dict] = []

    # Invites
    invites = (
        db.query(InviteORM)
        .options(joinedload(InviteORM.from_user), joinedload(InviteORM.to_user))
        .filter(InviteORM.company_id == cid, InviteORM.sent_at >= cutoff)
        .order_by(InviteORM.sent_at.desc())
        .limit(20)
        .all()
    )
    for inv in invites:
        role_label = "Project Manager" if inv.role == "PM" else "Team Member"
        events.append({
            "type": "invite_sent",
            "actor": inv.from_user.name,
            "subject": inv.to_user.name,
            "detail": role_label,
            "ts": inv.sent_at,
        })
        if inv.responded_at and inv.status in ("Accepted", "Rejected"):
            events.append({
                "type": f"invite_{inv.status.lower()}",
                "actor": inv.to_user.name,
                "subject": role_label,
                "detail": "",
                "ts": inv.responded_at,
            })

    # Recently completed tasks (joined with project for context)
    task_rows = (
        db.query(TaskORM, ProjectORM)
        .join(ProjectORM, TaskORM.project_id == ProjectORM.id)
        .filter(
            TaskORM.company_id == cid,
            TaskORM.status == "Done",
            TaskORM.updated_at >= cutoff,
        )
        .order_by(TaskORM.updated_at.desc())
        .limit(10)
        .all()
    )
    for task, proj in task_rows:
        events.append({
            "type": "task_done",
            "actor": "",
            "subject": task.title,
            "detail": proj.name,
            "ts": task.updated_at,
        })

    # Recently created projects (joined with PM)
    proj_rows = (
        db.query(ProjectORM, UserORM)
        .join(UserORM, ProjectORM.pm_id == UserORM.id)
        .filter(ProjectORM.company_id == cid, ProjectORM.created_at >= cutoff)
        .order_by(ProjectORM.created_at.desc())
        .limit(5)
        .all()
    )
    for proj, pm in proj_rows:
        events.append({
            "type": "project_created",
            "actor": pm.name,
            "subject": proj.name,
            "detail": "",
            "ts": proj.created_at,
        })

    events.sort(key=lambda e: e["ts"], reverse=True)

    def fmt_ts(dt: datetime) -> str:
        now = datetime.now(timezone.utc)
        diff = now - dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else now - dt
        mins = int(diff.total_seconds() / 60)
        if mins < 1:
            return "just now"
        if mins < 60:
            return f"{mins}m ago"
        hrs = mins // 60
        if hrs < 24:
            return f"{hrs}h ago"
        return f"{mins // 1440}d ago"

    return [
        {
            "type": e["type"],
            "actor": e["actor"],
            "subject": e["subject"],
            "detail": e["detail"],
            "timeAgo": fmt_ts(e["ts"]),
        }
        for e in events[:15]
    ]

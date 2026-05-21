"""Helpers to map ORM objects → Pydantic response DTOs.

Centralised here so every route shapes responses identically; the Domain
layer never touches Presentation models and the Resource layer never
touches Pydantic.
"""
from __future__ import annotations

from app.presentation.schemas.invite import InviteResponse
from app.presentation.schemas.project import ProjectResponse
from app.presentation.schemas.task import TaskResponse
from app.presentation.schemas.user import UserResponse
from app.resource.orm.invite import Invite
from app.resource.orm.project import Project
from app.resource.orm.task import Task
from app.resource.orm.user import User


def user_dto(u: User) -> UserResponse:
    return UserResponse(
        id=u.id,
        name=u.name,
        email=u.email,
        role=u.role,
        companyId=u.company_id,
        isActive=u.is_active,
    )


def project_dto(p: Project) -> ProjectResponse:
    return ProjectResponse(
        id=p.id,
        name=p.name,
        description=p.description,
        pmId=p.pm_id,
        companyId=p.company_id,
        status=p.status,
        createdAt=p.created_at,
    )


def task_dto(t: Task) -> TaskResponse:
    return TaskResponse(
        id=t.id,
        title=t.title,
        description=t.description,
        status=t.status,
        priority=t.priority,
        projectId=t.project_id,
        assigneeId=t.assignee_id,
        companyId=t.company_id,
        dueDate=t.due_date,
        createdAt=t.created_at,
        updatedAt=t.updated_at,
    )


def _full_name(user: object) -> str:
    parts = [getattr(user, "name", "")]
    surname = getattr(user, "surname", None)
    if surname:
        parts.append(surname)
    return " ".join(p for p in parts if p)


def invite_dto(i: Invite) -> InviteResponse:
    return InviteResponse(
        id=i.id,
        fromUserId=i.from_user_id,
        fromUserName=_full_name(i.from_user),
        toUserId=i.to_user_id,
        toUserName=_full_name(i.to_user),
        toUserEmail=i.to_user.email,
        companyId=i.company_id,
        companyName=i.company.name,
        projectId=i.project_id,
        projectName=i.project.name if i.project else None,
        role=i.role,
        status=i.status,
        sentAt=i.sent_at,
        respondedAt=i.responded_at,
    )

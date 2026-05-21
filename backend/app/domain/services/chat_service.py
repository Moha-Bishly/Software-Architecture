"""Domain Service: project-scoped chat.

Access rules:
- Admin: can chat in any project belonging to their company.
- PM: can chat only in projects they own.
- Team Member: can chat only in projects they are a member of.

All three roles see the full message history for the project.
"""
from __future__ import annotations

from typing import Optional

from sqlalchemy.orm import Session

from app.common.constants import Role
from app.common.exceptions import ForbiddenError, NotFoundError, ValidationError
from app.common.security import TokenPayload
from app.resource.orm.chat_message import ChatMessage
from app.resource.orm.user import User
from app.resource.repositories.chat_repository import ChatRepository
from app.resource.repositories.project_member_repository import ProjectMemberRepository
from app.resource.repositories.project_repository import ProjectRepository
from app.resource.repositories.task_repository import TaskRepository
from app.resource.repositories.user_repository import UserRepository


class ChatService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.chat = ChatRepository(db)
        self.projects = ProjectRepository(db)
        self.members = ProjectMemberRepository(db)
        self.tasks = TaskRepository(db)
        self.users = UserRepository(db)

    def _assert_project_access(self, principal: TokenPayload, project_id: int) -> None:
        if principal.company_id is None:
            raise ForbiddenError("No active workspace")

        project = self.projects.get_in_company(project_id, principal.company_id)
        if not project:
            raise NotFoundError("Project not found")

        if principal.role is Role.ADMIN:
            return  # Admin can access any project in their company
        if principal.role is Role.PM:
            if project.pm_id != principal.user_id:
                raise ForbiddenError("PMs may only chat in their own projects")
            return
        # Team Member — must be a project member OR have a task assigned in the project
        is_member = self.members.exists(project_id=project_id, user_id=principal.user_id)
        has_task = self.tasks.has_task_in_project(user_id=principal.user_id, project_id=project_id)
        if not is_member and not has_task:
            raise ForbiddenError("You are not a member of this project")

    def list_messages(
        self,
        *,
        principal: TokenPayload,
        project_id: int,
        limit: int = 100,
        before_id: Optional[int] = None,
    ) -> list[dict]:
        self._assert_project_access(principal, project_id)
        messages = self.chat.list_for_project(
            project_id=project_id,
            company_id=principal.company_id,
            limit=limit,
            before_id=before_id,
        )
        return [self._enrich(m) for m in messages]

    def send_message(
        self,
        *,
        principal: TokenPayload,
        project_id: int,
        content: str,
    ) -> dict:
        if not content or not content.strip():
            raise ValidationError("Message cannot be empty")
        self._assert_project_access(principal, project_id)
        msg = self.chat.create(
            project_id=project_id,
            sender_id=principal.user_id,
            company_id=principal.company_id,
            content=content.strip(),
        )
        self.db.commit()
        return self._enrich(msg)

    def _enrich(self, msg: ChatMessage) -> dict:
        sender: Optional[User] = self.users.get(msg.sender_id)
        return {
            "id": msg.id,
            "projectId": msg.project_id,
            "senderId": msg.sender_id,
            "senderName": sender.name if sender else "Unknown",
            "senderSurname": sender.surname if sender else None,
            "senderAvatar": sender.avatar if sender else None,
            "senderRole": sender.role if sender else "",
            "content": msg.content,
            "createdAt": msg.created_at,
        }

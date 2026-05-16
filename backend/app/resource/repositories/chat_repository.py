"""Resource Layer Repository: Chat message persistence."""
from __future__ import annotations

from typing import Optional

from sqlalchemy.orm import Session

from app.resource.orm.chat_message import ChatMessage


class ChatRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list_for_project(
        self, *, project_id: int, company_id: int, limit: int = 100, before_id: Optional[int] = None
    ) -> list[ChatMessage]:
        q = (
            self.db.query(ChatMessage)
            .filter(
                ChatMessage.project_id == project_id,
                ChatMessage.company_id == company_id,
            )
        )
        if before_id is not None:
            q = q.filter(ChatMessage.id < before_id)
        return q.order_by(ChatMessage.created_at.asc()).limit(limit).all()

    def create(
        self, *, project_id: int, sender_id: int, company_id: int, content: str
    ) -> ChatMessage:
        msg = ChatMessage(
            project_id=project_id,
            sender_id=sender_id,
            company_id=company_id,
            content=content,
        )
        self.db.add(msg)
        self.db.flush()
        return msg

    def count_new_since(self, *, project_id: int, company_id: int, after_id: int) -> int:
        return (
            self.db.query(ChatMessage)
            .filter(
                ChatMessage.project_id == project_id,
                ChatMessage.company_id == company_id,
                ChatMessage.id > after_id,
            )
            .count()
        )

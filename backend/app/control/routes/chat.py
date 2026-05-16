"""Control Layer Routes: project-scoped chat (/projects/:id/chat)."""
from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.common.security import TokenPayload
from app.control.middleware.auth_middleware import require_any_authenticated
from app.domain.services.chat_service import ChatService
from app.presentation.schemas.chat import ChatMessageResponse, SendMessageRequest
from app.resource.database import get_db

router = APIRouter(tags=["chat"])


@router.get("/projects/{project_id}/chat", response_model=list[ChatMessageResponse])
def list_messages(
    project_id: int,
    limit: int = Query(default=100, le=200),
    before_id: Optional[int] = Query(default=None),
    principal: TokenPayload = Depends(require_any_authenticated),
    db: Session = Depends(get_db),
) -> list[ChatMessageResponse]:
    messages = ChatService(db).list_messages(
        principal=principal,
        project_id=project_id,
        limit=limit,
        before_id=before_id,
    )
    return [ChatMessageResponse(**m) for m in messages]


@router.post(
    "/projects/{project_id}/chat",
    response_model=ChatMessageResponse,
    status_code=201,
)
def send_message(
    project_id: int,
    body: SendMessageRequest,
    principal: TokenPayload = Depends(require_any_authenticated),
    db: Session = Depends(get_db),
) -> ChatMessageResponse:
    msg = ChatService(db).send_message(
        principal=principal,
        project_id=project_id,
        content=body.content,
    )
    return ChatMessageResponse(**msg)

"""Presentation Layer DTOs for chat endpoints."""
from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class SendMessageRequest(BaseModel):
    content: str = Field(min_length=1, max_length=4000)


class ChatMessageResponse(BaseModel):
    id: int
    projectId: int
    senderId: int
    senderName: str
    senderSurname: Optional[str]
    senderAvatar: Optional[str]
    senderRole: str
    content: str
    createdAt: datetime

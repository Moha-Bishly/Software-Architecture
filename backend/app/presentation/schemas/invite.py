"""Presentation Layer DTOs for invite endpoints."""
from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, EmailStr


class AdminInviteRequest(BaseModel):
    email: EmailStr
    role: str  # "PM" or "TeamMember"
    projectId: Optional[int] = None


class PMInviteRequest(BaseModel):
    email: EmailStr
    projectId: int


class InviteResponse(BaseModel):
    id: int
    fromUserId: int
    fromUserName: str
    toUserId: int
    toUserName: str
    toUserEmail: str
    companyId: int
    companyName: str
    projectId: Optional[int]
    projectName: Optional[str]
    role: str
    status: str
    sentAt: datetime
    respondedAt: Optional[datetime]

"""Presentation Layer DTOs for user-management endpoints."""
from __future__ import annotations

from typing import Optional

from pydantic import BaseModel, EmailStr


class UserResponse(BaseModel):
    id: int
    name: str
    email: str
    role: str
    companyId: Optional[int]
    isActive: bool


class UserSearchResponse(BaseModel):
    status: str  # not_found | available | in_workspace | unavailable
    user: Optional[dict] = None


class ChangeRoleRequest(BaseModel):
    role: str  # "PM" or "TeamMember"


class InviteSearchQuery(BaseModel):
    email: EmailStr

"""Presentation Layer DTOs for profile endpoints."""
from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class ProfileResponse(BaseModel):
    id: int
    name: str
    surname: Optional[str]
    email: str
    role: str
    companyId: Optional[int]
    avatar: Optional[str]
    isActive: bool
    createdAt: datetime


class UpdateProfileRequest(BaseModel):
    name: Optional[str] = None
    surname: Optional[str] = None
    avatar: Optional[str] = None  # base64 data URI, e.g. "data:image/png;base64,..."

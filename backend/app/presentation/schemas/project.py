"""Presentation Layer DTOs for project endpoints."""
from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class ProjectCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    description: Optional[str] = None
    pmId: Optional[int] = None


class ProjectReassignRequest(BaseModel):
    pmId: int


class ProjectResponse(BaseModel):
    id: int
    name: str
    description: Optional[str]
    pmId: int
    companyId: int
    status: str
    createdAt: datetime

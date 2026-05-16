"""Presentation Layer DTOs for task endpoints."""
from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class TaskCreateRequest(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    description: Optional[str] = None
    assigneeId: Optional[int] = None
    dueDate: Optional[datetime] = None
    priority: Optional[str] = "Medium"  # Low | Medium | High


class TaskUpdateRequest(BaseModel):
    title: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = None
    status: Optional[str] = None  # ToDo | InProgress | Done
    assigneeId: Optional[int] = None
    dueDate: Optional[datetime] = None
    priority: Optional[str] = None  # Low | Medium | High


class TaskStatusUpdateRequest(BaseModel):
    status: str  # ToDo | InProgress | Done


class TaskResponse(BaseModel):
    id: int
    title: str
    description: Optional[str]
    status: str
    priority: str
    projectId: int
    assigneeId: Optional[int]
    companyId: int
    dueDate: Optional[datetime]
    createdAt: datetime
    updatedAt: datetime

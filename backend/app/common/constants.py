"""Common Layer: shared enums and constants used across all layers."""
from __future__ import annotations

from enum import Enum


class Role(str, Enum):
    ADMIN = "Admin"
    PM = "PM"
    TEAM_MEMBER = "TeamMember"


class TaskStatus(str, Enum):
    TODO = "ToDo"
    IN_PROGRESS = "InProgress"
    DONE = "Done"


class InviteStatus(str, Enum):
    PENDING = "Pending"
    ACCEPTED = "Accepted"
    REJECTED = "Rejected"
    CANCELLED = "Cancelled"


class ProjectStatus(str, Enum):
    ACTIVE = "Active"
    ARCHIVED = "Archived"


class TaskPriority(str, Enum):
    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"

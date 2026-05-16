"""Resource Layer: SQLAlchemy engine, session factory and declarative base.

This module owns all database connection state. Higher layers obtain a
``Session`` via the ``get_db`` FastAPI dependency and must never construct
their own engine or session.
"""
from __future__ import annotations

from typing import Iterator

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.common.config import settings


engine = create_engine(settings.DATABASE_URL, pool_pre_ping=True, future=True)

SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, future=True)


class Base(DeclarativeBase):
    """Single declarative base shared by every ORM model."""


def get_db() -> Iterator[Session]:
    """FastAPI dependency that yields a request-scoped Session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db() -> None:
    """Create all tables. Used on startup and by the seed script.

    In a real deployment Alembic migrations would replace this call, but for
    a course project ``create_all`` keeps the bootstrap surface tiny.
    """
    # Importing here ensures every ORM class is registered on ``Base.metadata``
    # before ``create_all`` runs.
    from app.resource.orm import (  # noqa: F401
        chat_message,
        company,
        invite,
        project,
        project_member,
        task,
        user,
    )

    Base.metadata.create_all(bind=engine)

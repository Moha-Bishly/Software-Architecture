"""FastAPI application entrypoint — wires the four backend layers together.

Layer composition:
    Presentation (Pydantic schemas)
            │ DTOs in/out
            ▼
    Control      (FastAPI routes + middleware in app/control/*)
            │ TokenPayload
            ▼
    Domain       (services in app/domain/services/*)
            │ ORM objects
            ▼
    Resource     (SQLAlchemy + repositories in app/resource/*)

Common (config, security, exceptions, constants) is referenced by all four.
"""
from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.common.config import settings
from app.control.middleware.error_handlers import register_exception_handlers
from app.control.routes import admin as admin_routes
from app.control.routes import auth as auth_routes
from app.control.routes import chat as chat_routes
from app.control.routes import profile as profile_routes
from app.control.routes import projects as projects_routes
from app.control.routes import tasks as tasks_routes
from app.control.routes import tm as tm_routes
from app.resource.database import init_db


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


app = FastAPI(title=settings.PROJECT_NAME, lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

register_exception_handlers(app)

# Order doesn't matter for routing correctness because every router has a
# distinct prefix; this order is just the logical reading order.
app.include_router(auth_routes.router)
app.include_router(admin_routes.router)
app.include_router(profile_routes.router)
app.include_router(projects_routes.router)
app.include_router(projects_routes.pm_router)
app.include_router(tasks_routes.router)
app.include_router(tm_routes.router)
app.include_router(chat_routes.router)


@app.get("/health", tags=["meta"])
def health() -> dict:
    return {"status": "ok", "service": settings.PROJECT_NAME}

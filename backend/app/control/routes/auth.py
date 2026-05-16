"""Control Layer Routes: public authentication endpoints."""
from __future__ import annotations

from fastapi import APIRouter, Depends
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.common.security import TokenPayload
from app.control.middleware.auth_middleware import require_any_authenticated
from app.domain.services.auth_service import AuthService
from app.presentation.schemas.auth import AuthResponse, LoginRequest, RegisterAdminRequest, RegisterRequest
from app.resource.database import get_db

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=AuthResponse, status_code=201)
def register(body: RegisterRequest, db: Session = Depends(get_db)) -> AuthResponse:
    result = AuthService(db).register(
        name=body.name, email=body.email, password=body.password
    )
    return AuthResponse(
        token=result.token,
        userId=result.user_id,
        email=result.email,
        role=result.role.value,
        companyId=result.company_id,
        name=result.name,
    )


@router.post("/register-admin", response_model=AuthResponse, status_code=201)
def register_admin(body: RegisterAdminRequest, db: Session = Depends(get_db)) -> AuthResponse:
    result = AuthService(db).register_admin(
        name=body.name,
        email=body.email,
        password=body.password,
        company_name=body.companyName,
    )
    return AuthResponse(
        token=result.token,
        userId=result.user_id,
        email=result.email,
        role=result.role.value,
        companyId=result.company_id,
        name=result.name,
    )


@router.post("/login", response_model=AuthResponse)
def login(body: LoginRequest, db: Session = Depends(get_db)) -> AuthResponse:
    result = AuthService(db).login(email=body.email, password=body.password)
    return AuthResponse(
        token=result.token,
        userId=result.user_id,
        email=result.email,
        role=result.role.value,
        companyId=result.company_id,
        name=result.name,
    )


@router.post("/logout")
def logout(_: TokenPayload = Depends(require_any_authenticated)) -> Response:
    return Response(status_code=204)


@router.get("/me", response_model=AuthResponse)
def me(principal: TokenPayload = Depends(require_any_authenticated)) -> AuthResponse:
    # Useful for the frontend to revalidate identity after page reload.
    return AuthResponse(
        token="",  # client already has it
        userId=principal.user_id,
        email=principal.email,
        role=principal.role.value,
        companyId=principal.company_id,
        name="",  # frontend keeps the name in local state
    )

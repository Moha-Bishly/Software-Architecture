"""Control Layer Routes: user profile (/profile)."""
from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.common.security import TokenPayload
from app.control.middleware.auth_middleware import require_any_authenticated
from app.domain.services.profile_service import ProfileService
from app.presentation.schemas.profile import ProfileResponse, UpdateProfileRequest
from app.resource.database import get_db
from app.resource.orm.user import User

router = APIRouter(prefix="/profile", tags=["profile"])


def _profile_dto(u: User) -> ProfileResponse:
    return ProfileResponse(
        id=u.id,
        name=u.name,
        surname=u.surname,
        email=u.email,
        role=u.role,
        companyId=u.company_id,
        avatar=u.avatar,
        isActive=u.is_active,
        createdAt=u.created_at,
    )


@router.get("", response_model=ProfileResponse)
def get_profile(
    principal: TokenPayload = Depends(require_any_authenticated),
    db: Session = Depends(get_db),
) -> ProfileResponse:
    return _profile_dto(ProfileService(db).get_my_profile(principal))


@router.patch("", response_model=ProfileResponse)
def update_profile(
    body: UpdateProfileRequest,
    principal: TokenPayload = Depends(require_any_authenticated),
    db: Session = Depends(get_db),
) -> ProfileResponse:
    return _profile_dto(
        ProfileService(db).update_my_profile(
            principal=principal,
            name=body.name,
            surname=body.surname,
            avatar=body.avatar,
        )
    )

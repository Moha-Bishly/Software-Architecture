"""Domain Service: user profile reads and self-updates."""
from __future__ import annotations

from typing import Optional

from sqlalchemy.orm import Session

from app.common.exceptions import NotFoundError, ValidationError
from app.common.security import TokenPayload
from app.resource.orm.user import User
from app.resource.repositories.user_repository import UserRepository

MAX_AVATAR_BYTES = 2 * 1024 * 1024  # 2 MB base64 string limit


class ProfileService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.users = UserRepository(db)

    def get_my_profile(self, principal: TokenPayload) -> User:
        user = self.users.get(principal.user_id)
        if not user:
            raise NotFoundError("User not found")
        return user

    def update_my_profile(
        self,
        *,
        principal: TokenPayload,
        name: Optional[str],
        surname: Optional[str],
        avatar: Optional[str],
    ) -> User:
        user = self.users.get(principal.user_id)
        if not user:
            raise NotFoundError("User not found")

        if name is not None:
            name = name.strip()
            if not name:
                raise ValidationError("Name cannot be empty")
            user.name = name

        if surname is not None:
            user.surname = surname.strip() or None

        if avatar is not None:
            if len(avatar) > MAX_AVATAR_BYTES:
                raise ValidationError("Profile picture is too large (max 2 MB)")
            if avatar and not avatar.startswith("data:image/"):
                raise ValidationError("Avatar must be a valid image data URI")
            user.avatar = avatar or None

        self.db.flush()
        self.db.commit()
        return user

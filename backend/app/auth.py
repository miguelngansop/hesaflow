"""Who is calling, and which workspace they may touch.

Two ways in:
- the web app sends the Supabase session token (`Authorization: Bearer …`);
- another system sends the API key of one instance (`X-API-Key: …`).

The workspace always comes from the database, never from the request or the token.
"""

import logging
import uuid
from dataclasses import dataclass
from functools import lru_cache
from typing import Annotated, Literal

import jwt
from fastapi import Depends, Header
from sqlalchemy.orm import Session

from app.config import DEMO_TENANT_ID, DEMO_USER_EMAIL, DEMO_USER_ID, settings
from app.errors import Forbidden, NotFound, Unauthenticated
from app.models import TenantMembership, get_db
from app.services import api_keys

logger = logging.getLogger(__name__)

Scope = Literal["read", "write", "delete"]
Db = Annotated[Session, Depends(get_db)]


@dataclass(frozen=True)
class User:
    id: uuid.UUID
    email: str | None = None


@dataclass(frozen=True)
class Caller:
    tenant_id: uuid.UUID
    # Never changes: used to count requests.
    id: str
    # Shown to people in the activity log.
    actor: str
    email: str | None = None
    is_api_key: bool = False


@lru_cache(maxsize=1)
def _jwks_client() -> jwt.PyJWKClient:
    return jwt.PyJWKClient(
        f"{settings.supabase_url}/auth/v1/.well-known/jwks.json", cache_keys=True, lifespan=3600
    )


def verify_token(token: str) -> dict:
    """Checks the signature, the expiry and the audience of a Supabase token."""
    if jwt.get_unverified_header(token).get("alg") == "HS256":
        if not settings.supabase_jwt_secret:
            raise jwt.InvalidTokenError("HS256 token, but SUPABASE_JWT_SECRET is not set")
        key, algorithms = settings.supabase_jwt_secret, ["HS256"]
    else:
        key, algorithms = _jwks_client().get_signing_key_from_jwt(token).key, ["ES256", "RS256"]
    return jwt.decode(
        token,
        key,
        algorithms=algorithms,
        audience=settings.supabase_jwt_aud,
        options={"require": ["exp", "sub"]},
    )


def current_user(authorization: Annotated[str | None, Header()] = None) -> User:
    """A signed-in user, with or without a workspace."""
    if settings.demo_mode:
        return User(DEMO_USER_ID, DEMO_USER_EMAIL)
    scheme, _, token = (authorization or "").partition(" ")
    if scheme.lower() != "bearer" or not token:
        raise Unauthenticated("Authentification requise.")
    try:
        claims = verify_token(token)
        return User(uuid.UUID(claims["sub"]), claims.get("email"))
    except (jwt.PyJWTError, ValueError) as error:
        # Also covers an unreachable key server: in doubt, the door stays closed.
        logger.warning("Token refused: %s", type(error).__name__)
        raise Unauthenticated("Session invalide ou expirée.") from error


def _member(tenant_id: uuid.UUID, user: User) -> Caller:
    return Caller(tenant_id, str(user.id), user.email or str(user.id), user.email)


def current_member(user: Annotated[User, Depends(current_user)], db: Db) -> Caller:
    """A signed-in user, in their workspace."""
    if settings.demo_mode:
        return _member(DEMO_TENANT_ID, user)
    membership = db.get(TenantMembership, user.id)
    if membership is None:
        raise Forbidden("Aucun espace de travail n'est associé à ce compte.")
    return _member(membership.tenant_id, user)


def instance_access(scope: Scope):
    """A member, or the API key of the instance named in the path with this scope."""

    def dependency(
        instance_id: int,
        db: Db,
        x_api_key: Annotated[str | None, Header()] = None,
        authorization: Annotated[str | None, Header()] = None,
    ) -> Caller:
        if x_api_key is None:
            return current_member(current_user(authorization), db)
        key = api_keys.authenticate(db, x_api_key)
        if key.instance_id != instance_id:
            raise NotFound("Instance introuvable.")
        if scope not in key.scopes:
            raise Forbidden(f"Cette clé n'a pas le droit « {scope} ».")
        return Caller(
            key.tenant_id, f"api-key:{key.id}", f"Clé API {key.key_prefix}…", is_api_key=True
        )

    return dependency


Member = Annotated[Caller, Depends(current_member)]
InstanceReader = Annotated[Caller, Depends(instance_access("read"))]
InstanceWriter = Annotated[Caller, Depends(instance_access("write"))]
InstanceDeleter = Annotated[Caller, Depends(instance_access("delete"))]

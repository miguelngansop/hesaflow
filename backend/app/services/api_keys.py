"""API keys. A key opens one instance, within its scopes and its hourly limit."""

import hashlib
import secrets
import uuid

from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app import rate_limit
from app.errors import NotFound, Unauthenticated
from app.models import InstanceAPIKey
from app.models.mixins import utcnow
from app.schemas.integration import ApiKeyCreate, ApiKeyUpdate
from app.services import instances

PREFIX = "hf_live_"


def _hash(key: str) -> str:
    # The key is 256 random bits, not a password: a fast hash is safe and can be indexed.
    return hashlib.sha256(key.encode()).hexdigest()


def _owned(tenant_id: uuid.UUID, instance_id: int):
    return select(InstanceAPIKey).where(
        InstanceAPIKey.tenant_id == tenant_id, InstanceAPIKey.instance_id == instance_id
    )


def list_for(db: Session, tenant_id: uuid.UUID, instance_id: int) -> list[InstanceAPIKey]:
    instances.get(db, tenant_id, instance_id)
    query = _owned(tenant_id, instance_id).order_by(InstanceAPIKey.created_at.desc())
    return list(db.scalars(query))


def get(db: Session, tenant_id: uuid.UUID, instance_id: int, key_id: int) -> InstanceAPIKey:
    key = db.scalar(_owned(tenant_id, instance_id).where(InstanceAPIKey.id == key_id))
    if key is None:
        raise NotFound("Clé API introuvable.")
    return key


def create(
    db: Session, tenant_id: uuid.UUID, instance_id: int, data: ApiKeyCreate
) -> tuple[InstanceAPIKey, str]:
    """Returns the row and the key itself, which cannot be read again afterwards."""
    instances.get(db, tenant_id, instance_id)
    secret = PREFIX + secrets.token_hex(32)
    key = InstanceAPIKey(
        tenant_id=tenant_id,
        instance_id=instance_id,
        key_prefix=secret[:12],
        key_hash=_hash(secret),
        scopes=sorted(data.scopes),
        **data.model_dump(exclude={"scopes"}),
    )
    db.add(key)
    db.commit()
    return key, secret


def change(
    db: Session, tenant_id: uuid.UUID, instance_id: int, key_id: int, data: ApiKeyUpdate
) -> InstanceAPIKey:
    key = get(db, tenant_id, instance_id, key_id)
    for name, value in data.model_dump(exclude_unset=True).items():
        if name == "expires_at" or value is not None:
            setattr(key, name, sorted(value) if name == "scopes" else value)
    db.commit()
    return key


def delete(db: Session, tenant_id: uuid.UUID, instance_id: int, key_id: int) -> None:
    db.delete(get(db, tenant_id, instance_id, key_id))
    db.commit()


def authenticate(db: Session, secret: str) -> InstanceAPIKey:
    key = db.scalar(select(InstanceAPIKey).where(InstanceAPIKey.key_hash == _hash(secret)))
    if key is None or not key.is_active or (key.expires_at and key.expires_at <= utcnow()):
        raise Unauthenticated("Clé API invalide, désactivée ou expirée.")
    rate_limit.check("api-key", str(key.id), key.rate_limit_per_hour, 3600)
    # Counted by the database, so that two calls at once are both counted.
    db.execute(
        update(InstanceAPIKey)
        .where(InstanceAPIKey.id == key.id)
        .values(
            usage_count=InstanceAPIKey.usage_count + 1,
            last_used_at=utcnow(),
            updated_at=InstanceAPIKey.updated_at,
        )
    )
    db.commit()
    return key

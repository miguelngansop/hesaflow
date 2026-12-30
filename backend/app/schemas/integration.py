from datetime import datetime
from typing import Annotated, Literal

from pydantic import AwareDatetime, BaseModel, Field, HttpUrl, StringConstraints

from app.schemas import FromModel, Name

Scope = Literal["read", "write", "delete"]


class ApiKeyCreate(BaseModel):
    key_name: Name
    scopes: set[Scope] = Field(min_length=1)
    rate_limit_per_hour: int = Field(1000, ge=1, le=100_000)
    expires_at: AwareDatetime | None = None


class ApiKeyUpdate(BaseModel):
    key_name: Name | None = None
    scopes: set[Scope] | None = Field(None, min_length=1)
    is_active: bool | None = None
    rate_limit_per_hour: int | None = Field(None, ge=1, le=100_000)
    expires_at: AwareDatetime | None = None


class ApiKeyOut(FromModel):
    id: int
    instance_id: int
    key_name: str
    key_prefix: str
    scopes: list[Scope]
    is_active: bool
    rate_limit_per_hour: int
    usage_count: int
    last_used_at: datetime | None
    expires_at: datetime | None
    created_at: datetime
    updated_at: datetime


class ApiKeyCreated(ApiKeyOut):
    # Shown once: only a hash is stored.
    key_secret: str


class ApiKeyList(BaseModel):
    api_keys: list[ApiKeyOut]


class WebhookIn(BaseModel):
    url: HttpUrl
    # Left out: the current secret is kept.
    secret: Annotated[str, StringConstraints(min_length=16, max_length=200)] | None = None
    enabled: bool = True


class WebhookOut(BaseModel):
    url: str
    enabled: bool
    has_secret: bool


class WebhookTestOut(BaseModel):
    delivered: bool
    status_code: int | None
    error: str | None

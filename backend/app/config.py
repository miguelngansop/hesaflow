"""Application settings, read from the environment (or a local `.env` file).

The process refuses to start when production settings are missing: a clear failure
at boot is better than an API that runs with the wrong database or without auth.
"""

import uuid
from functools import cached_property
from pathlib import Path
from typing import Literal

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# Owner of the templates every tenant can read. Nobody belongs to this tenant.
SYSTEM_TENANT_ID = uuid.UUID("00000000-0000-0000-0000-000000000000")

# Workspace and user of the local demo (DEMO_MODE=true). Fixed so the front end,
# the seed script and the API agree without any sign-in.
DEMO_TENANT_ID = uuid.UUID("00000000-0000-4000-8000-0000000000aa")
DEMO_USER_ID = uuid.UUID("00000000-0000-4000-8000-000000000001")
DEMO_USER_EMAIL = "demo@hesaflow.example"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # --- Runtime ---
    debug: bool = False
    demo_mode: bool = False
    log_level: str = "INFO"
    # Public address of the web app: allowed by CORS and used by Stripe redirects.
    app_url: str = "http://localhost:5173"
    cors_origins: str = ""

    # --- Data ---
    database_url: str = ""
    redis_url: str = "redis://localhost:6379/0"
    rate_limit_enabled: bool = True
    # Runs background tasks inside the request instead of sending them to a worker.
    run_tasks_inline: bool = False

    # --- Files ---
    storage_backend: Literal["supabase", "local"] = "supabase"
    local_storage_dir: Path = Path("./storage")
    max_file_size_mb: int = 10

    # --- Supabase (authentication and file storage) ---
    supabase_url: str = ""
    supabase_service_role_key: str = ""
    supabase_bucket: str = "documents"
    # Only for projects that still sign tokens with a shared secret (HS256).
    supabase_jwt_secret: str = ""
    supabase_jwt_aud: str = "authenticated"

    # --- AI providers (Anthropic is used first when both keys are set) ---
    anthropic_api_key: str = ""
    anthropic_model: str = "claude-opus-4-8"
    openai_api_key: str = ""
    openai_model: str = "gpt-4o"

    # --- Stripe ---
    stripe_secret_key: str = ""
    stripe_webhook_secret: str = ""
    stripe_price_pro: str = ""
    stripe_price_enterprise: str = ""

    # --- Email ---
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_username: str = ""
    smtp_password: str = ""
    smtp_use_tls: bool = True
    demo_notify_email: str = ""

    @model_validator(mode="after")
    def _check_consistency(self) -> "Settings":
        if self.demo_mode:
            if not self.debug:
                raise ValueError(
                    "DEMO_MODE turns authentication off: it only starts with DEBUG=true."
                )
            self.storage_backend = "local"
            self.run_tasks_inline = True
            self.rate_limit_enabled = False
            self.database_url = self.database_url or "sqlite:///./demo.db"

        if not self.database_url:
            raise ValueError("DATABASE_URL is required.")

        if not self.debug:
            missing = [
                name
                for name in ("supabase_url", "supabase_service_role_key")
                if not getattr(self, name)
            ]
            if missing:
                raise ValueError(f"Missing in production: {', '.join(missing).upper()}")
        return self

    @cached_property
    def allowed_origins(self) -> list[str]:
        origins = [self.app_url, *self.cors_origins.split(",")]
        return [origin.strip().rstrip("/") for origin in origins if origin.strip()]

    @cached_property
    def stripe_prices(self) -> dict[str, str]:
        """Plan code -> Stripe price id, for the plans on sale."""
        prices = {"pro": self.stripe_price_pro, "enterprise": self.stripe_price_enterprise}
        return {plan: price for plan, price in prices.items() if price}

    @property
    def max_file_size(self) -> int:
        return self.max_file_size_mb * 1024 * 1024


settings = Settings()

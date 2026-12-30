"""Alembic environment. The database address comes from the application settings."""

from alembic import context

from app.config import settings
from app.models import Base
from app.models.database import engine

target_metadata = Base.metadata


def run_offline() -> None:
    """Writes the SQL instead of running it: `alembic upgrade head --sql`."""
    context.configure(
        url=settings.database_url, target_metadata=target_metadata, literal_binds=True
    )
    with context.begin_transaction():
        context.run_migrations()


def run_online() -> None:
    with engine.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            # SQLite cannot alter a table in place.
            render_as_batch=connection.dialect.name == "sqlite",
        )
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_offline()
else:
    run_online()

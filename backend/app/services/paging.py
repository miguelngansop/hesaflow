from dataclasses import dataclass
from typing import Annotated, Any

from fastapi import Depends, Query
from sqlalchemy import Select, func, select
from sqlalchemy.orm import Session


@dataclass(frozen=True)
class Paging:
    page: int
    per_page: int

    def run(self, db: Session, query: Select, key: str) -> dict[str, Any]:
        """The rows of this page under `key`, with the totals the interface needs."""
        total = db.scalar(select(func.count()).select_from(query.order_by(None).subquery())) or 0
        rows = db.scalars(query.offset((self.page - 1) * self.per_page).limit(self.per_page))
        return {
            key: list(rows.unique()),
            "total": total,
            "page": self.page,
            "per_page": self.per_page,
            "total_pages": -(-total // self.per_page),
        }


def _paging(
    page: Annotated[int, Query(ge=1)] = 1,
    per_page: Annotated[int, Query(ge=1, le=100)] = 20,
) -> Paging:
    return Paging(page, per_page)


PagingParams = Annotated[Paging, Depends(_paging)]


def contains(text: str) -> str:
    """LIKE pattern for a plain text search: `%` and `_` typed by the user are ordinary."""
    escaped = text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    return f"%{escaped}%"

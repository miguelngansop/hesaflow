"""Request and response bodies of the API."""

from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, StringConstraints

Status = Literal["draft", "active", "inactive"]
Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=255)]


class FromModel(BaseModel):
    """Response built from a database row."""

    model_config = ConfigDict(from_attributes=True)


class PageInfo(BaseModel):
    total: int
    page: int
    per_page: int
    total_pages: int

"""Instances, for the web app only. What an API key can do is in `instance_api`."""

from typing import Annotated

from fastapi import APIRouter, Query

from app.auth import Db, Member
from app.models import InstanceActivity
from app.schemas import Status
from app.schemas.instance import (
    ActivityPage,
    ExtractionOut,
    ExtractionUpdate,
    InstanceCreate,
    InstanceOut,
    InstancePage,
    InstanceUpdate,
    RecentActivities,
)
from app.services import extractions, instances
from app.services.paging import PagingParams

router = APIRouter(tags=["instances"])


@router.get("/instances", response_model=InstancePage)
def list_instances(
    caller: Member,
    db: Db,
    paging: PagingParams,
    status: Status | None = None,
    category: str | None = None,
    search: Annotated[str | None, Query(max_length=200)] = None,
):
    query = instances.search(caller.tenant_id, status, category, search)
    return paging.run(db, query, "instances")


@router.post("/instances", response_model=InstanceOut, status_code=201)
def create_instance(template_id: int, data: InstanceCreate, caller: Member, db: Db):
    return instances.create(db, caller.tenant_id, caller.actor, template_id, data)


@router.put("/instances/{instance_id}", response_model=InstanceOut)
def update_instance(instance_id: int, data: InstanceUpdate, caller: Member, db: Db):
    return instances.update(db, caller.tenant_id, instance_id, caller.actor, data)


@router.delete("/instances/{instance_id}", status_code=204)
def delete_instance(instance_id: int, caller: Member, db: Db) -> None:
    instances.delete(db, caller.tenant_id, instance_id)


@router.get("/instances/{instance_id}/activities", response_model=ActivityPage)
def list_activities(instance_id: int, caller: Member, db: Db, paging: PagingParams):
    instances.get(db, caller.tenant_id, instance_id)
    query = instances.activities(caller.tenant_id).where(
        InstanceActivity.instance_id == instance_id
    )
    return paging.run(db, query, "activities")


@router.get("/activities/recent", response_model=RecentActivities)
def recent_activities(caller: Member, db: Db, limit: Annotated[int, Query(ge=1, le=100)] = 20):
    return {"activities": db.scalars(instances.activities(caller.tenant_id).limit(limit)).all()}


@router.put("/extractions/{extraction_id}", response_model=ExtractionOut)
def correct_extraction(extraction_id: int, data: ExtractionUpdate, caller: Member, db: Db):
    """Saves what a person corrected or approved."""
    return extractions.correct(db, caller.tenant_id, extraction_id, caller.actor, data)

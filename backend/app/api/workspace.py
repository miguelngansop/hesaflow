"""The user's workspace, plan and invoices."""

from typing import Annotated

from fastapi import APIRouter, Depends

from app.auth import Db, Member, User, current_user
from app.schemas.workspace import (
    CheckoutIn,
    InvoiceList,
    MeOut,
    RedirectOut,
    SignupIn,
    SignupOut,
)
from app.services import billing, workspaces

router = APIRouter(tags=["workspace"])
SignedIn = Annotated[User, Depends(current_user)]

# These two also serve a user who has no workspace yet.


@router.get("/saas/me", response_model=MeOut)
def me(user: SignedIn, db: Db):
    return workspaces.describe(db, user.id)


@router.post("/saas/signup", response_model=SignupOut)
def sign_up(data: SignupIn, user: SignedIn, db: Db):
    return {"tenant": workspaces.sign_up(db, user.id, data.company_name)}


@router.get("/saas/billing-history", response_model=InvoiceList)
def billing_history(caller: Member, db: Db):
    found = workspaces.invoices(db, caller.tenant_id)
    return {"invoices": found, "total": len(found)}


@router.post("/stripe/create-checkout-session", response_model=RedirectOut)
def create_checkout(data: CheckoutIn, caller: Member, db: Db):
    return {"url": billing.create_checkout(db, caller.tenant_id, data.plan, caller.email)}


@router.post("/stripe/create-portal-session", response_model=RedirectOut)
def create_portal(caller: Member, db: Db):
    return {"url": billing.create_portal(db, caller.tenant_id)}

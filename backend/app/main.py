"""Assembles the API. Run with `uvicorn app.main:app`."""

import logging

from fastapi import APIRouter, Depends, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException

from app import __version__
from app.api import files, instance_api, instances, integrations, public, templates, workspace
from app.auth import current_member
from app.config import settings
from app.errors import AppError

logging.basicConfig(
    level=settings.log_level.upper(), format="%(asctime)s %(levelname)s %(name)s: %(message)s"
)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="Hesaflow API",
    version=__version__,
    # The interactive documentation is a development tool.
    docs_url="/docs" if settings.debug else None,
    redoc_url=None,
    openapi_url="/openapi.json" if settings.debug else None,
)
app.add_middleware(GZipMiddleware, minimum_size=1024)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Authorization", "Content-Type", "X-API-Key"],
)

# Members only: the check is on the router, so a route added later is covered too.
members = APIRouter(dependencies=[Depends(current_member)])
for module in (templates, files, instances, integrations):
    members.include_router(module.router)

app.include_router(members, prefix="/api")
# These two check the caller route by route: a new user has no workspace yet, and an
# API key only opens its own instance.
app.include_router(workspace.router, prefix="/api")
app.include_router(instance_api.router, prefix="/api")
app.include_router(public.router)


def _error(status_code: int, message: str) -> JSONResponse:
    return JSONResponse(
        {"error": True, "message": message, "status_code": status_code}, status_code
    )


@app.exception_handler(AppError)
def handle_app_error(_: Request, error: AppError) -> JSONResponse:
    return _error(error.status_code, error.message)


@app.exception_handler(HTTPException)
def handle_http_error(_: Request, error: HTTPException) -> JSONResponse:
    return _error(error.status_code, str(error.detail))


@app.exception_handler(RequestValidationError)
def handle_validation_error(_: Request, error: RequestValidationError) -> JSONResponse:
    # The rejected values stay out of the answer: they can hold a secret.
    problems = [
        f"{'.'.join(str(part) for part in item['loc'][1:])}: {item['msg']}"
        for item in error.errors()
    ]
    return _error(422, " ; ".join(problems))


@app.exception_handler(Exception)
def handle_unexpected_error(request: Request, error: Exception) -> JSONResponse:
    logger.error("%s %s failed", request.method, request.url.path, exc_info=error)
    return _error(500, "Une erreur interne est survenue.")

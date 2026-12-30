from fastapi import APIRouter, Depends, Response, UploadFile

from app.ai.pages import detect_type
from app.api import limit_member, read_upload
from app.auth import Db, Member
from app.schemas.instance import UploadOut
from app.services import files

router = APIRouter(tags=["files"])


@router.post(
    "/uploads",
    response_model=UploadOut,
    status_code=201,
    dependencies=[Depends(limit_member("upload", 60))],
)
def upload(file: UploadFile, caller: Member):
    """Keeps a document on its own, for the template editor. No extraction is started."""
    content = read_upload(file)
    file_id, mime_type = files.save_upload(caller.tenant_id, content)
    return {
        "file_id": str(file_id),
        "filename": files.clean_filename(file.filename),
        "file_size": len(content),
        "mime_type": mime_type,
    }


@router.get("/files/{file_id}")
def download(file_id: str, caller: Member, db: Db) -> Response:
    content = files.read(db, caller.tenant_id, file_id)
    return Response(
        content,
        media_type=detect_type(content),
        headers={"Cache-Control": "private, max-age=300", "X-Content-Type-Options": "nosniff"},
    )

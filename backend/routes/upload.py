from fastapi import APIRouter, UploadFile, File, HTTPException, Header
from pydantic import BaseModel

from core.config import settings
from services.ingest import run_ingest_pipeline


router = APIRouter()

ALLOWED_TYPES = {"application/pdf"}
MAX_BYTES = settings.MAX_FILE_SIZE_MB * 1024 * 1024


class UploadResponse(BaseModel):
    document_id: str
    filename: str
    chunk_count: int
    status: str


@router.post("/upload", response_model=UploadResponse)
async def upload_pdf(
    file: UploadFile = File(...),
    x_user_id: str = Header(..., description="User ID passed from frontend"),
):
    # Validate file type
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"Only PDF files are accepted. Got: {file.content_type}",
        )

    file_bytes = await file.read()

    # Validate file size
    if len(file_bytes) > MAX_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"File too large. Maximum size is {settings.MAX_FILE_SIZE_MB}MB.",
        )

    try:
        result = await run_ingest_pipeline(
            file_bytes=file_bytes,
            filename=file.filename,
            user_id=x_user_id,
        )
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Ingest failed: {str(e)}")

    return UploadResponse(
        document_id=result["document_id"],
        filename=result["filename"],
        chunk_count=result["chunk_count"],
        status=result["status"],
    )


@router.get("/documents")
async def list_documents(
    x_user_id: str = Header(...),
):
    """List all documents uploaded by this user."""
    from db.supabase import get_supabase
    supabase = get_supabase()

    result = (
        supabase.table("documents")
        .select("id, filename, chunk_count, file_size, status, created_at")
        .eq("user_id", x_user_id)
        .order("created_at", desc=True)
        .execute()
    )

    return {"documents": result.data}

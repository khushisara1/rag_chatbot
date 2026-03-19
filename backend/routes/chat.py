from fastapi import APIRouter, HTTPException, Header
from pydantic import BaseModel

from services.retriever import run_query_pipeline


router = APIRouter()


class ChatRequest(BaseModel):
    question: str
    document_id: str | None = None  # None = search across all user docs
    session_id: str


class ChatResponse(BaseModel):
    answer: str
    sources: list[dict]


@router.post("/chat", response_model=ChatResponse)
async def chat(
    body: ChatRequest,
    x_user_id: str = Header(...),
):
    if not body.question.strip():
        raise HTTPException(status_code=400, detail="Question cannot be empty.")

    try:
        result = await run_query_pipeline(
            question=body.question,
            user_id=x_user_id,
            session_id=body.session_id,
            document_id=body.document_id,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Query failed: {str(e)}")

    return ChatResponse(answer=result["answer"], sources=result["sources"])


@router.get("/chat/history/{session_id}")
async def get_chat_history(
    session_id: str,
    x_user_id: str = Header(...),
):
    """Fetch all messages for a given session."""
    from db.supabase import get_supabase
    supabase = get_supabase()

    result = (
        supabase.table("chat_messages")
        .select("question, answer, sources, created_at")
        .eq("session_id", session_id)
        .eq("user_id", x_user_id)
        .order("created_at")
        .execute()
    )

    return {"history": result.data}

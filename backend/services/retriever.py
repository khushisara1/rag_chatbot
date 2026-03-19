"""
Query / retrieval pipeline
--------------------------
user question  →  embed  →  Pinecone search  →  top-k chunks  →  GPT-4o  →  answer
"""

from openai import AsyncOpenAI

from core.config import settings
from services.ingest import get_embeddings, get_pinecone_index
from db.supabase import get_supabase


_openai_client: AsyncOpenAI | None = None


def get_openai_client() -> AsyncOpenAI:
    global _openai_client
    if _openai_client is None:
        _openai_client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
    return _openai_client


# ── Step 1: Embed the query ──────────────────────────────────────────────────

def embed_query(query: str) -> list[float]:
    embedder = get_embeddings()
    return embedder.embed_query(query)


# ── Step 2: Retrieve top-k chunks from Pinecone ──────────────────────────────

def retrieve_chunks(
    query_embedding: list[float],
    document_id: str | None = None,
    top_k: int | None = None,
) -> list[dict]:
    """
    Query Pinecone for the most similar chunks.
    Optionally filter to a specific document.
    """
    index = get_pinecone_index()
    k = top_k or settings.TOP_K_RESULTS

    filter_dict = {}
    if document_id:
        filter_dict["document_id"] = {"$eq": document_id}

    result = index.query(
        vector=query_embedding,
        top_k=k,
        include_metadata=True,
        filter=filter_dict if filter_dict else None,
    )

    chunks = []
    for match in result.matches:
        chunks.append({
            "text": match.metadata.get("text", ""),
            "filename": match.metadata.get("filename", ""),
            "chunk_index": match.metadata.get("chunk_index", 0),
            "document_id": match.metadata.get("document_id", ""),
            "score": round(match.score, 4),
        })

    return chunks


# ── Step 3: Build prompt with retrieved context ──────────────────────────────

def build_rag_prompt(question: str, chunks: list[dict]) -> list[dict]:
    """Build the messages list for the OpenAI chat completion."""

    context_blocks = []
    for i, chunk in enumerate(chunks, 1):
        context_blocks.append(
            f"[Source {i} — {chunk['filename']}, chunk {chunk['chunk_index']}]\n"
            f"{chunk['text']}"
        )

    context = "\n\n---\n\n".join(context_blocks)

    system_prompt = (
        "You are a helpful assistant that answers questions based strictly on "
        "the provided document context. "
        "If the answer is not found in the context, say so clearly — do not make things up. "
        "Always cite which source(s) you used by referencing [Source N]."
    )

    user_message = (
        f"Context from uploaded documents:\n\n{context}\n\n"
        f"---\n\nQuestion: {question}"
    )

    return [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": user_message},
    ]


# ── Step 4: Generate answer with GPT ────────────────────────────────────────

async def generate_answer(messages: list[dict]) -> str:
    client = get_openai_client()

    response = await client.chat.completions.create(
        model=settings.LLM_MODEL,
        messages=messages,
        temperature=0.2,  # low temp = more factual, less creative
        max_tokens=1024,
    )

    return response.choices[0].message.content


# ── Step 5: Save chat message to Supabase ───────────────────────────────────

def save_chat_message(
    session_id: str,
    user_id: str,
    document_id: str,
    question: str,
    answer: str,
    sources: list[dict],
) -> None:
    """
    Persist a Q&A exchange in Supabase `chat_messages` table.

    Required table schema:

        create table chat_messages (
            id           uuid primary key default gen_random_uuid(),
            session_id   text not null,
            user_id      text not null,
            document_id  text,
            question     text not null,
            answer       text not null,
            sources      jsonb,
            created_at   timestamptz default now()
        );
    """
    supabase = get_supabase()

    supabase.table("chat_messages").insert({
        "session_id": session_id,
        "user_id": user_id,
        "document_id": document_id,
        "question": question,
        "answer": answer,
        "sources": sources,
    }).execute()


# ── Orchestrator ─────────────────────────────────────────────────────────────

async def run_query_pipeline(
    question: str,
    user_id: str,
    session_id: str,
    document_id: str | None = None,
) -> dict:
    """
    Full query pipeline:
      1. Embed the question
      2. Retrieve top-k relevant chunks
      3. Build RAG prompt
      4. Generate answer
      5. Save to Supabase

    Returns answer + source chunks.
    """
    # 1. Embed
    query_embedding = embed_query(question)

    # 2. Retrieve
    chunks = retrieve_chunks(query_embedding, document_id=document_id)

    if not chunks:
        return {
            "answer": "I couldn't find relevant information in the uploaded documents.",
            "sources": [],
        }

    # 3. Build prompt
    messages = build_rag_prompt(question, chunks)

    # 4. Generate
    answer = await generate_answer(messages)

    # 5. Save
    sources = [
        {
            "filename": c["filename"],
            "chunk_index": c["chunk_index"],
            "score": c["score"],
        }
        for c in chunks
    ]
    save_chat_message(
        session_id=session_id,
        user_id=user_id,
        document_id=document_id or "",
        question=question,
        answer=answer,
        sources=sources,
    )

    return {
        "answer": answer,
        "sources": sources,
    }

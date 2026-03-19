"""
Ingest pipeline
---------------
PDF  →  raw text  →  chunks  →  embeddings  →  Pinecone
                                             →  Supabase (metadata)
"""

import uuid
import tempfile
import os
from pathlib import Path

import fitz  # PyMuPDF
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_openai import OpenAIEmbeddings
from pinecone import Pinecone, ServerlessSpec

from core.config import settings
from db.supabase import get_supabase


# ── Pinecone client (lazy singleton) ────────────────────────────────────────

_pinecone_index = None


def get_pinecone_index():
    """Return (and lazily create) the Pinecone index."""
    global _pinecone_index
    if _pinecone_index is not None:
        return _pinecone_index

    pc = Pinecone(api_key=settings.PINECONE_API_KEY)

    existing = [idx.name for idx in pc.list_indexes()]
    if settings.PINECONE_INDEX_NAME not in existing:
        pc.create_index(
            name=settings.PINECONE_INDEX_NAME,
            dimension=1536,  # text-embedding-3-small output size
            metric="cosine",
            spec=ServerlessSpec(
                cloud="aws",
                region=settings.PINECONE_ENVIRONMENT,
            ),
        )

    _pinecone_index = pc.Index(settings.PINECONE_INDEX_NAME)
    return _pinecone_index


# ── Embeddings client (lazy singleton) ──────────────────────────────────────

_embeddings = None


def get_embeddings() -> OpenAIEmbeddings:
    global _embeddings
    if _embeddings is None:
        _embeddings = OpenAIEmbeddings(
            model=settings.EMBEDDING_MODEL,
            openai_api_key=settings.OPENAI_API_KEY,
        )
    return _embeddings


# ── Step 1: Parse PDF ────────────────────────────────────────────────────────

def extract_text_from_pdf(file_bytes: bytes) -> str:
    """Extract all text from a PDF given its raw bytes."""
    text_parts = []

    with tempfile.NamedTemporaryFile(suffix=".pdf", delete=False) as tmp:
        tmp.write(file_bytes)
        tmp_path = tmp.name

    try:
        doc = fitz.open(tmp_path)
        for page_num, page in enumerate(doc):
            page_text = page.get_text("text")
            if page_text.strip():
                # Tag each page so we can store it in metadata later
                text_parts.append(f"[Page {page_num + 1}]\n{page_text}")
        doc.close()
    finally:
        os.unlink(tmp_path)

    full_text = "\n\n".join(text_parts)
    if not full_text.strip():
        raise ValueError("No text could be extracted from this PDF. It may be a scanned image.")

    return full_text


# ── Step 2: Chunk text ───────────────────────────────────────────────────────

def chunk_text(text: str) -> list[dict]:
    """
    Split text into overlapping chunks.

    Returns a list of dicts:
      { "text": str, "chunk_index": int }
    """
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=settings.CHUNK_SIZE,
        chunk_overlap=settings.CHUNK_OVERLAP,
        # These separators are tried in order; fall back to character split
        separators=["\n\n", "\n", ". ", " ", ""],
        length_function=len,
    )

    raw_chunks = splitter.split_text(text)

    return [
        {"text": chunk, "chunk_index": i}
        for i, chunk in enumerate(raw_chunks)
        if chunk.strip()
    ]


# ── Step 3: Embed chunks ─────────────────────────────────────────────────────

def embed_chunks(chunks: list[dict]) -> list[dict]:
    """
    Add an 'embedding' field to each chunk dict.
    Batches the API call for efficiency.
    """
    embedder = get_embeddings()
    texts = [c["text"] for c in chunks]

    # OpenAI SDK accepts a list; LangChain batches internally
    embeddings = embedder.embed_documents(texts)

    for chunk, embedding in zip(chunks, embeddings):
        chunk["embedding"] = embedding

    return chunks


# ── Step 4: Store in Pinecone ────────────────────────────────────────────────

def store_in_pinecone(chunks: list[dict], document_id: str, filename: str) -> int:
    """
    Upsert chunk vectors into Pinecone.

    Each vector carries metadata so we can filter by document later.
    Returns the number of vectors upserted.
    """
    index = get_pinecone_index()

    vectors = []
    for chunk in chunks:
        vector_id = f"{document_id}__chunk__{chunk['chunk_index']}"
        vectors.append({
            "id": vector_id,
            "values": chunk["embedding"],
            "metadata": {
                "document_id": document_id,
                "filename": filename,
                "chunk_index": chunk["chunk_index"],
                "text": chunk["text"],  # stored so we can return it at query time
            },
        })

    # Pinecone recommends batches of ≤100
    batch_size = 100
    for i in range(0, len(vectors), batch_size):
        batch = vectors[i : i + batch_size]
        index.upsert(vectors=batch)

    return len(vectors)


# ── Step 5: Save document metadata to Supabase ───────────────────────────────

def save_document_metadata(
    document_id: str,
    filename: str,
    user_id: str,
    chunk_count: int,
    file_size_bytes: int,
) -> dict:
    """
    Persist document record in Supabase `documents` table.

    Required table schema (run in Supabase SQL editor):

        create table documents (
            id           text primary key,
            filename     text not null,
            user_id      text not null,
            chunk_count  int  not null,
            file_size    int  not null,
            status       text not null default 'ready',
            created_at   timestamptz default now()
        );
    """
    supabase = get_supabase()

    record = {
        "id": document_id,
        "filename": filename,
        "user_id": user_id,
        "chunk_count": chunk_count,
        "file_size": file_size_bytes,
        "status": "ready",
    }

    result = supabase.table("documents").insert(record).execute()
    return result.data[0]


# ── Orchestrator: run the full pipeline ─────────────────────────────────────

async def run_ingest_pipeline(
    file_bytes: bytes,
    filename: str,
    user_id: str,
) -> dict:
    """
    Full ingest pipeline:
      1. Extract text from PDF
      2. Chunk the text
      3. Embed each chunk
      4. Store vectors in Pinecone
      5. Save document metadata in Supabase

    Returns a summary dict.
    """
    document_id = str(uuid.uuid4())

    # 1. Parse
    print(f"[ingest] Extracting text from '{filename}'...")
    text = extract_text_from_pdf(file_bytes)
    print(f"[ingest] Extracted {len(text):,} characters")

    # 2. Chunk
    print("[ingest] Chunking text...")
    chunks = chunk_text(text)
    print(f"[ingest] Created {len(chunks)} chunks")

    # 3. Embed
    print("[ingest] Generating embeddings...")
    chunks = embed_chunks(chunks)
    print(f"[ingest] Embedded {len(chunks)} chunks")

    # 4. Store vectors
    print("[ingest] Upserting to Pinecone...")
    vector_count = store_in_pinecone(chunks, document_id, filename)
    print(f"[ingest] Stored {vector_count} vectors in Pinecone")

    # 5. Save metadata
    print("[ingest] Saving metadata to Supabase...")
    doc_record = save_document_metadata(
        document_id=document_id,
        filename=filename,
        user_id=user_id,
        chunk_count=len(chunks),
        file_size_bytes=len(file_bytes),
    )

    return {
        "document_id": document_id,
        "filename": filename,
        "chunk_count": len(chunks),
        "status": "ready",
        "record": doc_record,
    }

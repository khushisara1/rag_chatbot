"""
Quick smoke test for the ingest pipeline.
Run from the backend/ directory:

    python test_ingest.py path/to/your.pdf

It will chunk and embed the PDF and print a summary.
Set DRY_RUN=true to skip Pinecone and Supabase writes.
"""

import sys
import os
import asyncio
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

DRY_RUN = os.getenv("DRY_RUN", "false").lower() == "true"


async def main():
    if len(sys.argv) < 2:
        print("Usage: python test_ingest.py <path-to-pdf>")
        sys.exit(1)

    pdf_path = Path(sys.argv[1])
    if not pdf_path.exists():
        print(f"File not found: {pdf_path}")
        sys.exit(1)

    file_bytes = pdf_path.read_bytes()
    print(f"File: {pdf_path.name} ({len(file_bytes):,} bytes)")

    # Step 1: Extract
    from services.ingest import extract_text_from_pdf, chunk_text, embed_chunks

    print("\n[1/3] Extracting text...")
    text = extract_text_from_pdf(file_bytes)
    print(f"  Extracted {len(text):,} characters")

    # Step 2: Chunk
    print("\n[2/3] Chunking...")
    chunks = chunk_text(text)
    print(f"  Created {len(chunks)} chunks")
    print(f"  Sample chunk[0]:\n    {chunks[0]['text'][:200]}...")

    # Step 3: Embed (costs money, skip with DRY_RUN=true)
    if DRY_RUN:
        print("\n[3/3] Skipping embeddings (DRY_RUN=true)")
    else:
        print("\n[3/3] Embedding chunks (this calls OpenAI)...")
        chunks = embed_chunks(chunks)
        print(f"  Embedding dim: {len(chunks[0]['embedding'])}")

    print("\n✓ Ingest pipeline smoke test passed!")


if __name__ == "__main__":
    asyncio.run(main())

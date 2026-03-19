# RAG Chatbot

Upload PDFs and chat with them using a full RAG (Retrieval-Augmented Generation) pipeline.

**Stack:** FastAPI · React · OpenAI · Pinecone · Supabase · LangChain

---

## Architecture

```
PDF upload  →  parse  →  chunk  →  embed  →  Pinecone (vectors)
                                          →  Supabase (metadata)

User query  →  embed  →  Pinecone search  →  top-k chunks  →  GPT-4o  →  answer
```

---

## Project Structure

```
rag-chatbot/
├── backend/
│   ├── main.py               # FastAPI app
│   ├── requirements.txt
│   ├── .env.example          # copy to .env and fill in keys
│   ├── core/
│   │   └── config.py         # pydantic settings
│   ├── routes/
│   │   ├── upload.py         # POST /api/upload
│   │   └── chat.py           # POST /api/chat
│   ├── services/
│   │   ├── ingest.py         # parse → chunk → embed → store
│   │   └── retriever.py      # embed query → retrieve → generate
│   └── db/
│       ├── supabase.py       # Supabase client
│       └── schema.sql        # run this in Supabase SQL editor
└── frontend/                 # React app (coming soon)
```

---

## Backend Setup

### 1. Clone and create virtual environment

```bash
git clone https://github.com/YOUR_USERNAME/rag-chatbot.git
cd rag-chatbot/backend

python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Configure environment variables

```bash
cp .env.example .env
# Edit .env and fill in your API keys
```

You need:
- **OpenAI API key** — [platform.openai.com](https://platform.openai.com)
- **Pinecone API key** — [app.pinecone.io](https://app.pinecone.io)
- **Supabase URL + service key** — [supabase.com](https://supabase.com)

### 3. Set up Supabase tables

Open your Supabase project → SQL Editor → paste and run `db/schema.sql`.

### 4. Run the server

```bash
uvicorn main:app --reload
```

API docs at [http://localhost:8000/docs](http://localhost:8000/docs)

### 5. Smoke test the ingest pipeline

```bash
# Test parsing + chunking only (no API calls)
DRY_RUN=true python test_ingest.py /path/to/your.pdf

# Full test including embeddings (costs ~$0.001)
python test_ingest.py /path/to/your.pdf
```

---

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/upload` | Upload a PDF → ingest pipeline |
| `GET` | `/api/documents` | List user's documents |
| `POST` | `/api/chat` | Ask a question |
| `GET` | `/api/chat/history/{session_id}` | Fetch chat history |
| `GET` | `/health` | Health check |

All endpoints require `x-user-id` header.

---

## Development

```bash
# Lint
pip install ruff
ruff check .

# Format
ruff format .
```

---

## Roadmap

- [x] Backend ingest pipeline
- [x] Backend query pipeline
- [ ] React frontend
- [ ] Auth (Supabase Auth)
- [ ] Multi-document chat
- [ ] Streaming responses
- [ ] Docker + deployment

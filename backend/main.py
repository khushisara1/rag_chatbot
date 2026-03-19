from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from routes import upload, chat
from core.config import settings


@asynccontextmanager
async def lifespan(app: FastAPI):
    print("Starting RAG Chatbot API...")
    yield
    print("Shutting down...")


app = FastAPI(
    title="RAG Chatbot API",
    description="Upload PDFs and chat with them using RAG",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(upload.router, prefix="/api", tags=["Upload"])
app.include_router(chat.router, prefix="/api", tags=["Chat"])


@app.get("/health")
async def health_check():
    return {"status": "ok", "message": "RAG API is running"}

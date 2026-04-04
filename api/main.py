"""FastAPI バックエンド"""
import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env"))

from characters.kokoro import CHARACTER_LIST
from chat.engine import ChatEngine
from rag.search import RAGSearch

app = FastAPI(title="aozora-chat API", version="0.2.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

chat_engine = ChatEngine()
rag = RAGSearch()


@app.get("/api/characters")
def get_characters():
    return {"characters": CHARACTER_LIST}


@app.get("/api/text")
def get_text():
    paragraphs = rag.get_all_paragraphs()
    return {"paragraphs": paragraphs}


@app.get("/api/models")
def get_models():
    return {"models": chat_engine.get_available_models()}


class ChatRequest(BaseModel):
    character_id: str
    message: str
    current_chunk_id: int | None = None
    selected_text: str | None = None
    history: list[dict] | None = None
    model: str | None = None


@app.post("/api/chat")
def post_chat(req: ChatRequest):
    response = chat_engine.chat(
        character_id=req.character_id,
        user_message=req.message,
        current_chunk_id=req.current_chunk_id,
        selected_text=req.selected_text,
        history=req.history,
        model=req.model,
    )
    return {"response": response}


@app.post("/api/chat/stream")
def post_chat_stream(req: ChatRequest):
    def generate():
        for token in chat_engine.chat_stream(
            character_id=req.character_id,
            user_message=req.message,
            current_chunk_id=req.current_chunk_id,
            selected_text=req.selected_text,
            history=req.history,
            model=req.model,
        ):
            yield token

    return StreamingResponse(generate(), media_type="text/plain; charset=utf-8")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

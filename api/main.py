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

from characters.kokoro import CHARACTER_LIST as KOKORO_CHARS
from characters.melos import CHARACTER_LIST as MELOS_CHARS
from chat.engine import ChatEngine
from rag.search import RAGSearch

app = FastAPI(title="aozora-chat API", version="0.3.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

chat_engine = ChatEngine()

# 作品レジストリ
WORKS = {
    "kokoro": {
        "id": "kokoro",
        "title": "こころ",
        "author": "夏目漱石",
        "characters": KOKORO_CHARS,
    },
    "melos": {
        "id": "melos",
        "title": "走れメロス",
        "author": "太宰治",
        "characters": MELOS_CHARS,
    },
}


@app.get("/api/works")
def get_works():
    return {"works": [
        {"id": w["id"], "title": w["title"], "author": w["author"]}
        for w in WORKS.values()
    ]}


@app.get("/api/works/{work_id}/characters")
def get_characters(work_id: str):
    work = WORKS.get(work_id)
    if not work:
        return {"characters": []}
    return {"characters": work["characters"]}


@app.get("/api/works/{work_id}/text")
def get_text(work_id: str):
    rag = chat_engine._get_rag(work_id)
    paragraphs = rag.get_all_paragraphs()
    return {"paragraphs": paragraphs}


# 後方互換
@app.get("/api/characters")
def get_characters_compat():
    return get_characters("kokoro")


@app.get("/api/text")
def get_text_compat():
    return get_text("kokoro")


@app.get("/api/models")
def get_models():
    return {"models": chat_engine.get_available_models()}


class ChatRequest(BaseModel):
    character_id: str
    message: str
    work_id: str = "kokoro"
    current_chunk_id: int | None = None
    selected_text: str | None = None
    history: list[dict] | None = None
    model: str | None = None


@app.post("/api/chat")
def post_chat(req: ChatRequest):
    response = chat_engine.chat(
        work_id=req.work_id,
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
            work_id=req.work_id,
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

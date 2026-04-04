"""LLMチャットエンジン（Ollama使用・ストリーミング対応・事実チェック付き・複数作品対応）"""
from collections.abc import Generator
from openai import OpenAI
from characters.kokoro import CHARACTERS as KOKORO_CHARS
from characters.melos import CHARACTERS as MELOS_CHARS
from rag.search import RAGSearch
from chat.validator import ResponseValidator

OLLAMA_BASE_URL = "http://localhost:11434/v1"

DEFAULT_MODEL = "gemma4"

AVAILABLE_MODELS = [
    {"id": "gemma4", "name": "Gemma 4", "description": "推奨・高性能"},
    {"id": "gemma4:12b", "name": "Gemma 4 12B", "description": "高性能"},
    {"id": "gemma4:27b", "name": "Gemma 4 27B", "description": "最高性能"},
    {"id": "gemma3:4b", "name": "Gemma 3 4B", "description": "軽量・高速"},
    {"id": "qwen3:8b", "name": "Qwen 3 8B", "description": "日本語強"},
    {"id": "qwen3.5:7b", "name": "Qwen 3.5 7B", "description": "最新・バランス型"},
]

# 作品ごとのキャラクター定義
WORK_CHARACTERS = {
    "kokoro": KOKORO_CHARS,
    "melos": MELOS_CHARS,
}


class ChatEngine:
    def __init__(self):
        self.client = OpenAI(base_url=OLLAMA_BASE_URL, api_key="ollama")
        self.rag_cache: dict[str, RAGSearch] = {}
        self.validator = ResponseValidator()

    def _get_rag(self, work_id: str) -> RAGSearch:
        if work_id not in self.rag_cache:
            self.rag_cache[work_id] = RAGSearch(work_id)
        return self.rag_cache[work_id]

    def _get_characters(self, work_id: str) -> dict:
        return WORK_CHARACTERS.get(work_id, {})

    def _build_messages(
        self,
        work_id: str,
        character_id: str,
        user_message: str,
        current_chunk_id: int | None = None,
        selected_text: str | None = None,
        history: list[dict] | None = None,
    ) -> tuple[list[dict] | None, str | None]:
        characters = self._get_characters(work_id)
        character = characters.get(character_id)
        if not character:
            return None, f"キャラクター '{character_id}' が見つかりません。"

        rag = self._get_rag(work_id)

        search_query = user_message
        if selected_text:
            search_query = f"{selected_text} {user_message}"

        relevant_chunks = rag.search(search_query, current_chunk_id, top_k=3)
        context_text = "\n\n---\n\n".join([c["text"] for c in relevant_chunks])

        position_context = ""
        if current_chunk_id is not None:
            position_context = rag.get_surrounding_context(current_chunk_id)

        system_parts = [character["system_prompt"]]

        if position_context:
            system_parts.append(
                f"\n\n【読者が現在読んでいる箇所】\n{position_context}"
            )

        system_parts.append(
            f"\n\n【作品から検索された関連テキスト】\n{context_text}"
        )

        if selected_text:
            system_parts.append(
                f"\n\n【読者が選択したテキスト】\n{selected_text}"
            )

        system_prompt = "".join(system_parts)

        messages = [{"role": "system", "content": system_prompt}]
        if history:
            messages.extend(history[-10:])
        messages.append({"role": "user", "content": user_message})

        return messages, None

    def chat(
        self,
        work_id: str = "kokoro",
        character_id: str = "sensei",
        user_message: str = "",
        current_chunk_id: int | None = None,
        selected_text: str | None = None,
        history: list[dict] | None = None,
        model: str | None = None,
    ) -> str:
        messages, error = self._build_messages(
            work_id, character_id, user_message, current_chunk_id, selected_text, history
        )
        if error:
            return error

        response = self.client.chat.completions.create(
            model=model or DEFAULT_MODEL,
            messages=messages,
            temperature=0.8,
            max_tokens=1000,
        )

        return response.choices[0].message.content

    def chat_stream(
        self,
        work_id: str = "kokoro",
        character_id: str = "sensei",
        user_message: str = "",
        current_chunk_id: int | None = None,
        selected_text: str | None = None,
        history: list[dict] | None = None,
        model: str | None = None,
    ) -> Generator[str, None, None]:
        messages, error = self._build_messages(
            work_id, character_id, user_message, current_chunk_id, selected_text, history
        )
        if error:
            yield error
            return

        characters = self._get_characters(work_id)
        character = characters.get(character_id, {})
        char_name = character.get("name", character_id)

        stream = self.client.chat.completions.create(
            model=model or DEFAULT_MODEL,
            messages=messages,
            temperature=0.8,
            max_tokens=1000,
            stream=True,
        )

        full_response = ""
        for chunk in stream:
            if chunk.choices and chunk.choices[0].delta.content:
                token = chunk.choices[0].delta.content
                full_response += token
                yield token

        try:
            result = self.validator.validate(char_name, user_message, full_response)
            if result.get("severity") == "major":
                issues = "、".join(result.get("issues", []))
                yield f"\n\n---\n⚠ 事実確認: この応答には作品の事実と異なる可能性がある箇所があります（{issues}）"
        except Exception:
            pass

    def get_available_models(self) -> list[dict]:
        try:
            import httpx
            res = httpx.get("http://localhost:11434/api/tags", timeout=5)
            installed = {m["name"] for m in res.json().get("models", [])}
        except Exception:
            installed = set()

        result = []
        for m in AVAILABLE_MODELS:
            result.append({
                **m,
                "installed": m["id"] in installed or f"{m['id']}:latest" in installed,
            })
        return result

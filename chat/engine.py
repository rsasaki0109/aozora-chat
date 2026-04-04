"""LLMチャットエンジン（Ollama使用）"""
from openai import OpenAI
from characters.kokoro import CHARACTERS
from rag.search import RAGSearch

OLLAMA_BASE_URL = "http://localhost:11434/v1"
CHAT_MODEL = "gemma3:4b"


class ChatEngine:
    def __init__(self):
        self.client = OpenAI(base_url=OLLAMA_BASE_URL, api_key="ollama")
        self.rag = RAGSearch()

    def chat(
        self,
        character_id: str,
        user_message: str,
        current_chunk_id: int | None = None,
        selected_text: str | None = None,
        history: list[dict] | None = None,
    ) -> str:
        character = CHARACTERS.get(character_id)
        if not character:
            return f"キャラクター '{character_id}' が見つかりません。"

        search_query = user_message
        if selected_text:
            search_query = f"{selected_text} {user_message}"

        relevant_chunks = self.rag.search(search_query, current_chunk_id, top_k=3)
        context_text = "\n\n---\n\n".join([c["text"] for c in relevant_chunks])

        position_context = ""
        if current_chunk_id is not None:
            position_context = self.rag.get_surrounding_context(current_chunk_id)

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

        response = self.client.chat.completions.create(
            model=CHAT_MODEL,
            messages=messages,
            temperature=0.8,
            max_tokens=1000,
        )

        return response.choices[0].message.content

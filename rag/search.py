"""シンプルなembedding検索によるRAG（Ollama使用・複数作品対応）"""
import json
import os
import numpy as np
from openai import OpenAI

DATA_DIR = os.path.join(os.path.dirname(__file__), "..", "data")

OLLAMA_BASE_URL = "http://localhost:11434/v1"
EMBEDDING_MODEL = "nomic-embed-text"


class RAGSearch:
    def __init__(self, work_id: str = "kokoro"):
        self.client = OpenAI(base_url=OLLAMA_BASE_URL, api_key="ollama")
        self.work_id = work_id
        self._load_data()

    def _data_path(self) -> str:
        return os.path.join(DATA_DIR, f"{self.work_id}_parsed.json")

    def _embeddings_path(self) -> str:
        return os.path.join(DATA_DIR, f"{self.work_id}_embeddings.npy")

    def _load_data(self):
        with open(self._data_path(), "r", encoding="utf-8") as f:
            data = json.load(f)
        self.chunks = data["chunks"]
        self.chapters = data["chapters"]

        emb_path = self._embeddings_path()
        if os.path.exists(emb_path):
            self.embeddings = np.load(emb_path)
        else:
            self.embeddings = self._build_embeddings()

    def _build_embeddings(self) -> np.ndarray:
        print(f"Building embeddings for {self.work_id} ({len(self.chunks)} chunks)...")
        texts = [c["text"][:2000] for c in self.chunks]

        all_embeddings = []
        for i, text in enumerate(texts):
            if i % 20 == 0:
                print(f"  {i}/{len(texts)}...")
            response = self.client.embeddings.create(input=[text], model=EMBEDDING_MODEL)
            all_embeddings.append(response.data[0].embedding)

        embeddings = np.array(all_embeddings, dtype=np.float32)
        np.save(self._embeddings_path(), embeddings)
        print(f"Embeddings saved to {self._embeddings_path()}")
        return embeddings

    def _get_embedding(self, text: str) -> np.ndarray:
        response = self.client.embeddings.create(input=[text], model=EMBEDDING_MODEL)
        return np.array(response.data[0].embedding, dtype=np.float32)

    def search(self, query: str, current_chunk_id: int | None = None, top_k: int = 5) -> list[dict]:
        query_emb = self._get_embedding(query)

        norms = np.linalg.norm(self.embeddings, axis=1)
        query_norm = np.linalg.norm(query_emb)
        similarities = self.embeddings @ query_emb / (norms * query_norm + 1e-10)

        if current_chunk_id is not None:
            for i in range(len(similarities)):
                distance = abs(i - current_chunk_id)
                if distance <= 3:
                    similarities[i] += 0.1 * (3 - distance) / 3

        top_indices = np.argsort(similarities)[::-1][:top_k]

        results = []
        for idx in top_indices:
            results.append({
                "chunk_id": int(idx),
                "text": self.chunks[idx]["text"],
                "score": float(similarities[idx]),
            })
        return results

    def get_surrounding_context(self, chunk_id: int, window: int = 1) -> str:
        start = max(0, chunk_id - window)
        end = min(len(self.chunks), chunk_id + window + 1)
        texts = [self.chunks[i]["text"] for i in range(start, end)]
        return "\n\n".join(texts)

    def get_all_paragraphs(self) -> list[dict]:
        result = []
        para_id = 0
        for ch in self.chapters:
            for para in ch["paragraphs"]:
                result.append({
                    "id": para_id,
                    "chapter": ch["title"],
                    "text": para,
                })
                para_id += 1
        return result

#!/bin/bash
set -e

echo "=== aozora-chat セットアップ ==="

# 1. Ollama モデル確認
echo "[1/6] Ollama モデルを確認..."
if ! command -v ollama &> /dev/null; then
    echo "Error: Ollama がインストールされていません"
    echo "  https://ollama.com/download からインストールしてください"
    exit 1
fi

# チャットモデル（インストール済みのものがなければgemma3:4bをpull）
if ! ollama list | grep -q "gemma"; then
    echo "  チャットモデルをダウンロード..."
    ollama pull gemma3:4b
fi

# embeddingモデル
if ! ollama list | grep -q "nomic-embed-text"; then
    echo "  embeddingモデルをダウンロード..."
    ollama pull nomic-embed-text
fi
echo "  OK"

# 2. Python 依存関係
echo "[2/6] Python 依存関係をインストール..."
pip install -r api/requirements.txt

# 3. テキストダウンロード
echo "[3/6] 青空文庫から「こころ」をダウンロード..."
python3 data/download.py

# 4. テキストパース
echo "[4/6] テキストをパース..."
python3 parser/aozora_parser.py

# 5. Embedding構築
echo "[5/6] Embeddingを構築..."
python3 -c "
import sys, os
sys.path.insert(0, '.')
from rag.search import RAGSearch
if os.path.exists('data/embeddings.npy'):
    print('  既に構築済み。スキップ。')
else:
    print('  構築中（数分かかります）...')
    RAGSearch()
    print('  完了')
"

# 6. フロントエンド依存関係
echo "[6/6] フロントエンド依存関係をインストール..."
cd ui && npm install && cd ..

echo ""
echo "=== セットアップ完了 ==="
echo ""
echo "起動方法:"
echo "  1. バックエンド起動 (ターミナル1):"
echo "     python3 api/main.py"
echo ""
echo "  2. フロントエンド起動 (ターミナル2):"
echo "     cd ui && npm run dev"
echo ""
echo "  3. http://localhost:3000 にアクセス"
echo ""
echo "より高性能なモデルを使う場合:"
echo "  ollama pull gemma4       # Gemma 4 (推奨)"
echo "  ollama pull qwen3:8b     # Qwen 3 8B"
echo "  ollama pull qwen3.5:7b   # Qwen 3.5 7B"

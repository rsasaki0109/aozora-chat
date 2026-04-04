#!/bin/bash
set -e

echo "=== aozora-chat セットアップ ==="

# 1. Python 依存関係
echo "[1/4] Python 依存関係をインストール..."
pip install -r api/requirements.txt

# 2. テキストダウンロード
echo "[2/4] 青空文庫から「こころ」をダウンロード..."
python3 data/download.py

# 3. テキストパース
echo "[3/4] テキストをパース..."
python3 parser/aozora_parser.py

# 4. フロントエンド依存関係
echo "[4/4] フロントエンド依存関係をインストール..."
cd ui && npm install && cd ..

echo ""
echo "=== セットアップ完了 ==="
echo ""
echo "起動方法:"
echo "  1. .env ファイルを作成して OPENAI_API_KEY を設定"
echo "     cp .env.example .env"
echo "     # .env を編集して API キーを設定"
echo ""
echo "  2. バックエンド起動 (ターミナル1):"
echo "     python3 api/main.py"
echo ""
echo "  3. フロントエンド起動 (ターミナル2):"
echo "     cd ui && npm run dev"
echo ""
echo "  4. http://localhost:3000 にアクセス"

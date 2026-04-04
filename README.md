# aozora-chat

青空文庫の文学作品を、登場人物と対話しながら読むインタラクティブ読書アプリ。

![メイン画面](docs/screenshot-kokoro.png)

## 概要

作品を読みながら、登場人物に直接質問できる。テキストを選択して「この場面で何を感じていましたか？」と聞けば、その人物の視点から作品を深く理解できる。

完全ローカル動作。APIキー不要。

## 対応作品

| 作品 | 著者 | キャラクター |
|------|------|------------|
| こころ | 夏目漱石 | 先生、K、私（語り手）、お嬢さん |
| 走れメロス | 太宰治 | メロス、ディオニス王、セリヌンティウス |

## 機能

- **本文表示** — 青空文庫テキストのルビ除去・段落分割・章構成
- **キャラクターチャット** — 登場人物として応答（ストリーミング）
- **文脈連動** — 現在読んでいる位置に応じた応答
- **テキスト選択→質問** — 本文を選んでそのまま質問
- **RAG検索** — embedding検索で関連文脈をLLMに渡す
- **事実チェック** — 応答が作品の事実と矛盾しないか自動検証
- **モデル選択** — Gemma 4 / Qwen 3 等を切替可能
- **レスポンシブ** — モバイル対応（タブ切替UI）

![チャット画面](docs/screenshot-chat.png)

## セットアップ

### 前提条件

- Python 3.10+
- Node.js 18+
- [Ollama](https://ollama.com/)

### インストール

```bash
# Ollama モデルを取得
ollama pull gemma4
ollama pull nomic-embed-text

# セットアップ
chmod +x setup.sh
./setup.sh
```

### 起動

```bash
# ターミナル1: バックエンド
python3 api/main.py

# ターミナル2: フロントエンド
cd ui && npm run dev
```

http://localhost:3000 にアクセス。

## 使い方

1. ヘッダーで作品を選ぶ（こころ / 走れメロス）
2. 対話したいキャラクターを選ぶ
3. 左パネルで本文を読みながら、右パネルで質問する
4. 本文を選択すると、その箇所について質問できる

## アーキテクチャ

```
aozora-chat/
├── data/              # 青空文庫テキスト
├── parser/            # テキスト整形（ルビ除去・チャンク化）
├── characters/        # キャラクター定義（プロンプト）
├── rag/               # embedding検索
├── chat/              # LLMチャットエンジン + 事実チェック
├── tests/             # 正確性評価テスト（pytest）
├── api/               # FastAPI バックエンド
└── ui/                # Next.js フロントエンド
```

## 技術スタック

- **フロントエンド**: Next.js 14, TypeScript, Tailwind CSS
- **バックエンド**: FastAPI, Python
- **LLM**: Ollama (Gemma 4 推奨、Gemma 3 / Qwen 3 も対応)
- **Embedding**: nomic-embed-text
- **検索**: NumPy コサイン類似度
- **テスト**: Playwright 75件 (E2E) + pytest 18件 (正確性評価)

## テスト

```bash
# E2Eテスト
cd ui && npx playwright test

# 正確性評価テスト（キャラクター応答の事実チェック）
python3 -m pytest tests/test_accuracy.py -v
```

## 今後の拡張案

- 作品追加（羅生門、銀河鉄道の夜 等）
- 読書進捗の保存
- キャラクター間の会話モード
- 作品の時代背景・語彙解説

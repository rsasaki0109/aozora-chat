"""青空文庫テキストのパーサー。ルビ除去・段落分割・チャンク化を行う。"""
import re
import json
import os


def remove_ruby(text: str) -> str:
    """ルビ記法を除去して本文のみにする。例: 漢字《かんじ》→ 漢字"""
    text = re.sub(r"《[^》]+》", "", text)
    text = re.sub(r"｜", "", text)
    return text


def remove_aozora_meta(text: str) -> str:
    """青空文庫のメタ情報（ヘッダー・フッター・注記）を除去する。"""
    # 注記を除去
    text = re.sub(r"［＃[^］]*］", "", text)
    # ヘッダー部分（最後の区切り線まで）を除去
    lines = text.split("\n")
    start = 0
    end = len(lines)
    for i, line in enumerate(lines):
        if line.strip().startswith("---") or line.strip() == "-------------------------------------------------------":
            start = i + 1  # 最後の区切り線を採用
    # フッター部分（「底本：」以降）を除去
    for i in range(len(lines) - 1, -1, -1):
        if lines[i].strip().startswith("底本："):
            end = i
            break
    return "\n".join(lines[start:end])


def split_paragraphs(text: str) -> list[str]:
    """テキストを段落に分割する。空行区切り、なければ改行区切り。"""
    # まず空行区切りを試す
    paragraphs = re.split(r"\n\s*\n", text)
    result = []
    for p in paragraphs:
        p = p.strip()
        if p and len(p) > 1:
            result.append(p)

    # 段落が少なく、長い段落がある場合は改行区切りにフォールバック
    if len(result) <= 3 and any(len(p) > 2000 for p in result):
        result = []
        for line in text.split("\n"):
            line = line.strip()
            if line and len(line) > 1:
                result.append(line)

    return result


def split_chapters(text: str) -> list[dict]:
    """テキストを章に分割する。「こころ」の構成に対応。"""
    chapters = []
    # 「こころ」は「上 先生と私」「中 両親と私」「下 先生と遺書」の3部構成
    # 各部の中に番号付きセクションがある
    parts = re.split(r"\n(上　[^\n]+|中　[^\n]+|下　[^\n]+)\n", text)

    if len(parts) <= 1:
        # 章分割できない場合はそのまま返す
        return [{"title": "全文", "text": text}]

    for i in range(1, len(parts), 2):
        title = parts[i].strip()
        body = parts[i + 1] if i + 1 < len(parts) else ""
        chapters.append({"title": title, "text": body.strip()})

    return chapters


def create_chunks(paragraphs: list[str], chunk_size: int = 500, overlap: int = 50) -> list[dict]:
    """段落をチャンクに分割する。RAG用。"""
    chunks = []
    current_chunk = ""
    chunk_id = 0

    for para in paragraphs:
        if len(current_chunk) + len(para) > chunk_size and current_chunk:
            chunks.append({
                "id": chunk_id,
                "text": current_chunk.strip(),
                "char_start": sum(len(c["text"]) for c in chunks),
            })
            # オーバーラップ: 末尾の一部を次のチャンクに引き継ぐ
            current_chunk = current_chunk[-overlap:] + "\n" + para
            chunk_id += 1
        else:
            current_chunk += "\n" + para if current_chunk else para

    if current_chunk.strip():
        chunks.append({
            "id": chunk_id,
            "text": current_chunk.strip(),
            "char_start": sum(len(c["text"]) for c in chunks),
        })

    return chunks


def _read_aozora(file_path: str) -> str:
    """青空文庫テキストファイルを読み込む（エンコーディング自動判定）。"""
    encodings = ["shift_jis", "utf-8", "euc-jp"]
    for enc in encodings:
        try:
            with open(file_path, "r", encoding=enc) as f:
                return f.read()
        except (UnicodeDecodeError, UnicodeError):
            continue
    raise ValueError(f"Cannot decode {file_path}")


def parse_work(file_path: str, title: str, author: str) -> dict:
    """青空文庫テキストファイルを汎用パースする。"""
    text = _read_aozora(file_path)
    text = remove_ruby(text)
    text = remove_aozora_meta(text)

    chapters = split_chapters(text)
    all_paragraphs = []
    for ch in chapters:
        ch["paragraphs"] = split_paragraphs(ch["text"])
        all_paragraphs.extend(ch["paragraphs"])
        del ch["text"]

    chunks = create_chunks(all_paragraphs)

    return {
        "title": title,
        "author": author,
        "chapters": chapters,
        "chunks": chunks,
        "total_paragraphs": len(all_paragraphs),
        "total_chunks": len(chunks),
    }


def parse_kokoro(file_path: str) -> dict:
    return parse_work(file_path, "こころ", "夏目漱石")


def parse_melos(file_path: str) -> dict:
    return parse_work(file_path, "走れメロス", "太宰治")


# 作品レジストリ
WORKS = {
    "kokoro": {
        "title": "こころ",
        "author": "夏目漱石",
        "file": "kokoro.txt",
        "parsed": "kokoro_parsed.json",
        "parser": parse_kokoro,
    },
    "melos": {
        "title": "走れメロス",
        "author": "太宰治",
        "file": "melos.txt",
        "parsed": "melos_parsed.json",
        "parser": parse_melos,
    },
}


if __name__ == "__main__":
    data_dir = os.path.join(os.path.dirname(__file__), "..", "data")

    for work_id, work in WORKS.items():
        txt_path = os.path.join(data_dir, work["file"])
        if not os.path.exists(txt_path):
            print(f"Skip {work['title']}: {work['file']} not found")
            continue

        result = work["parser"](txt_path)
        out_path = os.path.join(data_dir, work["parsed"])
        with open(out_path, "w", encoding="utf-8") as f:
            json.dump(result, f, ensure_ascii=False, indent=2)
        print(f"{work['title']}: {result['total_paragraphs']} paragraphs, {result['total_chunks']} chunks")
        print(f"  Chapters: {[c['title'] for c in result['chapters']]}")
        print(f"  Saved to {out_path}")

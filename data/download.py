"""青空文庫から作品をダウンロードするスクリプト"""
import urllib.request
import zipfile
import os
import glob

OUT_DIR = os.path.dirname(os.path.abspath(__file__))

WORKS = [
    {
        "id": "kokoro",
        "title": "こころ",
        "url": "https://www.aozora.gr.jp/cards/000148/files/773_ruby_5968.zip",
        "filename": "kokoro.txt",
    },
    {
        "id": "melos",
        "title": "走れメロス",
        "url": "https://www.aozora.gr.jp/cards/000035/files/1567_ruby_4948.zip",
        "filename": "melos.txt",
    },
]


def download_work(work: dict):
    target = os.path.join(OUT_DIR, work["filename"])
    if os.path.exists(target):
        print(f"  {work['title']}: already exists, skip")
        return

    zip_path = os.path.join(OUT_DIR, f"{work['id']}.zip")
    print(f"  {work['title']}: downloading...")
    urllib.request.urlretrieve(work["url"], zip_path)

    with zipfile.ZipFile(zip_path, "r") as zf:
        zf.extractall(OUT_DIR)
    os.remove(zip_path)

    # Find extracted txt (exclude already-named files)
    existing = {w["filename"] for w in WORKS}
    txt_files = [
        f for f in glob.glob(os.path.join(OUT_DIR, "*.txt"))
        if os.path.basename(f) not in existing
    ]
    if txt_files:
        os.rename(txt_files[0], target)
    print(f"  {work['title']}: saved to {target}")


def main():
    print("Downloading works from 青空文庫...")
    for work in WORKS:
        download_work(work)


if __name__ == "__main__":
    main()

"""青空文庫から「こころ」をダウンロードするスクリプト"""
import urllib.request
import zipfile
import os
import glob

URL = "https://www.aozora.gr.jp/cards/000148/files/773_ruby_5968.zip"
OUT_DIR = os.path.dirname(os.path.abspath(__file__))

def main():
    zip_path = os.path.join(OUT_DIR, "kokoro.zip")
    print("Downloading こころ from 青空文庫...")
    urllib.request.urlretrieve(URL, zip_path)

    with zipfile.ZipFile(zip_path, "r") as zf:
        zf.extractall(OUT_DIR)

    os.remove(zip_path)

    # Find the extracted txt file
    txt_files = glob.glob(os.path.join(OUT_DIR, "*.txt"))
    if txt_files:
        target = os.path.join(OUT_DIR, "kokoro.txt")
        if txt_files[0] != target:
            os.rename(txt_files[0], target)
        print(f"Saved to {target}")
    else:
        print("Error: no txt file found in zip")

if __name__ == "__main__":
    main()

from pathlib import Path
import subprocess
import sys

import easyocr
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent
PDF = ROOT / "Panova_Konspekty_po_elementarnoy_teorii_muzyki.pdf"
WORK = ROOT / ".work_ocr"
IMAGES = WORK / "pages"
MODELS = ROOT / ".easyocr2"
OUT = WORK / "raw_ocr.md"
POPPLER = Path(r"C:\Users\KrisS\.cache\codex-runtimes\codex-primary-runtime\dependencies\native\poppler\Library\bin\pdftoppm.exe")


def main() -> None:
    WORK.mkdir(exist_ok=True)
    IMAGES.mkdir(exist_ok=True)
    if not list(IMAGES.glob("page-*.png")):
        subprocess.run(
            [str(POPPLER), "-r", "200", "-png", str(PDF), str(IMAGES / "page")],
            check=True,
        )

    pages = sorted(IMAGES.glob("page-*.png"))
    if len(pages) != 103:
        raise RuntimeError(f"Expected 103 pages, found {len(pages)}")

    reader = easyocr.Reader(
        ["ru", "en"], gpu=False, verbose=False,
        model_storage_directory=str(MODELS / "model"),
        user_network_directory=str(MODELS / "network"),
    )
    with OUT.open("w", encoding="utf-8") as fh:
        fh.write("# Черновой OCR учебника Пановой\n\n")
        for index, image in enumerate(pages, start=1):
            print(f"OCR {index}/{len(pages)}", flush=True)
            # OpenCV cannot read this Windows path because it contains Cyrillic.
            # PIL supplies an in-memory image instead.
            pixels = np.array(Image.open(image).convert("RGB"))
            lines = reader.readtext(pixels, detail=0, paragraph=False)
            fh.write(f"\n\n<!-- PDF page {index} -->\n\n## Страница PDF {index}\n\n")
            fh.write("\n".join(lines))
            fh.write("\n")


if __name__ == "__main__":
    main()

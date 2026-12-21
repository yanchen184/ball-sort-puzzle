"""Converts art/raw/<name>.png scene backgrounds to src/crazygames/scenes/<id>.webp.
Usage: python to_webp.py <raw-name> <scene-id>"""
import sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
raw, scene = sys.argv[1], sys.argv[2]
img = Image.open(Path(__file__).parent / "raw" / f"{raw}.png").convert("RGB")
w = 1600
img = img.resize((w, round(img.height * w / img.width)), Image.LANCZOS)
out = ROOT / "src" / "crazygames" / "scenes" / f"{scene}.webp"
img.save(out, "WEBP", quality=80, method=6)
print(out, img.size, f"{out.stat().st_size // 1024} KB")

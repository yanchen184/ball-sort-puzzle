"""Writes a vertical gradient scene: python gradient_scene.py <scene id> <top hex> <bottom hex>"""
import sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
scene, top, bottom = sys.argv[1], sys.argv[2], sys.argv[3]
a = [int(top[i:i + 2], 16) for i in (0, 2, 4)]
b = [int(bottom[i:i + 2], 16) for i in (0, 2, 4)]
w, h = 16, 90
img = Image.new("RGB", (w, h))
for y in range(h):
    t = y / (h - 1)
    img.paste(tuple(round(a[c] + (b[c] - a[c]) * t) for c in range(3)), (0, y, w, y + 1))
out = ROOT / "src" / "crazygames" / "scenes" / f"{scene}.webp"
img.save(out, "WEBP", quality=90)
print(out, out.stat().st_size, "B")

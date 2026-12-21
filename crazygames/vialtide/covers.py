"""Adds the title band to each raw cover shot. Usage: python covers.py <raw dir> <out dir>"""
import sys
from pathlib import Path
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
from make_covers import title_band  # noqa: E402

raw, out = Path(sys.argv[1]), Path(sys.argv[2])
for name in ("1920x1080", "800x1200", "800x800"):
    w, h = map(int, name.split("x"))
    img = Image.open(raw / f"{name}.png").convert("RGB").resize((w, h), Image.LANCZOS)
    path = out / f"cover-{name}.png"
    title_band(img, "Vialtide", "seguibl.ttf").save(path, optimize=True)
    print(path, Image.open(path).size, f"{path.stat().st_size // 1024} KB")

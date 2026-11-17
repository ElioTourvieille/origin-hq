"""Extrait l'icône du logo Origin HQ (fond sombre + halo bleu) en PNG transparent. Usage : python3 scripts/make-logo-icon.py <source.png> <dossier-sortie>"""
import sys
from pathlib import Path
from PIL import Image

src, out = Path(sys.argv[1]), Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
BOX = (250, 370, 520, 595)  # zone de l'icône dans l'image source

icon = Image.open(src).convert("RGB").crop(BOX)
px = icon.load()
w, h = icon.size
# La source est sur fond sombre avec un halo bleu : l'icône est le bleu saturé (canal B ~ 254), le halo reste plus sombre.
LO, HI = 238, 250
solid = [px[x, y] for x in range(w) for y in range(h) if px[x, y][2] >= HI]
r, g, b = (round(sum(p[i] for p in solid) / len(solid)) for i in range(3))

rgba = Image.new("RGBA", (w, h))
dst = rgba.load()
for y in range(h):
    for x in range(w):
        alpha = max(0, min(255, round((px[x, y][2] - LO) * 255 / (HI - LO))))
        dst[x, y] = (r, g, b, alpha if alpha > 24 else 0)  # coupe le bruit du halo

rgba = rgba.crop(rgba.getbbox())
side = max(rgba.size)
square = Image.new("RGBA", (side, side), (0, 0, 0, 0))
square.paste(rgba, ((side - rgba.width) // 2, (side - rgba.height) // 2))
square.resize((256, 256), Image.LANCZOS).save(out / "logo-icon.png")
square.resize((64, 64), Image.LANCZOS).save(out / "favicon.png")
print(f"couleur {r},{g},{b}")

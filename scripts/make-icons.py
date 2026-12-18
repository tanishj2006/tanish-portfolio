"""Favicon set: a dot-matrix "t" with the amber full stop of tanish.dev.

    python3 scripts/make-icons.py

Writes src/app/icon.svg (browsers), src/app/apple-icon.png (180, home
screens; iOS rounds the corners itself, so it is full-bleed) and
src/app/favicon.ico (32 + 48, what Google's results prefer). Shapes only, no
font, so every size renders the same. Needs Pillow.
"""
from pathlib import Path
from PIL import Image, ImageDraw

NIGHT, PAPER, AMBER = "#0B0A0F", "#F2EDE4", "#FFB547"
# 3 x 5 lowercase t, then one gap column, then the full stop on the baseline.
T = [".#.", "###", ".#.", ".#.", ".##"]
COLS, ROWS = 5, 5
VIEW = 64
CELL = 10.5
X0 = (VIEW - COLS * CELL) / 2
Y0 = (VIEW - ROWS * CELL) / 2 + 0.5
R = CELL * 0.42  # dot radius
STOP = CELL * 1.0  # full-stop square side

def dots():
    for r, row in enumerate(T):
        for c, ch in enumerate(row):
            if ch == "#":
                yield X0 + (c + 0.5) * CELL, Y0 + (r + 0.5) * CELL

def stop_box():
    cx, cy = X0 + 4.5 * CELL, Y0 + 4.5 * CELL
    return cx - STOP / 2, cy - STOP / 2, STOP

root = Path(__file__).resolve().parent.parent
app = root / "src" / "app"

# SVG
sx, sy, ss = stop_box()
svg = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {VIEW} {VIEW}" width="{VIEW}" height="{VIEW}">',
       f'  <rect width="{VIEW}" height="{VIEW}" rx="14" fill="{NIGHT}"/>',
       f'  <g fill="{PAPER}">']
svg += [f'    <circle cx="{x:g}" cy="{y:g}" r="{R:g}"/>' for x, y in dots()]
svg += ['  </g>', f'  <rect x="{sx:g}" y="{sy:g}" width="{ss:g}" height="{ss:g}" rx="1.5" fill="{AMBER}"/>', '</svg>', '']
(app / "icon.svg").write_text("\n".join(svg))

def raster(px, rounded):
    k = 8  # supersample, then shrink for smooth edges
    s = px * k / VIEW
    img = Image.new("RGBA", (px * k, px * k), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if rounded:
        d.rounded_rectangle([0, 0, px * k - 1, px * k - 1], radius=14 * s, fill=NIGHT)
    else:
        d.rectangle([0, 0, px * k, px * k], fill=NIGHT)
    for x, y in dots():
        d.ellipse([(x - R) * s, (y - R) * s, (x + R) * s, (y + R) * s], fill=PAPER)
    d.rounded_rectangle([sx * s, sy * s, (sx + ss) * s, (sy + ss) * s], radius=1.5 * s, fill=AMBER)
    return img.resize((px, px), Image.LANCZOS)

raster(180, False).save(app / "apple-icon.png")
raster(48, True).save(app / "favicon.ico", sizes=[(32, 32), (48, 48)], append_images=[raster(32, True)])
print("icon.svg, apple-icon.png, favicon.ico written")

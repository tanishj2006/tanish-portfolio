"""Dot portrait for the share image (src/app/opengraph-image.tsx).

    python3 scripts/make-og-portrait.py

Samples public/me/portrait.png the way <DotPortrait> does (alpha = mask,
R = night dot size) and draws amber dots on a transparent PNG. Dots are
bigger than the hero's because WhatsApp shows the card ~300px wide. Needs
Pillow.
"""
from pathlib import Path
from PIL import Image, ImageDraw

AMBER = (255, 181, 71, 255)
W = 470                 # output width; height follows the data's aspect
COLS = 54               # dots across (hero desktop uses 74)
GAMMA, MIN = 0.8, 0.10  # lifts midtones so the face reads at thumbnail size
K = 4                   # supersample

root = Path(__file__).resolve().parent.parent
data = Image.open(root / "public/me/portrait.png").convert("RGBA")
iw, ih = data.size
H = round(W * ih / iw)
step = W / COLS

img = Image.new("RGBA", (W * K, H * K), (0, 0, 0, 0))
d = ImageDraw.Draw(img)
y = step / 2
while y < H:
    x = step / 2
    while x < W:
        u = min(iw - 1, int(x / W * iw))
        v = min(ih - 1, int(y / H * ih))
        r_, _, _, a = data.getpixel((u, v))
        if a >= 128:
            r = (step / 2) * (MIN + (1 - MIN) * (r_ / 255) ** GAMMA)
            d.ellipse([(x - r) * K, (y - r) * K, (x + r) * K, (y + r) * K], fill=AMBER)
        x += step
    y += step

out = root / "src/app/_og/portrait-dots.png"
img.resize((W, H), Image.LANCZOS).save(out)
print(f"wrote {out.relative_to(root)} ({W}x{H})")

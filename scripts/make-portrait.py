#!/usr/bin/env python3
"""Regenerate public/me/portrait.png from assets/me/cutout.png.

Usage:  python3 scripts/make-portrait.py   (needs: pip install opencv-python pillow numpy)

The output is a tiny RGBA "data image" read by <DotPortrait>, not a picture:
  R = dot size in Night mode (face weighted up, T-shirt toned down)
  G = dot size in Day mode   (inverted luminance: dark areas = big ink dots)
  A = cutout mask            (no dot where alpha < 50%)
If you swap the photo, re-check CROP (head to waist) and HEAD_X in globals.css
(.hero-portrait --head = head centre as a fraction of the crop width).
"""
import os
import cv2
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "assets/me/cutout.png")
OUT = os.path.join(ROOT, "public/me/portrait.png")

CROP = (663, 2080, 111, 959)  # y0, y1, x0, x1 in the 1440x2560 cutout
WIDTH = 128                   # data columns; height follows the crop aspect
FACE_END, BODY_START, BODY_GAIN = 0.30, 0.42, 0.60

a = np.array(Image.open(SRC).convert("RGBA"))
y0, y1, x0, x1 = CROP
c = a[y0:y1, x0:x1].astype(np.float32)
rgb, alpha = c[..., :3], c[..., 3] / 255

lum = 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]
lum8 = cv2.createCLAHE(clipLimit=2.2, tileGridSize=(6, 6)).apply(np.clip(lum, 0, 255).astype(np.uint8))
L = lum8.astype(np.float32) / 255

h = L.shape[0]
yn = (np.arange(h) / h)[:, None]
gain = np.clip(1 - (yn - FACE_END) / (BODY_START - FACE_END) * (1 - BODY_GAIN), BODY_GAIN, 1.0)

night = np.clip((L ** 1.15) * gain, 0, 1)
day = np.clip((1 - L) ** 0.95, 0, 1)

H = int(round(h * WIDTH / L.shape[1]))
rs = lambda m: cv2.resize(m, (WIDTH, H), interpolation=cv2.INTER_AREA)
out = np.dstack([rs(night) * 255, rs(day) * 255, np.zeros((H, WIDTH)), rs(alpha) * 255])
os.makedirs(os.path.dirname(OUT), exist_ok=True)
Image.fromarray(out.round().clip(0, 255).astype(np.uint8), "RGBA").save(OUT, optimize=True)
print(f"wrote {OUT} ({WIDTH}x{H})")

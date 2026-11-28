#!/usr/bin/env python3
"""Generate crisp 360px WebP shelf cover thumbnails and 160px Listen grid thumbnails for Storybook media."""
import json
import os
import sys
from PIL import Image

media = os.path.expanduser(sys.argv[1] if len(sys.argv) > 1 else "~/.cache/family-tv-media/storybook")
covers = 0
gallery = 0

for entry in sorted(os.listdir(media)):
    book_dir = os.path.join(media, entry)
    bj = os.path.join(book_dir, "book.json")
    if not os.path.isfile(bj):
        continue
    data = json.load(open(bj, encoding="utf-8"))
    cov = data.get("cover")
    if not cov:
        continue
    src = os.path.join(book_dir, cov)
    if not os.path.isfile(src):
        continue
    dst = os.path.join(book_dir, os.path.splitext(cov)[0] + ".thumb.webp")
    im = Image.open(src).convert("RGB")
    im.thumbnail((360, 480), Image.LANCZOS)
    im.save(dst, "WEBP", quality=82, method=4)
    covers += 1

gal_dir = os.path.join(media, "_listen", "gallery")
if os.path.isdir(gal_dir):
    th_dir = os.path.join(gal_dir, "thumbs")
    os.makedirs(th_dir, exist_ok=True)
    for fn in sorted(os.listdir(gal_dir)):
        src = os.path.join(gal_dir, fn)
        if not os.path.isfile(src) or not fn.lower().endswith((".jpg", ".jpeg", ".png", ".webp")):
            continue
        dst = os.path.join(th_dir, os.path.splitext(fn)[0] + ".webp")
        im = Image.open(src).convert("RGB")
        im.thumbnail((160, 160), Image.LANCZOS)
        im.save(dst, "WEBP", quality=80, method=4)
        gallery += 1

print(f"Generated {covers} Storybook shelf thumbs + {gallery} Listen gallery thumbs in {media}")

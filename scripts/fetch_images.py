#!/usr/bin/env python3
"""Download images listed in scripts/fetch_images.json and save web-sized WebP copies.

Each entry: {"url": "...", "dest": "img/articles/name"} -> writes name.webp (1600px wide) and name-card.webp (800px wide).
Used for generated cover images, which this repository's build environment cannot fetch directly.
"""
import io, json, os, sys, urllib.request
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
items = json.load(open(os.path.join(ROOT, "scripts", "fetch_images.json")))
for it in items:
    dest = os.path.join(ROOT, it["dest"])
    if os.path.exists(dest + ".webp"):
        print("exists", it["dest"]); continue
    with urllib.request.urlopen(it["url"], timeout=120) as r:
        im = Image.open(io.BytesIO(r.read())).convert("RGB")
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    for suffix, w in (("", 1600), ("-card", 800)):
        x = im.copy(); x.thumbnail((w, w * 2))
        x.save(dest + suffix + ".webp", "WEBP", quality=80, method=6)
    print("saved", it["dest"], im.size)

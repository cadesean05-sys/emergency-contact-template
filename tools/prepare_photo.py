#!/usr/bin/env python3
"""Crop a photo to a centered square and save it as a ~300px JPEG.

Usage:  python3 tools/prepare_photo.py my-photo.jpg [photo.jpg]
Needs:  pip install pillow pillow-heif   (pillow-heif only for iPhone .HEIC files)
"""
import sys
from PIL import Image, ImageOps

try:
    import pillow_heif; pillow_heif.register_heif_opener()
except ImportError:
    pass

src = sys.argv[1]
dst = sys.argv[2] if len(sys.argv) > 2 else "photo.jpg"
img = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
w, h = img.size
side = min(w, h)
# Faces usually sit in the upper part of a portrait photo, so bias the crop upward.
top = max(0, min(h - side, int((h - side) * 0.35)))
left = (w - side) // 2
img = img.crop((left, top, left + side, top + side)).resize((300, 300), Image.LANCZOS)
img.save(dst, "JPEG", quality=80, optimize=True, progressive=True)
print(f"Saved {dst} (300x300)")

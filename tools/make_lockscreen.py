#!/usr/bin/env python3
"""Make the 1320x2868 lock screen image with a QR code for your page.

Usage:  python3 tools/make_lockscreen.py https://YOUR-SITE.netlify.app/emergency [lockscreen.png]
Needs:  pip install qrcode pillow opencv-python-headless
The script decodes its own output and stops with an error if the QR does not
read back as exactly the URL you gave.
"""
import random, sys
import qrcode
from PIL import Image, ImageDraw, ImageFilter

W, H = 1320, 2868

def background():
    img = Image.new("RGB", (W, H), (28, 31, 30))            # dark gray base
    blobs = Image.new("RGB", (W, H), (28, 31, 30))
    d = ImageDraw.Draw(blobs)
    shapes = [  # (center x, center y, radius, color)
        (180, 300, 900, (14, 58, 42)),     # dark green
        (1250, 900, 850, (74, 50, 32)),    # brown
        (100, 1700, 800, (40, 43, 42)),    # dark gray
        (1200, 2300, 950, (16, 66, 47)),   # dark green
        (400, 2800, 700, (66, 45, 30)),    # brown
        (700, 1300, 500, (24, 48, 38)),    # green-gray
    ]
    for x, y, r, c in shapes:
        d.ellipse((x - r, y - r, x + r, y + r), fill=c)
    blobs = blobs.filter(ImageFilter.GaussianBlur(320))
    img = Image.blend(img, blobs, 0.95)
    # Fine grain so the gradient doesn't band on OLED.
    rnd = random.Random(605)
    noise = Image.effect_noise((W, H), 10).convert("L")
    img = Image.composite(img, Image.new("RGB", (W, H), (0, 0, 0)), noise.point(lambda v: 245 + (v * 10) // 255))
    return img

def qr_image(url, target_px):
    q = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_H, border=0, box_size=1)
    q.add_data(url); q.make(fit=True)
    n = q.modules_count
    box = target_px // n
    q = qrcode.QRCode(version=q.version, error_correction=qrcode.constants.ERROR_CORRECT_H, border=0, box_size=box)
    q.add_data(url); q.make(fit=False)
    return q.make_image(fill_color=(12, 15, 14), back_color="white").convert("RGB"), n, box

def build(url, out):
    img = background()
    qr, n, box = qr_image(url, 640)
    quiet = box * 4                                 # standard 4-module quiet zone
    pad = quiet + 20
    card_w = qr.width + pad * 2
    cx, cy = W // 2, int(H * 0.53)                  # a little below center: clear of the clock and the bottom buttons
    x0, y0 = cx - card_w // 2, cy - card_w // 2
    # soft shadow
    sh = Image.new("L", (W, H), 0)
    ImageDraw.Draw(sh).rounded_rectangle((x0, y0 + 24, x0 + card_w, y0 + card_w + 24), 64, fill=140)
    sh = sh.filter(ImageFilter.GaussianBlur(40))
    img = Image.composite(Image.new("RGB", (W, H), (0, 0, 0)), img, sh)
    ImageDraw.Draw(img).rounded_rectangle((x0, y0, x0 + card_w, y0 + card_w), 64, fill="white")
    img.paste(qr, (x0 + pad, y0 + pad))
    img.save(out, "PNG", optimize=True)
    return n, box, card_w

def verify(path, url):
    import cv2
    det = cv2.QRCodeDetector()
    full = cv2.imread(path)
    results = {}
    for scale in (1.0, 0.5, 0.25):
        im = cv2.resize(full, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA) if scale != 1 else full
        val, _, _ = det.detectAndDecode(im)
        results[scale] = val
    return results

if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    url = sys.argv[1]
    out = sys.argv[2] if len(sys.argv) > 2 else "lockscreen.png"
    n, box, card = build(url, out)
    res = verify(out, url)
    for s, v in res.items():
        print(f"decode at {int(s*100)}% scale: {v!r}")
    if not all(v == url for v in res.values()):
        sys.exit("ERROR: QR did not decode to the expected URL")
    im = Image.open(out)
    print(f"OK {out}: {im.size[0]}x{im.size[1]}, QR {n}x{n} modules at {box}px, card {card}px, error correction H")

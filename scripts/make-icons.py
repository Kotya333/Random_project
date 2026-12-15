"""Generate PWA icons: dark gradient + glassy code-bracket glyph."""
from PIL import Image, ImageDraw, ImageFilter
import math, os

OUT = os.path.join(os.path.dirname(__file__), "..", "public", "icons")
os.makedirs(OUT, exist_ok=True)

def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))

def make(size, maskable=False):
    img = Image.new("RGB", (size, size), (26, 26, 29))
    px = img.load()
    # diagonal gradient: charcoal -> burgundy -> charcoal
    c1, c2, c3 = (26, 26, 29), (111, 34, 50), (52, 40, 45)
    for y in range(size):
        for x in range(size):
            t = (x + y) / (2 * size)
            if t < 0.5:
                px[x, y] = lerp(c1, c2, t * 2)
            else:
                px[x, y] = lerp(c2, c3, (t - 0.5) * 2)
    # soft glow blobs
    glow = Image.new("RGB", (size, size), (0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([size*0.55, size*0.05, size*1.15, size*0.65], fill=(120, 15, 55))
    gd.ellipse([-size*0.15, size*0.55, size*0.45, size*1.15], fill=(90, 25, 40))
    glow = glow.filter(ImageFilter.GaussianBlur(size // 8))
    img = Image.blend(img, Image.composite(glow, img, glow.convert("L")), 0.55)

    d = ImageDraw.Draw(img, "RGBA")
    cx, cy = size // 2, size // 2
    s = size / 512  # scale factor
    # glass tile
    pad = int(70 * s)
    d.rounded_rectangle([pad, pad, size - pad, size - pad], radius=int(90 * s),
                        fill=(255, 255, 255, 26), outline=(255, 255, 255, 90), width=max(2, int(3 * s)))
    # code brackets </>  drawn as thick strokes
    lw = max(4, int(26 * s))
    # left <
    d.line([(cx - 95*s, cy - 70*s), (cx - 165*s, cy), (cx - 95*s, cy + 70*s)], fill=(255,255,255,235), width=lw, joint="curve")
    # right >
    d.line([(cx + 95*s, cy - 70*s), (cx + 165*s, cy), (cx + 95*s, cy + 70*s)], fill=(255,255,255,235), width=lw, joint="curve")
    # slash /
    d.line([(cx + 45*s, cy + 85*s), (cx - 45*s, cy - 85*s)], fill=(239, 158, 182, 240), width=lw)
    # dot (solved)
    d.ellipse([cx + 118*s, cy + 78*s, cx + 146*s, cy + 106*s], fill=(195, 7, 63, 240))
    return img

make(192).save(os.path.join(OUT, "icon-192-v2.png"))
make(512).save(os.path.join(OUT, "icon-512-v2.png"))
make(512, maskable=True).save(os.path.join(OUT, "icon-maskable-512-v2.png"))
make(180).save(os.path.join(OUT, "apple-touch-icon-v2.png"))
print("icons done:", os.listdir(OUT))

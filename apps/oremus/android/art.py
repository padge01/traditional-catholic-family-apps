"""Draws Oremus's Android TV banner (640x360) and launcher icon (192x192) on candlelit parchment."""
import os
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
ART = Path(os.environ.get("OREMUS_MEDIA", Path.home() / ".cache/family-tv-media/oremus")) / "art"
BG = (25, 21, 17)
GOLD = (201, 162, 75)
INK = (239, 230, 214)
SOFT = (196, 181, 158)


def load_font(size: int):
    for p in [
        "/System/Library/Fonts/Supplemental/Georgia Bold.ttf",
        "/System/Library/Fonts/Supplemental/Georgia.ttf",
    ]:
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def fit_cover(path: Path, w: int, h: int) -> Image.Image:
    im = Image.open(path).convert("RGB")
    scale = max(w / im.width, h / im.height)
    im = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)
    x0, y0 = (im.width - w) // 2, (im.height - h) // 2
    return im.crop((x0, y0, x0 + w, y0 + h))


def banner():
    W, H = 640, 360
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    d.rectangle((14, 14, W - 15, H - 15), outline=GOLD, width=2)
    ann = ART / "joyful-1-annunciation.jpg"
    if ann.exists():
        c = fit_cover(ann, 240, 224)
        img.paste(c, (42, 68))
        d.rectangle((41, 67, 42 + 240, 68 + 224), outline=GOLD, width=2)
    d.text((318, 114), "Oremus", font=load_font(52), fill=INK)
    d.text((320, 184), "Saint of the Day", font=load_font(23), fill=GOLD)
    d.text((320, 218), "Rosary & Prayers", font=load_font(22), fill=SOFT)
    out = ROOT / "android/res/drawable-xhdpi/banner.png"
    out.parent.mkdir(parents=True, exist_ok=True)
    img.save(out)


def icon():
    S = 192
    img = Image.new("RGB", (S, S), BG)
    ann = ART / "joyful-1-annunciation.jpg"
    if ann.exists():
        c = fit_cover(ann, S - 24, S - 24)
        img.paste(c, (12, 12))
    d = ImageDraw.Draw(img)
    d.rectangle((4, 4, S - 5, S - 5), outline=GOLD, width=6)
    out = ROOT / "android/res/mipmap-xxxhdpi/icon.png"
    out.parent.mkdir(parents=True, exist_ok=True)
    img.save(out)


banner()
icon()
print("drew oremus tv banner and icon")

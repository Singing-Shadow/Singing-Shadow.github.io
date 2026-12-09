#!/usr/bin/env python3
"""Generate the Pising brand kit from the archived mascot artwork.

Outputs favicons, PWA icons, a social preview card and web-optimised mascot
illustrations. Run after ``build-media.py`` (it reads a hero image).

Usage:
    python scripts/build-brand.py
"""

from __future__ import annotations

import io
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
BRAND = PUBLIC / "brand"
SOURCE = ROOT / "scripts" / "source"
MEDIA = PUBLIC / "media"
HERO = MEDIA / "1" / "1-1600.webp"

BLUE = (0, 150, 250)
ROSE = (227, 79, 111)
INK = (16, 20, 28)
PAPER = (250, 251, 252)

FONT_DIR = Path("C:/Windows/Fonts")
GEORGIA_BOLD = FONT_DIR / "georgiab.ttf"
GEORGIA_ITALIC = FONT_DIR / "georgiai.ttf"
MSYAHEI_BOLD = FONT_DIR / "msyhbd.ttc"


def font(path: Path, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(path), size=size, index=0)


def rounded_gradient(size: int, radius_ratio: float = 0.22) -> Image.Image:
    gradient = Image.new("RGB", (size, size))
    top = (16, 26, 38)
    bottom = (8, 12, 18)
    for y in range(size):
        ratio = y / max(size - 1, 1)
        gradient.paste(
            tuple(round(top[i] + (bottom[i] - top[i]) * ratio) for i in range(3)),
            (0, y, size, y + 1),
        )
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        (0, 0, size - 1, size - 1), radius=round(size * radius_ratio), fill=255
    )
    output = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    output.paste(gradient, mask=mask)
    return output


def draw_mark(size: int) -> Image.Image:
    icon = rounded_gradient(size)
    draw = ImageDraw.Draw(icon)
    # A blue halo behind the monogram.
    halo = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    hd = ImageDraw.Draw(halo)
    hd.ellipse(
        (
            round(size * 0.08),
            round(size * 0.08),
            round(size * 0.92),
            round(size * 0.92),
        ),
        fill=(*BLUE, 40),
    )
    halo = halo.filter(ImageFilter.GaussianBlur(size * 0.06))
    icon.alpha_composite(halo)
    draw = ImageDraw.Draw(icon)

    # Rose petal dot.
    dot = round(size * 0.09)
    draw.ellipse(
        (
            round(size * 0.70 - dot / 2),
            round(size * 0.20 - dot / 2),
            round(size * 0.70 + dot / 2),
            round(size * 0.20 + dot / 2),
        ),
        fill=ROSE,
    )

    monogram = "P"
    mark_font = font(GEORGIA_BOLD, round(size * 0.60))
    box = draw.textbbox((0, 0), monogram, font=mark_font)
    x = (size - (box[2] - box[0])) / 2 - box[0]
    y = (size - (box[3] - box[1])) / 2 - box[1] - size * 0.02
    draw.text((x, y), monogram, font=mark_font, fill=(255, 255, 255))

    # Thin inner border for polish.
    inset = max(1, round(size * 0.045))
    draw.rounded_rectangle(
        (inset, inset, size - inset - 1, size - inset - 1),
        radius=round(size * (0.22 - 0.04)),
        outline=(255, 255, 255, 32),
        width=max(1, round(size * 0.006)),
    )
    return icon


def write_icons() -> None:
    sizes = {
        "apple-touch-icon.png": 180,
        "icon-192.png": 192,
        "icon-512.png": 512,
        "icon-maskable-512.png": 512,
        "brand/pising-logo-256.png": 256,
    }
    for name, size in sizes.items():
        target = PUBLIC / name
        target.parent.mkdir(parents=True, exist_ok=True)
        image = draw_mark(size)
        image.save(target, optimize=True)
        print(f"icon {target.relative_to(PUBLIC)} ({size}px)")

    ico_source = draw_mark(256)
    ico_source.save(
        PUBLIC / "favicon.ico",
        format="ICO",
        sizes=[(16, 16), (32, 32), (48, 48), (64, 64)],
    )
    print("icon favicon.ico")

    (PUBLIC / "favicon.svg").write_text(
        """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Pising">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#101a26"/>
      <stop offset="1" stop-color="#080c12"/>
    </linearGradient>
  </defs>
  <rect width="64" height="64" rx="15" fill="url(#g)"/>
  <circle cx="45" cy="18" r="4" fill="#e34f6f"/>
  <text x="30" y="46" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif"
        font-weight="700" font-size="42" fill="#ffffff">P</text>
  <rect x="3" y="3" width="58" height="58" rx="12" fill="none" stroke="#ffffff" stroke-opacity="0.14" stroke-width="1"/>
</svg>
""",
        encoding="utf-8",
    )
    print("icon favicon.svg")


def build_og() -> None:
    canvas = Image.new("RGB", (1200, 630), INK)
    if HERO.is_file():
        with Image.open(HERO) as opened:
            artwork = ImageOps.exif_transpose(opened).convert("RGB")
            fitted = ImageOps.fit(artwork, (620, 630), Image.Resampling.LANCZOS)
            canvas.paste(fitted, (580, 0))
    draw = ImageDraw.Draw(canvas, "RGBA")

    # Ink panel with a soft fade into the artwork.
    panel = Image.new("RGBA", (700, 630), (0, 0, 0, 0))
    pd = ImageDraw.Draw(panel)
    for x in range(700):
        alpha = 255 if x < 520 else round(255 * (1 - (x - 520) / 180))
        pd.line((x, 0, x, 630), fill=(*INK, max(alpha, 0)))
    canvas.paste(panel, (0, 0), panel)

    # Grain-ish highlight and brand rules.
    glow = Image.new("RGBA", (1200, 630), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((-300, -260, 780, 420), fill=(*BLUE, 46))
    glow = glow.filter(ImageFilter.GaussianBlur(90))
    canvas = Image.alpha_composite(canvas.convert("RGBA"), glow).convert("RGB")

    draw = ImageDraw.Draw(canvas)
    draw.rectangle((64, 68, 72, 562), fill=ROSE)
    draw.text((104, 74), "PRIVATE ILLUSTRATION ARCHIVE", font=font(GEORGIA_BOLD, 17), fill=(180, 196, 214))
    draw.text((98, 118), "Pising", font=font(GEORGIA_ITALIC, 132), fill=(255, 255, 255))
    draw.text((106, 278), "私选插画收藏馆", font=font(MSYAHEI_BOLD, 42), fill=(255, 255, 255))
    draw.text(
        (106, 346),
        "把喜欢的画，收进一座小小的美术馆。",
        font=font(MSYAHEI_BOLD, 26),
        fill=(196, 207, 222),
    )
    draw.line((106, 430, 430, 430), fill=(255, 255, 255, 40), width=1)
    draw.text(
        (106, 452),
        "60 WORKS   10 SERIES   35 ARTISTS",
        font=font(GEORGIA_BOLD, 18),
        fill=(140, 210, 255),
    )
    draw.text(
        (106, 554),
        "singing-shadow.github.io",
        font=font(GEORGIA_BOLD, 18),
        fill=(150, 162, 178),
    )

    (PUBLIC / "og").mkdir(parents=True, exist_ok=True)
    canvas.save(PUBLIC / "og" / "og-cover.jpg", quality=88, optimize=True, progressive=True)
    print("og public/og/og-cover.jpg")
    canvas.resize((600, 315), Image.Resampling.LANCZOS).save(
        PUBLIC / "og" / "og-cover-small.jpg", quality=86, optimize=True
    )


def build_mascots() -> None:
    BRAND.mkdir(parents=True, exist_ok=True)
    # Logo avatar: keep the original pixel face crisp at small sizes.
    for name, source in (("ikou.png", "iKou.png"), ("ikou-32.png", "iKou.png")):
        target = BRAND / name
        with Image.open(SOURCE / source) as image:
            image.convert("RGBA").save(target, optimize=True)
        print(f"mascot {target.relative_to(PUBLIC)}")

    for source, name, width in (
        ("Partner_93.png", "partner-93.webp", 700),
        ("Partner_kou.png", "kou.webp", 900),
        ("Partner_aichan.png", "aichan.webp", 900),
        ("Partner_kou_awaken.png", "kou-awaken.webp", 900),
    ):
        with Image.open(SOURCE / source) as image:
            image = ImageOps.exif_transpose(image).convert("RGBA")
            height = round(image.height * width / image.width)
            image = image.resize((width, height), Image.Resampling.LANCZOS)
            target = BRAND / name
            image.save(target, format="WEBP", quality=86, method=5, optimize=True)
            print(f"mascot {target.relative_to(PUBLIC)} ({target.stat().st_size / 1024:.0f} KiB)")


def main() -> None:
    write_icons()
    build_og()
    build_mascots()


if __name__ == "__main__":
    main()

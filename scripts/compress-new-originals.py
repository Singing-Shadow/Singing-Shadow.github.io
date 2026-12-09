#!/usr/bin/env python3
"""Normalize newly imported Pixiv originals to high-quality WebP.

Existing archive files keep their original formats. Only files above the
``--min-id`` threshold are converted, so re-running the Pixiv importer cannot
silently rewrite the first 60 artworks.

Usage:
    python scripts/compress-new-originals.py
    python scripts/compress-new-originals.py --min-id 61 --max-edge 3200 --quality 90
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
META = ROOT / "scripts" / "source" / "artworks.meta.json"


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--min-id", type=int, default=61)
    parser.add_argument("--max-edge", type=int, default=3200)
    parser.add_argument("--quality", type=int, default=90)
    return parser.parse_args()


def convert(path: Path, max_edge: int, quality: int) -> Path:
    with Image.open(path) as opened:
        image = ImageOps.exif_transpose(opened)
        if image.mode not in ("RGB", "RGBA"):
            image = image.convert("RGBA" if "A" in image.getbands() else "RGB")
        image.thumbnail((max_edge, max_edge), Image.Resampling.LANCZOS)
        target = path.with_suffix(".webp")
        image.save(target, format="WEBP", quality=quality, method=6, optimize=True)
    return target


def main() -> int:
    args = parse_args()
    meta = json.loads(META.read_text(encoding="utf-8"))
    converted = 0
    saved = 0
    for work in meta:
        if int(work["id"]) < args.min_id:
            continue
        hrefs = list(work.get("href", []))
        new_hrefs = []
        for index, href in enumerate(hrefs, start=1):
            filename = str(href).replace("\\", "/").split("/")[-1]
            folder = ROOT / "public" / "media" / str(work["id"])
            source = folder / filename
            if not source.is_file():
                raise SystemExit(f"Missing imported image: {source}")
            if source.suffix.lower() == ".webp":
                new_hrefs.append(f"/public/image/original/{source.name}")
                continue
            before = source.stat().st_size
            target = convert(source, args.max_edge, args.quality)
            after = target.stat().st_size
            source.unlink()
            new_hrefs.append(f"/public/image/original/{target.name}")
            converted += 1
            saved += max(0, before - after)
            print(
                f"#{work['id']} {source.name} -> {target.name} "
                f"({before / 1048576:.1f} -> {after / 1048576:.1f} MB)"
            )
        work["href"] = new_hrefs
        work["thumbnailsHref"] = []
    META.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"converted {converted} files; saved {saved / 1048576:.1f} MB")
    return 0


if __name__ == "__main__":
    sys.exit(main())

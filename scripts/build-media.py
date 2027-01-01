#!/usr/bin/env python3
"""Build the Pising media pipeline.

Reads the curated artwork metadata, imports original images once, then emits:

* responsive WebP derivatives under ``public/media/<id>/``;
* tiny inline WebP placeholders (LQIP) and dominant colours;
* the typed artwork catalogue consumed by the Vue app;
* aggregate author / series indexes;
* ZIP bundles for multi-image works.

The script is idempotent. Pass ``--source`` on the first run to copy the
original assets into the repository; later runs only need ``--force`` when the
originals changed.

Usage:
    python scripts/build-media.py --source ../_ref/blog/picture
    python scripts/build-media.py --force
"""

from __future__ import annotations

import argparse
import base64
import hashlib
import io
import json
import re
import shutil
import sys
import zipfile
from collections import Counter
from dataclasses import dataclass
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
MEDIA = PUBLIC / "media"
DATA = ROOT / "src" / "data"
META_FILE = ROOT / "scripts" / "source" / "artworks.meta.json"

TARGET_WIDTHS = (480, 960, 1600, 2400)
WEBP_QUALITY = 82
FULL_QUALITY = 84
LQIP_WIDTH = 24

# Some legacy titles are placeholders produced by the old scraper. Keep the
# archive tidy without inventing a new title for every artwork.
TITLE_REPLACEMENTS = {
    "?": "无题",
    "…undefined": "未命名",
    "undefined": "未命名",
}


@dataclass(frozen=True)
class ImageRecord:
    filename: str
    original: str
    ext: str
    width: int
    height: int
    bytes: int
    color: str
    lqip: str
    sources: tuple[dict[str, object], ...]

    @property
    def largest(self) -> str:
        return str(self.sources[-1]["src"])

    def as_dict(self) -> dict[str, object]:
        return {
            "original": self.original,
            "ext": self.ext,
            "width": self.width,
            "height": self.height,
            "bytes": self.bytes,
            "color": self.color,
            "lqip": self.lqip,
            "src": self.largest,
            "sources": list(self.sources),
        }


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--source",
        type=Path,
        help="Directory containing the original *.jpg / *.png artwork files.",
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="Rebuild derivatives even when they are newer than their source.",
    )
    parser.add_argument(
        "--no-zip",
        action="store_true",
        help="Skip ZIP generation for multi-image works.",
    )
    return parser.parse_args()


def load_metadata() -> list[dict[str, object]]:
    raw = json.loads(META_FILE.read_text(encoding="utf-8"))
    if not isinstance(raw, list) or len(raw) < 60:
        raise SystemExit(f"Expected at least 60 artworks in {META_FILE}, found {len(raw)}")
    return raw


def load_author_links() -> dict[str, dict[str, object]]:
    path = ROOT / "scripts" / "source" / "pixiv-authors.json"
    if not path.exists():
        return {}
    raw = json.loads(path.read_text(encoding="utf-8"))
    return {str(key): value for key, value in raw.items()}


def load_author_profiles() -> dict[str, dict[str, object]]:
    path = ROOT / "scripts" / "source" / "author-profiles.json"
    if not path.exists():
        return {}
    raw = json.loads(path.read_text(encoding="utf-8"))
    return {str(key): value for key, value in raw.items()}


def expected_files(work: dict[str, object]) -> list[str]:
    href = work.get("href")
    if not isinstance(href, list) or not href:
        raise SystemExit(f"Artwork {work.get('id')} has no image hrefs")
    return [str(item).replace("\\", "/").split("/")[-1] for item in href]


def import_originals(source: Path | None, metadata: list[dict[str, object]]) -> None:
    if source is None:
        return
    if not source.is_dir():
        raise SystemExit(f"Source directory does not exist: {source}")

    seen: set[str] = set()
    for work in metadata:
        work_id = int(work["id"])
        destination = MEDIA / str(work_id)
        destination.mkdir(parents=True, exist_ok=True)
        for filename in expected_files(work):
            if filename in seen:
                raise SystemExit(f"Duplicate source filename: {filename}")
            seen.add(filename)
            target = destination / filename
            if target.exists():
                continue
            candidate = source / filename
            if not candidate.is_file():
                raise SystemExit(f"Missing source image: {candidate}")
            shutil.copy2(candidate, target)
            print(f"imported {filename} -> {target.relative_to(ROOT)}")


def iter_sources(work: dict[str, object]) -> list[tuple[str, Path]]:
    work_id = int(work["id"])
    folder = MEDIA / str(work_id)
    found: list[tuple[str, Path]] = []
    for filename in expected_files(work):
        path = folder / filename
        if not path.is_file():
            raise SystemExit(
                f"Missing original {path}. Re-run with --source pointing at the "
                "legacy picture directory."
            )
        found.append((filename, path))
    return found


def dominant_color(image: Image.Image) -> str:
    rgba = image.convert("RGBA")
    background = Image.new("RGB", rgba.size, (247, 248, 250))
    background.paste(rgba, mask=rgba.getchannel("A"))
    average = background.resize((1, 1), Image.Resampling.BOX).getpixel((0, 0))
    return "#{:02x}{:02x}{:02x}".format(*average)


def make_lqip(image: Image.Image) -> str:
    ratio = LQIP_WIDTH / max(image.width, 1)
    height = max(1, round(image.height * ratio))
    placeholder = image.resize((LQIP_WIDTH, height), Image.Resampling.LANCZOS)
    if placeholder.mode not in ("RGB", "RGBA"):
        placeholder = placeholder.convert("RGBA")
    buffer = io.BytesIO()
    placeholder.save(buffer, format="WEBP", quality=38, method=4)
    encoded = base64.b64encode(buffer.getvalue()).decode("ascii")
    return f"data:image/webp;base64,{encoded}"


def variant_name(filename: str, width: int) -> str:
    stem = Path(filename).stem
    return f"{stem}-{width}.webp"


def build_image(
    filename: str, path: Path, work_id: int, force: bool
) -> ImageRecord:
    with Image.open(path) as opened:
        image = ImageOps.exif_transpose(opened)
        if image.mode not in ("RGB", "RGBA"):
            image = image.convert("RGBA" if "A" in image.getbands() else "RGB")
        width, height = image.size
        color = dominant_color(image)
        lqip = make_lqip(image)
        original_bytes = path.stat().st_size

        folder = MEDIA / str(work_id)
        widths = [target for target in TARGET_WIDTHS if target <= width]
        if not widths:
            widths = [width]
        elif width - widths[-1] >= 160 and widths[-1] < 2400:
            widths.append(width)

        sources: list[dict[str, object]] = []
        for target_width in widths:
            if target_width >= width:
                resized = image.copy()
            else:
                target_height = max(1, round(height * target_width / width))
                resized = image.resize(
                    (target_width, target_height), Image.Resampling.LANCZOS
                )
            output = folder / variant_name(filename, target_width)
            if force or not output.exists() or output.stat().st_mtime < path.stat().st_mtime:
                quality = FULL_QUALITY if target_width >= 1600 else WEBP_QUALITY
                resized.save(
                    output,
                    format="WEBP",
                    quality=quality,
                    method=5,
                    optimize=True,
                )
                print(
                    f"  {output.relative_to(ROOT)} "
                    f"({output.stat().st_size / 1024:.0f} KiB)"
                )
            sources.append(
                {
                    "src": output.relative_to(PUBLIC).as_posix(),
                    "width": target_width,
                }
            )

    return ImageRecord(
        filename=filename,
        original=(folder / filename).relative_to(PUBLIC).as_posix(),
        ext=path.suffix.lower().lstrip("."),
        width=width,
        height=height,
        bytes=original_bytes,
        color=color,
        lqip=lqip,
        sources=tuple(sources),
    )


def clean_tags(labels: list[object]) -> list[str]:
    tags: list[str] = []
    for label in labels:
        text = str(label).strip()
        if not text or text == "*":
            continue
        if text not in tags:
            tags.append(text)
    return tags


def popularity_score(tags: list[str]) -> int:
    best = 0
    for tag in tags:
        for match in re.findall(r"(\d{3,6})", tag):
            value = int(match)
            if 100 <= value <= 500_000:
                best = max(best, value)
    return best


def clean_title(raw_title: object) -> str:
    title = str(raw_title).strip()
    return TITLE_REPLACEMENTS.get(title, title) or "未命名"


def format_ranking_source(value: object) -> object:
    """Make collector source tags readable without losing ranking provenance."""
    if value is None:
        return None
    text = str(value)
    match = re.fullmatch(r"tag (.+) popular \((permanent|recent)\)", text)
    if match:
        label = "殿堂" if match.group(2) == "permanent" else "近期"
        return f"高人气标签 · {label}：{match.group(1)}"
    return text


def build_zip(work_id: int, title: str, files: list[Path], force: bool) -> str | None:
    if len(files) < 2:
        return None
    target = MEDIA / str(work_id) / f"pising-{work_id}.zip"
    if force or not target.exists() or target.stat().st_mtime < max(
        file.stat().st_mtime for file in files
    ):
        with zipfile.ZipFile(target, "w", compression=zipfile.ZIP_STORED) as archive:
            for index, file in enumerate(files, start=1):
                suffix = file.suffix
                archive.write(file, arcname=f"{work_id:02d}-{index}{suffix}")
        print(f"  {target.relative_to(ROOT)} ({target.stat().st_size / 1048576:.1f} MiB)")
    return target.relative_to(PUBLIC).as_posix()


def write_json(path: Path, payload: object) -> None:
    text = json.dumps(payload, ensure_ascii=False, indent=2) + "\n"
    path.write_text(text, encoding="utf-8")
    print(f"wrote {path.relative_to(ROOT)}")


def main() -> int:
    args = parse_args()
    metadata = load_metadata()
    author_links = load_author_links()
    author_profiles = load_author_profiles()
    MEDIA.mkdir(parents=True, exist_ok=True)
    DATA.mkdir(parents=True, exist_ok=True)

    import_originals(args.source, metadata)

    artworks: list[dict[str, object]] = []
    all_tags: Counter[str] = Counter()

    for work in metadata:
        work_id = int(work["id"])
        title = clean_title(work.get("name"))
        author = str(work.get("author", "")).strip() or "佚名"
        series = str(work.get("category", "")).strip() or "未分类"
        tags = clean_tags(list(work.get("label", [])))
        popularity = popularity_score(tags)

        print(f"[{work_id:02d}] {title} — {author}")
        records: list[ImageRecord] = []
        paths: list[Path] = []
        for filename, path in iter_sources(work):
            records.append(build_image(filename, path, work_id, args.force))
            paths.append(path)

        download_zip = None if args.no_zip else build_zip(work_id, title, paths, args.force)

        images = [record.as_dict() for record in records]
        pixiv = work.get("pixiv")
        bookmarks = int(pixiv.get("bookmarks", 0)) if isinstance(pixiv, dict) else 0
        effective_popularity = max(popularity, bookmarks)
        artwork: dict[str, object] = {
            "id": work_id,
            "title": title,
            "author": author,
            "series": series,
            "tags": tags,
            "popularity": effective_popularity,
            "imageCount": len(images),
            "downloadZip": download_zip,
            "cover": images[0],
            "images": images,
        }
        if isinstance(pixiv, dict):
            pixiv_payload: dict[str, object] = {
                "illustId": str(pixiv.get("illustId", "")),
                "url": str(pixiv.get("url", "")),
                "authorId": str(pixiv.get("authorId", "")),
                "authorUrl": str(pixiv.get("authorUrl", "")),
                "bookmarks": int(pixiv.get("bookmarks", 0)),
                "likes": int(pixiv.get("likes", 0)),
                "views": int(pixiv.get("views", 0)),
                "createDate": pixiv.get("createDate"),
                "pageCount": int(pixiv.get("pageCount", 1)),
                "rankingSource": format_ranking_source(pixiv.get("rankingSource")),
            }
            if pixiv.get("syncedAt"):
                pixiv_payload["syncedAt"] = pixiv.get("syncedAt")
            artwork["pixiv"] = pixiv_payload
        artworks.append(artwork)
        all_tags.update(tags)

    by_author: dict[str, dict[str, object]] = {}
    by_series: dict[str, dict[str, object]] = {}
    for artwork in artworks:
        author = str(artwork["author"])
        series = str(artwork["series"])
        pixiv = artwork.get("pixiv") or {}
        bookmarks = int(pixiv.get("bookmarks", 0))
        likes = int(pixiv.get("likes", 0))
        views = int(pixiv.get("views", 0))
        author_entry = by_author.setdefault(
            author,
            {
                "name": author,
                "count": 0,
                "popularity": 0,
                "bookmarks": 0,
                "likes": 0,
                "views": 0,
                "latestId": 0,
                "series": Counter(),
            },
        )
        author_entry["count"] = int(author_entry["count"]) + 1
        author_entry["popularity"] = max(
            int(author_entry["popularity"]), int(artwork["popularity"])
        )
        author_entry["bookmarks"] = int(author_entry["bookmarks"]) + bookmarks
        author_entry["likes"] = int(author_entry["likes"]) + likes
        author_entry["views"] = int(author_entry["views"]) + views
        author_entry["latestId"] = max(int(author_entry["latestId"]), int(artwork["id"]))
        author_entry["series"].update([series])  # type: ignore[union-attr]

        series_entry = by_series.setdefault(
            series,
            {
                "name": series,
                "count": 0,
                "popularity": 0,
                "bookmarks": 0,
                "likes": 0,
                "views": 0,
                "coverId": int(artwork["id"]),
                "authors": Counter(),
            },
        )
        series_entry["count"] = int(series_entry["count"]) + 1
        series_entry["bookmarks"] = int(series_entry["bookmarks"]) + bookmarks
        series_entry["likes"] = int(series_entry["likes"]) + likes
        series_entry["views"] = int(series_entry["views"]) + views
        series_entry["authors"].update([author])  # type: ignore[union-attr]
        if int(artwork["popularity"]) > int(series_entry["popularity"]):
            series_entry["popularity"] = int(artwork["popularity"])
            series_entry["coverId"] = int(artwork["id"])

    authors = []
    for entry in by_author.values():
        series_counter: Counter[str] = entry.pop("series")  # type: ignore[assignment]
        author = str(entry["name"])
        link = author_links.get(author, {})
        profile = author_profiles.get(author, {})
        author_entry = {
            **entry,
            "topSeries": series_counter.most_common(1)[0][0],
        }
        pixiv_user_id = profile.get("pixivUserId") or link.get("pixivUserId")
        pixiv_url = profile.get("pixivUrl") or link.get("pixivUrl")
        if pixiv_user_id:
            author_entry["pixivUserId"] = str(pixiv_user_id)
            author_entry["pixivUrl"] = str(pixiv_url or f"https://www.pixiv.net/users/{pixiv_user_id}")
        if profile.get("bio"):
            author_entry["bio"] = str(profile["bio"])
        if profile.get("webpage"):
            author_entry["webpage"] = str(profile["webpage"])
        if profile.get("twitterUrl"):
            author_entry["twitterUrl"] = str(profile["twitterUrl"])
        if profile.get("totalIllusts") is not None:
            author_entry["totalIllusts"] = int(profile["totalIllusts"])
        if profile.get("refreshedAt"):
            author_entry["profileUpdatedAt"] = str(profile["refreshedAt"])
        authors.append(author_entry)
    authors.sort(key=lambda item: (-int(item["count"]), -int(item["popularity"]), str(item["name"])))

    series_list = []
    for entry in by_series.values():
        author_counter: Counter[str] = entry.pop("authors")  # type: ignore[assignment]
        series_list.append(
            {
                **entry,
                "topAuthor": author_counter.most_common(1)[0][0],
            }
        )
    series_list.sort(key=lambda item: (-int(item["count"]), str(item["name"])))

    stats = {
        "artworks": len(artworks),
        "images": sum(int(item["imageCount"]) for item in artworks),
        "authors": len(authors),
        "series": len(series_list),
        "tags": len(all_tags),
        "popular": sum(1 for item in artworks if int(item["popularity"]) > 0),
        "withPixiv": sum(1 for item in artworks if isinstance(item.get("pixiv"), dict)),
        "bookmarks": sum(
            int((item.get("pixiv") or {}).get("bookmarks", 0))
            for item in artworks
            if isinstance(item.get("pixiv"), dict)
        ),
        "likes": sum(
            int((item.get("pixiv") or {}).get("likes", 0))
            for item in artworks
            if isinstance(item.get("pixiv"), dict)
        ),
        "views": sum(
            int((item.get("pixiv") or {}).get("views", 0))
            for item in artworks
            if isinstance(item.get("pixiv"), dict)
        ),
    }

    write_json(DATA / "artworks.json", artworks)
    write_json(DATA / "authors.json", authors)
    write_json(DATA / "series.json", series_list)
    write_json(DATA / "stats.json", stats)

    digest = hashlib.sha256((DATA / "artworks.json").read_bytes()).hexdigest()[:12]
    print(f"catalogue digest: {digest}")
    print(
        f"done: {stats['artworks']} works, {stats['images']} images, "
        f"{stats['authors']} authors, {stats['series']} series"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())

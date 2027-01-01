#!/usr/bin/env python3
"""Add verified Pixiv provenance to legacy catalogue entries.

Reads the image-verified report from the round-4 research pass
(``../round4-work/legacy-matches.json``) and fills the ``pixiv`` block for old
works that lacked one. Every candidate in the report was matched by author,
title/tags, dimensions and pixel similarity against a Pixiv thumbnail; only
``high`` entries and the explicitly reviewed single-page archive cases are used.

Two high-confidence matches (artworks 5 and 55) currently point at deleted Pixiv
pages and are intentionally skipped; artwork 56 had no reliable match.

Usage: python scripts/merge-legacy-pixiv.py
"""

from __future__ import annotations

import argparse
import json
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REPORT = ROOT.parent / "round4-work" / "legacy-matches.json"
META = ROOT / "scripts" / "source" / "artworks.meta.json"
PROVENANCE = ROOT / "scripts" / "source" / "pixiv-legacy-matches.json"

# Dead Pixiv pages: do not publish 404 links or null counts.
SKIP_IDS = {5, 55, 56}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--sync-date", default=date.today().isoformat())
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    if not REPORT.exists():
        raise SystemExit(f"Missing legacy match report: {REPORT}")
    report = json.loads(REPORT.read_text(encoding="utf-8"))
    meta: list[dict[str, object]] = json.loads(META.read_text(encoding="utf-8"))
    by_id = {int(entry["id"]): entry for entry in meta}

    candidates = list(report.get("high", [])) + list(report.get("review", []))
    applied: list[dict[str, object]] = []
    skipped: list[dict[str, object]] = []
    for item in candidates:
        artwork_id = int(item["artworkId"])
        if artwork_id in SKIP_IDS:
            skipped.append({"id": artwork_id, "reason": "dead Pixiv page or unmatched"})
            continue
        entry = by_id.get(artwork_id)
        if entry is None:
            skipped.append({"id": artwork_id, "reason": "artwork not found"})
            continue
        if isinstance(entry.get("pixiv"), dict):
            skipped.append({"id": artwork_id, "reason": "already has Pixiv data"})
            continue
        illust_id = str(item.get("candidateIllustId") or item.get("illustId") or "")
        user_id = str(item.get("userId") or "")
        if not illust_id or not user_id:
            skipped.append({"id": artwork_id, "reason": "missing id"})
            continue
        bookmarks = int(item.get("bookmarks") or 0)
        likes = int(item.get("likes") or 0)
        views = int(item.get("views") or 0)
        page_count = int(item.get("pageCount") or 1)
        pixiv = {
            "illustId": illust_id,
            "url": f"https://www.pixiv.net/artworks/{illust_id}",
            "authorId": user_id,
            "authorUrl": f"https://www.pixiv.net/users/{user_id}",
            "bookmarks": bookmarks,
            "likes": likes,
            "views": views,
            "createDate": item.get("createDate"),
            "pageCount": page_count,
            "rankingSource": None,
            "syncedAt": args.sync_date,
        }
        entry["pixiv"] = pixiv
        applied.append(
            {
                "artworkId": artwork_id,
                "illustId": illust_id,
                "title": entry.get("name"),
                "author": entry.get("author"),
                "pixivTitle": item.get("pixivTitle"),
                "pixivUserName": item.get("userName"),
                "bookmarks": bookmarks,
                "likes": likes,
                "views": views,
                "pageCount": page_count,
                "similarity": item.get("similarity"),
                "confidence": item.get("confidence"),
                "note": item.get("note"),
                "evidence": item.get("evidence"),
            }
        )

    print(
        json.dumps(
            {
                "applied": len(applied),
                "skipped": skipped,
                "ids": [item["artworkId"] for item in applied],
                "remainingWithoutPixiv": [
                    int(entry["id"])
                    for entry in meta
                    if not isinstance(entry.get("pixiv"), dict)
                ],
            },
            ensure_ascii=False,
            indent=2,
        )
    )
    if args.dry_run:
        return 0

    META.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    PROVENANCE.write_text(
        json.dumps(
            {
                "generatedAt": report.get("generatedAt"),
                "method": report.get("method"),
                "applied": len(applied),
                "entries": applied,
                "skipped": skipped,
            },
            ensure_ascii=False,
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    print(f"wrote {len(applied)} legacy Pixiv blocks; provenance -> {PROVENANCE.name}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

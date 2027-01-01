#!/usr/bin/env python3
"""Import a curated round-4 Pixiv batch into the Pising catalogue.

The collector (``scripts/collect-round4.py``) writes ready batches to
``../round4-work/batches``. This script merges those entries into
``scripts/source/artworks.meta.json``, copies originals into ``public/media`` and
records the new works in ``scripts/source/pixiv-additions-round4.json``.

It is idempotent: works already present by id or illustId are skipped, and
existing author profiles are only filled where a field is missing. Run
``python scripts/build-media.py`` afterwards to regenerate derivatives and the
typed catalogue.

Usage:
    python scripts/import-round4.py --dry-run
    python scripts/import-round4.py
    python scripts/import-round4.py --batch 1
"""

from __future__ import annotations

import argparse
import json
import shutil
from datetime import date
from pathlib import Path
from typing import Iterable

ROOT = Path(__file__).resolve().parent.parent
WORKSPACE = ROOT.parent
STAGING = WORKSPACE / "round4-work"
META = ROOT / "scripts" / "source" / "artworks.meta.json"
PROFILES = ROOT / "scripts" / "source" / "author-profiles.json"
ADDITIONS = ROOT / "scripts" / "source" / "pixiv-additions-round4.json"
REPORT = STAGING / "import-report.json"
MEDIA = ROOT / "public" / "media"

# Tag hints are checked in order; the first matching series wins. Keep the
# existing catalogue names stable and use new names only for clearly distinct
# franchises.
SERIES_RULES: list[tuple[str, tuple[str, ...]]] = [
    (
        "绝区零",
        ("ゼンレスゾーンゼロ", "ZenlessZoneZero", "绝区零", "ゼンゼロ", "ZZZ"),
    ),
    (
        "明日方舟：终末地",
        ("アークナイツ:エンドフィールド", "アークナイツ：エンドフィールド", "ArknightsEndfield", "エンドフィールド"),
    ),
    ("明日方舟", ("アークナイツ", "Arknights", "明日方舟")),
    ("鸣潮", ("鳴潮", "鸣潮", "WutheringWaves", "Wuthering Waves")),
    (
        "胜利女神：NIKKE",
        ("勝利の女神:NIKKE", "勝利の女神：NIKKE", "NIKKE", "Goddess of Victory"),
    ),
    ("碧蓝航线", ("アズールレーン", "AzurLane", "碧蓝航线")),
    ("尘白禁区", ("スノブレ", "Snowbreak", "尘白禁区", "Snowbreak: Containment Zone")),
    (
        "VTuber",
        ("ホロライブ", "hololive", "にじさんじ", "バーチャルYouTuber", "VTuber", "Vtuber"),
    ),
    ("赛马娘", ("ウマ娘",)),
    ("鬼灭之刃", ("鬼滅の刃", "鬼灭之刃")),
    ("偶像大师", ("アイドルマスター", "アイマス")),
    ("Stella Sora", ("ステラソラ", "StellaSora", "Stella Sora")),
    ("Blue Archive", ("ブルーアーカイブ", "ブルアカ", "BlueArchive", "Blue Archive")),
    ("原神", ("原神", "GenshinImpact", "Genshin Impact")),
    ("崩坏：星穹铁道", ("崩壊スターレイル", "崩壊：スターレイル", "崩坏星穹铁道", "HonkaiStarRail", "Honkai: Star Rail")),
    ("Fate/Grand Order", ("Fate/GrandOrder", "FGO", "Fate/Grand Order")),
    ("Pokemon", ("ポケモン", "Pokemon", "Pokémon")),
    ("东方Project", ("東方Project", "東方", "Touhou")),
    ("初音ミク", ("初音ミク", "VOCALOID", "ボカロ")),
    ("推しの子", ("推しの子", "【推しの子】")),
    ("Arcaea", ("Arcaea",)),
    ("四月は君の嘘", ("四月は君の嘘",)),
    ("Charlotte", ("Charlotte",)),
    ("らき☆すた", ("らき☆すた", "らきすた")),
    ("轻音少女", ("けいおん", "軽音", "K-ON")),
    ("超かぐや姫！", ("超かぐや姫",)),
    ("哈利·波特", ("ハリーポッター", "Harry potter", "HarryPotter")),
    ("物语系列", ("物語シリーズ", "物语系列")),
]

ORIGINAL_HINTS = ("オリジナル", "原创", "original")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--batch", type=int, help="Only import batch-N.json.")
    parser.add_argument("--dry-run", action="store_true", help="Print the plan without writing.")
    parser.add_argument(
        "--sync-date",
        default=date.today().isoformat(),
        help="Value recorded as pixiv.syncedAt (default: today).",
    )
    return parser.parse_args()


def load_batch(path: Path) -> list[dict[str, object]]:
    raw = json.loads(path.read_text(encoding="utf-8"))
    if isinstance(raw, dict):
        raw = raw.get("works") or raw.get("entries") or raw.get("items") or []
    if not isinstance(raw, list):
        raise SystemExit(f"{path}: expected a list of works")
    return [entry for entry in raw if isinstance(entry, dict)]


def category_for(tags: Iterable[str], title: str = "") -> str:
    normalized = [str(tag).strip() for tag in tags]
    haystack = normalized + ([title.strip()] if title.strip() else [])
    for series, hints in SERIES_RULES:
        for hint in hints:
            if any(hint.casefold() in value.casefold() for value in haystack):
                return series
    if any(
        any(hint.casefold() in tag.casefold() for hint in ORIGINAL_HINTS)
        for tag in normalized
    ):
        return "原创"
    return "其他"


def clean_pixiv(raw: dict[str, object], synced_at: str) -> dict[str, object]:
    illust_id = str(raw.get("illustId", ""))
    author_id = str(raw.get("authorId", ""))
    return {
        "illustId": illust_id,
        "url": f"https://www.pixiv.net/artworks/{illust_id}",
        "authorId": author_id,
        "authorUrl": f"https://www.pixiv.net/users/{author_id}",
        "bookmarks": int(raw.get("bookmarks", 0)),
        "likes": int(raw.get("likes", 0)),
        "views": int(raw.get("views", 0)),
        "createDate": raw.get("createDate"),
        "pageCount": int(raw.get("pageCount", 1)),
        "rankingSource": raw.get("rankingSource"),
        "syncedAt": synced_at,
    }


def merge_profile(
    profiles: dict[str, object], name: str, staged: dict[str, object] | None
) -> bool:
    if not isinstance(staged, dict) or not staged:
        return False
    existing = profiles.get(name)
    if not isinstance(existing, dict):
        profiles[name] = {
            "pixivUserId": str(staged.get("pixivUserId", "")),
            "pixivUrl": str(staged.get("pixivUrl", "")),
            **{
                key: staged[key]
                for key in ("bio", "webpage", "twitterUrl", "totalIllusts", "refreshedAt")
                if staged.get(key) not in (None, "")
            },
        }
        profiles[name].setdefault("refreshedAt", "2027-01-02")
        return True
    changed = False
    for key in (
        "pixivUserId",
        "pixivUrl",
        "bio",
        "webpage",
        "twitterUrl",
        "totalIllusts",
        "refreshedAt",
    ):
        value = staged.get(key)
        if value not in (None, "") and existing.get(key) in (None, ""):
            existing[key] = value
            changed = True
    return changed


def main() -> int:
    args = parse_args()
    if not STAGING.is_dir():
        raise SystemExit(f"Staging directory not found: {STAGING}")
    batch_files = sorted((STAGING / "batches").glob("batch-*.json"))
    if args.batch is not None:
        batch_files = [path for path in batch_files if path.name == f"batch-{args.batch}.json"]
    if not batch_files:
        raise SystemExit("No ready batches found")

    meta: list[dict[str, object]] = json.loads(META.read_text(encoding="utf-8"))
    profiles: dict[str, object] = json.loads(PROFILES.read_text(encoding="utf-8"))
    existing_ids = {int(entry["id"]) for entry in meta}
    existing_illusts = {
        str(entry["pixiv"].get("illustId", ""))
        for entry in meta
        if isinstance(entry.get("pixiv"), dict)
    }

    additions: list[dict[str, object]] = []
    merged_entries: list[dict[str, object]] = []
    skipped: list[dict[str, object]] = []
    planned_series: dict[str, int] = {}

    for batch_file in batch_files:
        for entry in load_batch(batch_file):
            work_id = int(entry["id"])
            pixiv = entry.get("pixiv")
            if not isinstance(pixiv, dict):
                skipped.append({"id": work_id, "reason": "missing pixiv block"})
                continue
            illust_id = str(pixiv.get("illustId", ""))
            if work_id in existing_ids or illust_id in existing_illusts:
                skipped.append({"id": work_id, "illustId": illust_id, "reason": "already present"})
                continue
            hrefs = entry.get("href")
            if not isinstance(hrefs, list) or not hrefs:
                skipped.append({"id": work_id, "reason": "missing href"})
                continue
            filenames = [Path(str(item).replace("\\", "/")).name for item in hrefs]
            folder = STAGING / "media" / str(work_id)
            missing = [name for name in filenames if not (folder / name).is_file()]
            if missing:
                skipped.append({"id": work_id, "reason": f"missing staged files: {missing}"})
                continue
            author = str(entry.get("author", "")).strip()
            if not author:
                skipped.append({"id": work_id, "reason": "missing author"})
                continue
            tags = [str(tag) for tag in entry.get("label", []) if str(tag).strip() and str(tag) != "*"]
            series = str(entry.get("series") or category_for(tags, str(entry.get("name", ""))))
            merged = {
                "id": work_id,
                "name": str(entry.get("name", "")).strip() or "未命名",
                "href": [f"/public/image/original/{name}" for name in filenames],
                "thumbnailsHref": [],
                "category": series,
                "author": author,
                "label": tags,
                "pixiv": clean_pixiv(pixiv, args.sync_date),
            }
            merged_entries.append(merged)
            planned_series[series] = planned_series.get(series, 0) + 1
            additions.append(
                {
                    "id": work_id,
                    "illustId": illust_id,
                    "title": merged["name"],
                    "author": author,
                    "series": series,
                    "bookmarks": merged["pixiv"]["bookmarks"],
                    "likes": merged["pixiv"]["likes"],
                    "views": merged["pixiv"]["views"],
                    "pages": len(filenames),
                    "rankingSource": merged["pixiv"]["rankingSource"],
                    "source": f"ranking: {merged['pixiv']['rankingSource']}",
                    "files": [f"public\\media\\{work_id}\\{name}" for name in filenames],
                }
            )
            existing_ids.add(work_id)
            existing_illusts.add(illust_id)
            merge_profile(profiles, author, entry.get("authorProfile"))

    plan = {
        "batches": [path.name for path in batch_files],
        "newWorks": len(merged_entries),
        "skipped": skipped,
        "series": dict(sorted(planned_series.items(), key=lambda item: (-item[1], item[0]))),
        "ids": [entry["id"] for entry in merged_entries],
        "range": [merged_entries[0]["id"], merged_entries[-1]["id"]] if merged_entries else [],
        "dryRun": args.dry_run,
    }
    print(json.dumps(plan, ensure_ascii=False, indent=2))
    if args.dry_run:
        return 0

    for entry in merged_entries:
        work_id = int(entry["id"])
        target = MEDIA / str(work_id)
        target.mkdir(parents=True, exist_ok=True)
        for href in entry["href"]:
            filename = Path(str(href)).name
            source = STAGING / "media" / str(work_id) / filename
            destination = target / filename
            if not destination.exists() or source.stat().st_mtime > destination.stat().st_mtime:
                shutil.copy2(source, destination)

    meta.extend(merged_entries)
    meta.sort(key=lambda item: int(item["id"]))
    META.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    PROFILES.write_text(json.dumps(profiles, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    existing_additions: list[dict[str, object]] = (
        json.loads(ADDITIONS.read_text(encoding="utf-8")) if ADDITIONS.exists() else []
    )
    by_id = {int(item["id"]): item for item in existing_additions}
    for item in additions:
        by_id[int(item["id"])] = item
    record = [by_id[key] for key in sorted(by_id)]
    ADDITIONS.write_text(json.dumps(record, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    REPORT.write_text(json.dumps(plan, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"imported {len(merged_entries)} works; meta now {len(meta)}; profiles {len(profiles)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

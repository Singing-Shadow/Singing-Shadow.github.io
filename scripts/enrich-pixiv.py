#!/usr/bin/env python3
"""Refresh Pixiv bookmark / like / view counts for catalogue entries.

Reads scripts/source/artworks.meta.json, fetches detail JSON for every entry
that already has a `pixiv` block, and writes the current stats back. Entries
without an illustId are left untouched.

Usage: python scripts/enrich-pixiv.py
"""

from __future__ import annotations

import json
import subprocess
import sys
import time
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
META = ROOT / "scripts" / "source" / "artworks.meta.json"
CURL = r"C:\Windows\System32\curl.exe"
PROXY = "http://127.0.0.1:7890"
UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
)


def fetch_detail(illust_id: str) -> dict:
    for attempt in range(4):
        result = subprocess.run(
            [
                CURL,
                "-sS",
                "-x",
                PROXY,
                "--connect-timeout",
                "20",
                "--max-time",
                "45",
                "-H",
                "Referer: https://www.pixiv.net/",
                "-H",
                f"User-Agent: {UA}",
                f"https://www.pixiv.net/ajax/illust/{illust_id}?lang=zh",
            ],
            capture_output=True,
            timeout=60,
        )
        if result.returncode == 0 and result.stdout:
            try:
                data = json.loads(result.stdout.decode("utf-8"))
                if not data.get("error"):
                    return data["body"]
            except Exception as exc:  # noqa: BLE001
                print(f"  ! parse {illust_id}: {exc}")
        time.sleep(1.5 + attempt)
    raise RuntimeError(f"failed to fetch {illust_id}")


def main() -> int:
    meta = json.loads(META.read_text(encoding="utf-8"))
    with_pixiv = [entry for entry in meta if isinstance(entry.get("pixiv"), dict)]
    print(f"refreshing {len(with_pixiv)} Pixiv entries")
    updated = 0
    missing = []
    synced_at = date.today().isoformat()
    for index, entry in enumerate(with_pixiv, start=1):
        pixiv = entry["pixiv"]
        illust_id = str(pixiv.get("illustId", ""))
        if not illust_id:
            continue
        try:
            detail = fetch_detail(illust_id)
        except Exception as exc:  # noqa: BLE001
            print(f"  ! #{entry['id']} {illust_id}: {exc}")
            missing.append(entry["id"])
            continue
        pixiv.update(
            {
                "illustId": illust_id,
                "url": f"https://www.pixiv.net/artworks/{illust_id}",
                "authorId": str(detail.get("userId", pixiv.get("authorId", ""))),
                "authorUrl": f"https://www.pixiv.net/users/{detail.get('userId', '')}",
                "bookmarks": int(detail.get("bookmarkCount", 0)),
                "likes": int(detail.get("likeCount", 0)),
                "views": int(detail.get("viewCount", 0)),
                "createDate": detail.get("createDate") or pixiv.get("createDate"),
                "pageCount": int(detail.get("pageCount", pixiv.get("pageCount", 1))),
                "syncedAt": synced_at,
            }
        )
        updated += 1
        if index % 10 == 0 or index == len(with_pixiv):
            print(f"  [{index}/{len(with_pixiv)}] latest #{entry['id']} {pixiv['bookmarks']} bookmark / {pixiv['likes']} like")
        time.sleep(0.35)
    META.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"updated {updated} entries; missing {missing}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

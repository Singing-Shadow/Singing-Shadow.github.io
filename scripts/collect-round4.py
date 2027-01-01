#!/usr/bin/env python3
"""Round 4 Pixiv collector for the Singing-Shadow gallery.

What it does
------------
* Scans Pixiv 2026 monthly rankings (12 months, pages 1-2), the most recent
  weekly / daily / rookie rankings and the "popular" works of a set of
  high-traffic tags.
* Enriches candidate metadata through the anonymous Pixiv JSON APIs.
* Keeps a quality-ranked candidate pool (bookmarks + likes + ranking-source
  weight + new-author preference), filters unsafe / un-downloadable / duplicate
  works, and downloads 72 originals as WebP in three batches (IDs 206-277 by
  default): batch-1 immediately, batch-2 at elapsed 45 min, batch-3 at 95 min.
* Composition policy agreed with the lead: batch-1 is the overall quality band
  and may contain tag-popular(permanent) hall-of-fame works with huge bookmark
  counts; batch-2/3 prefer works with a 2026 monthly / weekly / daily / rookie
  ranking source, then tag-popular(recent), and only fall back to tag
  popular(permanent) works when the preferred groups cannot fill the batch.
  collector-summary.json reports bySource, bySourceDetail, byYear and a
  `classics` block (count, years, tags, batches, works).
* Keeps scanning / refreshing rankings and alternates until the 2-hour window
  ends, writes heartbeats (status.json), a log (collector.log), batch files,
  ready.json, alternates.json and collector-summary.json.
* Resumable: state.json stores reserved IDs, completed slots and batch state.
  Re-running the script continues where it stopped, never re-downloads a
  finished batch and never overwrites a completed batch file.

Usage
-----
    python scripts/collect-round4.py --hours 2

    # quick end-to-end test in an isolated directory (does not touch 206+):
    python scripts/collect-round4.py --work-dir round4-work/_dev/test \\
        --quick --minutes 0.2 --target 6 --batch-size 2 --start-id 900 \\
        --max-details 60 --batch2-at-min 5 --batch3-at-min 10

Environment notes
-----------------
* Pixiv is reached through a local proxy (default http://127.0.0.1:7890,
  override with --proxy or ROUND4_PROXY). The proxy must allow CONNECT to
  pixiv.net / pximg.net.
* HTTP goes through curl.exe (keep-alive batched requests, retries, adaptive
  pacing) because curl handles the local proxy / TLS more reliably than
  Python's stdlib on this machine.
* Images are converted with Pillow. If the current interpreter lacks Pillow
  (e.g. a bare system Python), the script re-executes itself with the DSH
  bundled Python runtime (or $ROUND4_PYTHON). No package installation needed.
* API safety: ranking `illust_content_type.sexual/grotesque/violent` must be
  false, detail `xRestrict == 0`, `sl <= 2`, `aiType != 2`, `illustType == 0`
  and a non-null `urls.original` are required. In practice works with
  `sl >= 4` hide their original URLs from anonymous requests, so they can
  never be downloaded and are rejected up front.
* p0 is downloaded from `urls.original`; p1+ use `img-master/..._pN_master1200`
  (same layout as the existing collection). Every page is SHA-256 / pixel
  checked against the previous pages so a p0 fallback can never be shipped as
  a second page.

This script never edits repository data, UI or public/media. It only writes
inside --work-dir (default E:\\DSH-workspace\\round4-work).
"""

from __future__ import annotations

import argparse
import calendar
import hashlib
import io
import json
import logging
import math
import os
import re
import shutil
import statistics
import subprocess
import sys
import time
import unicodedata
import urllib.parse
from collections import Counter
from dataclasses import dataclass
from datetime import datetime, timedelta
from pathlib import Path
from typing import Any, Callable, Iterable

# --------------------------------------------------------------------------
# Constants / configuration
# --------------------------------------------------------------------------

SCRIPT_PATH = Path(__file__).resolve()
REPO_ROOT = SCRIPT_PATH.parents[1]
WORKSPACE_ROOT = SCRIPT_PATH.parents[2]
DEFAULT_WORK_DIR = WORKSPACE_ROOT / "round4-work"
ARTWORKS_JSON = REPO_ROOT / "src" / "data" / "artworks.json"
AUTHOR_PROFILES_JSON = REPO_ROOT / "scripts" / "source" / "author-profiles.json"

YEAR = 2026
FALLBACK_LATEST = "20261231"
CURL_FALLBACK = r"C:\Windows\System32\curl.exe"
DEFAULT_PROXY = "http://127.0.0.1:7890"
USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
)
REFERER = "https://www.pixiv.net/"

# Ranking sources (see task-1): recent weekly / daily / rookie windows.
WEEKLY_WEEKS = 4
DAILY_DAYS = 7
ROOKIE_WEEKS = 3

# Tag source: popular(recent) + popular(permanent) of high-traffic tags.
TAG_KEYWORDS = [
    "初音ミク", "VOCALOID", "東方Project", "東方", "ブルーアーカイブ", "原神",
    "崩壊：スターレイル", "ウマ娘プリティーダービー", "学園アイドルマスター",
    "アイドルマスター", "ホロライブ", "にじさんじ", "葬送のフリーレン",
    "薬屋のひとりごと", "鬼滅の刃", "呪術廻戦", "チェンソーマン", "Fate",
    "アークナイツ", "ゼンレスゾーンゼロ", "鳴潮", "ポケットモンスター",
    "サンリオ", "オリジナル", "Arcaea", "推しの子",
]
# Only used by --quick (tests) to keep the scan short.
QUICK_MONTHS = ["20260131", "20260430", "20260831", "20261231"]
QUICK_TAGS = ["初音ミク", "VOCALOID", "ブルーアーカイブ", "原神"]

# Selection caps (per round, i.e. among the 72 new works).
MAX_PER_AUTHOR = 2
EXISTING_AUTHOR_LIMIT = 1  # existing collection authors are capped at 1 in normal tiers
VOCALOID_CAP = 8
MAX_PAGES_HARD = 4
MIN_LONG_EDGE = 1400

# WebP output settings.
WEBP_QUALITY = 90
MAX_LONG_EDGE = 3200
WEBP_METHOD = 4

# Download / request tuning.
DETAIL_BATCH = 10
DETAIL_MAX_ATTEMPTS = 3
BLOCK_BACKOFF_SEC = 35
BLOCK_BACKOFF_ROUNDS = 3
STATUS_INTERVAL_SEC = 20

# Quality tiers, best first. Selection fills from tier A downward only when
# the higher tier cannot fill the batch; the first tier that provides enough
# candidates determines the quality band of that batch.
@dataclass(frozen=True)
class Tier:
    name: str
    min_bookmarks: int
    min_likes: int
    min_long_edge: int
    max_pages: int
    existing_author_limit: int

    def ok(self, detail: dict[str, Any]) -> bool:
        long_edge = max(int(detail.get("width") or 0), int(detail.get("height") or 0))
        return (
            int(detail.get("bookmarks") or 0) >= self.min_bookmarks
            and int(detail.get("likes") or 0) >= self.min_likes
            and long_edge >= self.min_long_edge
            and int(detail.get("pageCount") or 1) <= self.max_pages
        )


TIERS: tuple[Tier, ...] = (
    Tier("A", 6000, 3500, MIN_LONG_EDGE, 3, EXISTING_AUTHOR_LIMIT),
    Tier("B", 4500, 3000, MIN_LONG_EDGE, 3, EXISTING_AUTHOR_LIMIT),
    Tier("C", 3500, 2500, MIN_LONG_EDGE, 3, EXISTING_AUTHOR_LIMIT),
    Tier("D", 2500, 1800, MIN_LONG_EDGE, 4, EXISTING_AUTHOR_LIMIT),
    Tier("E", 1500, 1200, MIN_LONG_EDGE, 4, MAX_PER_AUTHOR),
    Tier("F", 800, 600, MIN_LONG_EDGE, 4, MAX_PER_AUTHOR),
    Tier("G", 300, 200, MIN_LONG_EDGE, 4, MAX_PER_AUTHOR),
)

# Tag blacklist. `sl <= 2` + ranking flags already remove almost all adult /
# gore works; this is a second, conservative safety net.
BANNED_TAG_EXACT = {
    "sm", "ntr", "虫", "グロ", "エロ", "r18", "r-18", "r18g", "r-18g", "18禁",
    "アヘ顔", "中出し", "乱交", "調教", "緊縛", "排泄", "スカトロ", "ゾンビ",
    "殺人", "自殺", "首絞め", "拷問", "戦争", "残酷", "猟奇", "レイプ", "陵辱",
    "触手", "催眠", "寝取られ", "近親相姦", "ロリ", "ショタ", "ふたなり",
    "男根", "暴力", "流血", "虐待", "グロテスク", "成人向け", "ホラー",
}
BANNED_TAG_SUBSTR = (
    "r-18", "r18", "エロ", "グロ", "成人向け", "18禁", "レイプ", "陵辱",
    "近親相姦", "アヘ顔", "中出し", "乱交", "調教", "緊縛", "スカトロ",
    "ゾンビ", "殺人", "自殺", "首絞め", "拷問", "残酷", "猟奇", "男根",
    "ロリ", "ショタ", "ふたなり", "寝取られ", "触手", "催眠", "排泄",
    "暴力", "流血", "虐待", "ホラー",
)

# Tags that make a work count towards the VOCALOID quota (per-round cap 8).
VOCALOID_HINTS = (
    "初音ミク", "初音未来", "vocaloid", "ボカロ", "ボーカロイド", "hatsunemiku",
    "鏡音リン", "鏡音レン", "巡音ルカ", "meiko", "kaito", "重音テト", "可不",
    "花隈千冬", "歌愛ユキ", "gumi", "結月ゆかり", "ずんだもん", "音街ウナ",
    "v flower", "flower", "初音ミクシンフォニー",
)

PROFILE_FIELDS = ("pixivUserId", "pixivUrl", "bio", "webpage", "twitterUrl", "totalIllusts")
SRC_ORDER = {"monthly": 0, "weekly": 1, "daily": 2, "rookie": 3, "tag": 4}
SRC_BONUS = {
    "monthly": lambda r: max(0, 60 - int(r or 99)) * 8,
    "weekly": lambda r: max(0, 51 - int(r or 99)) * 6,
    "daily": lambda r: max(0, 51 - int(r or 99)) * 5,
    "rookie": lambda r: max(0, 51 - int(r or 99)) * 7,
}
NEW_AUTHOR_BONUS = 400.0
TAG_SOURCE_BONUS = {"recent": 45.0, "permanent": 25.0}

LOG = logging.getLogger("collector")


# --------------------------------------------------------------------------
# Small helpers
# --------------------------------------------------------------------------


def iso_now(epoch: float | None = None) -> str:
    dt = datetime.fromtimestamp(epoch if epoch is not None else time.time()).astimezone()
    return dt.isoformat(timespec="seconds")


def atomic_write_json(path: Path, data: Any, *, indent: int | None = 2) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(f"{path.name}.tmp-{os.getpid()}")
    text = json.dumps(data, ensure_ascii=False, indent=indent)
    tmp.write_text(text + "\n", encoding="utf-8")
    os.replace(tmp, path)


def read_json(path: Path, default: Any = None) -> Any:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return default


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def norm_text(value: Any) -> str:
    text = unicodedata.normalize("NFKC", str(value or ""))
    return re.sub(r"\s+", " ", text).strip().casefold()


def fmt_ymd(date: str) -> str:
    """'20261231' -> '2026-12-31' (tolerates already formatted strings)."""
    s = str(date or "")
    if re.fullmatch(r"\d{8}", s):
        return f"{s[:4]}-{s[4:6]}-{s[6:8]}"
    return s


def month_ends(year: int) -> list[str]:
    out = []
    for m in range(1, 13):
        out.append(f"{year}{m:02d}{calendar.monthrange(year, m)[1]:02d}")
    return out


def human_secs(seconds: float) -> str:
    seconds = int(max(0, seconds))
    return f"{seconds // 60}m{seconds % 60:02d}s"


def chunks(items: list[Any], size: int) -> Iterable[list[Any]]:
    for i in range(0, len(items), size):
        yield items[i : i + size]


def stat_block(values: list[float]) -> dict[str, Any]:
    if not values:
        return {"min": None, "median": None, "max": None, "mean": None}
    ordered = sorted(values)
    return {
        "min": ordered[0],
        "median": int(round(statistics.median(ordered))),
        "max": ordered[-1],
        "mean": round(statistics.fmean(ordered), 1),
    }


def pixel_hash(image: Any) -> str:
    import hashlib as _hashlib

    small = image.convert("RGB").resize((32, 32))
    return _hashlib.sha256(small.tobytes()).hexdigest()


def pid_alive(pid: int) -> bool:
    if pid <= 0:
        return False
    if os.name == "nt":
        try:
            import ctypes

            kernel32 = ctypes.windll.kernel32
            handle = kernel32.OpenProcess(0x1000, False, pid)  # QUERY_LIMITED_INFORMATION
            if not handle:
                return False
            code = ctypes.c_ulong()
            ok = kernel32.GetExitCodeProcess(handle, ctypes.byref(code))
            kernel32.CloseHandle(handle)
            return bool(ok) and code.value == 259  # STILL_ACTIVE
        except Exception:
            return False
    try:
        os.kill(pid, 0)
        return True
    except OSError:
        return False


# --------------------------------------------------------------------------
# Pillow bootstrap: system Python may not have Pillow, the DSH runtime does.
# --------------------------------------------------------------------------


def find_pillow_python() -> Path | None:
    candidates: list[Path] = []
    for env_name in ("ROUND4_PYTHON", "DSH_PYTHON"):
        value = os.environ.get(env_name)
        if value:
            candidates.append(Path(value))
    dsh_home = os.environ.get("DSH_HOME")
    homes = [Path(dsh_home)] if dsh_home else []
    homes.append(Path.home() / ".dsh")
    for home in homes:
        base = home / "dsh-runtimes" / "dsh-primary-runtime" / "dependencies" / "python"
        candidates.extend([base / "python.exe", base / "python"])
    candidates.append(Path(sys.executable))
    seen: set[str] = set()
    for cand in candidates:
        key = str(cand).casefold()
        if key in seen:
            continue
        seen.add(key)
        try:
            if not cand.is_file():
                continue
            if cand.resolve() == Path(sys.executable).resolve():
                continue
            probe = subprocess.run(
                [str(cand), "-c", "import PIL"], capture_output=True, timeout=25
            )
            if probe.returncode == 0:
                return cand
        except Exception:
            continue
    return None


def ensure_pillow() -> None:
    try:
        import PIL  # noqa: F401

        return
    except Exception:
        pass
    if os.environ.get("ROUND4_PILLOW_REEXEC") == "1":
        sys.stderr.write(
            "[collector] Pillow is not available in the current Python and the "
            "fallback interpreter also failed. Set ROUND4_PYTHON to a Python with Pillow.\n"
        )
        raise SystemExit(2)
    alt = find_pillow_python()
    if alt is None:
        sys.stderr.write(
            "[collector] Pillow is required for WebP conversion. Current interpreter: "
            f"{sys.executable}. Install Pillow (pip install pillow) or set ROUND4_PYTHON.\n"
        )
        raise SystemExit(2)
    sys.stdout.write(
        f"[collector] Pillow not found in {sys.executable}; re-executing with {alt}\n"
    )
    sys.stdout.flush()
    env = os.environ.copy()
    env["ROUND4_PILLOW_REEXEC"] = "1"
    env["PYTHONUTF8"] = "1"
    env["PYTHONIOENCODING"] = "utf-8"
    code = subprocess.call([str(alt), str(SCRIPT_PATH), *sys.argv[1:]], env=env)
    raise SystemExit(code)


# --------------------------------------------------------------------------
# HTTP layer (curl)
# --------------------------------------------------------------------------


class Fetcher:
    """curl based JSON / binary fetcher with pacing, retries and tick callback."""

    def __init__(
        self,
        tmp_dir: Path,
        curl: str,
        proxy: str | None,
        pace: float,
        on_tick: Callable[[], None] | None = None,
    ) -> None:
        self.tmp_dir = tmp_dir
        self.curl = curl
        self.proxy = proxy
        self.pace = max(0.0, pace)
        self.on_tick = on_tick
        self.requests = 0
        self._seq = 0
        self.blocks = 0

    # -- low level ---------------------------------------------------------
    def _base(self, accept: str, timeout: int) -> list[str]:
        cmd = [self.curl, "-sS"]
        if self.proxy:
            cmd += ["-x", self.proxy]
        cmd += [
            "--connect-timeout", "15",
            "--max-time", str(timeout),
            "-H", f"Referer: {REFERER}",
            "-H", f"User-Agent: {USER_AGENT}",
            "-H", f"Accept: {accept}",
        ]
        return cmd

    def _run(self, cmd: list[str], timeout: int) -> subprocess.CompletedProcess | None:
        try:
            return subprocess.run(cmd, capture_output=True, timeout=timeout)
        except subprocess.TimeoutExpired:
            LOG.warning("curl timed out after %ss", timeout)
            return None
        except Exception as exc:  # pragma: no cover - environment specific
            LOG.warning("curl failed to start: %s", exc)
            return None

    def _sleep(self, seconds: float) -> None:
        end = time.time() + max(0.0, seconds)
        while True:
            if self.on_tick:
                try:
                    self.on_tick()
                except Exception:
                    pass
            remaining = end - time.time()
            if remaining <= 0:
                break
            time.sleep(min(0.8, remaining))

    def _pace(self, started: float, count: int) -> None:
        if self.pace <= 0 or count <= 0:
            return
        remaining = self.pace * count - (time.time() - started)
        if remaining > 0:
            self._sleep(remaining)

    # -- JSON --------------------------------------------------------------
    def fetch_json_batch(
        self, items: list[tuple[str, str]], timeout: int = 40
    ) -> dict[str, Any]:
        """Fetch several URLs in one curl process (keep-alive) and parse JSON."""
        if not items:
            return {}
        self._seq += 1
        folder = self.tmp_dir / f"json-{os.getpid()}-{self._seq}"
        folder.mkdir(parents=True, exist_ok=True)
        cmd = self._base("application/json", timeout)
        paths: dict[str, Path] = {}
        for index, (key, url) in enumerate(items):
            path = folder / f"{index:03d}.json"
            paths[key] = path
            cmd += ["-o", str(path), url]
        started = time.time()
        self._run(cmd, timeout + 30)
        self.requests += len(items)
        result: dict[str, Any] = {}
        for key, path in paths.items():
            try:
                if path.exists() and path.stat().st_size > 0:
                    result[key] = json.loads(path.read_text(encoding="utf-8"))
            except Exception:
                pass
        self._pace(started, len(items))
        shutil.rmtree(folder, ignore_errors=True)
        return result

    def fetch_json_items(
        self,
        items: dict[str, str],
        stage: str,
        *,
        batch_size: int = 8,
        attempts: int = 3,
    ) -> dict[str, Any]:
        """Fetch a dict of key->url with per-batch retries. Failed keys are absent."""
        pending = dict(items)
        result: dict[str, Any] = {}
        for attempt in range(attempts):
            if not pending:
                break
            keys = list(pending)
            for group in chunks(keys, batch_size):
                got = self.fetch_json_batch([(k, pending[k]) for k in group])
                for k, value in got.items():
                    if value is not None:
                        result[k] = value
            pending = {k: u for k, u in pending.items() if k not in result}
            if pending:
                LOG.warning(
                    "%s: %d/%d requests failed (attempt %d/%d)",
                    stage, len(pending), len(items), attempt + 1, attempts,
                )
                self._sleep(1.5 * (attempt + 1))
        return result

    def fetch_json_single(self, url: str, *, retries: int = 2, backoff: float = 1.2) -> Any:
        for attempt in range(max(1, retries)):
            got = self.fetch_json_batch([("one", url)], timeout=35)
            value = got.get("one")
            if value is not None:
                return value
            if attempt + 1 < retries:
                self._sleep(backoff * (attempt + 1))
        return None

    # -- binaries ----------------------------------------------------------
    def fetch_downloads(self, jobs: list[tuple[str, Path]], timeout: int = 90) -> dict[str, bool]:
        """Download (url, path) jobs in one curl process; returns path->non-empty."""
        if not jobs:
            return {}
        cmd = self._base("image/avif,image/webp,image/apng,image/*,*/*;q=0.8", timeout)
        for url, path in jobs:
            cmd += ["-o", str(path), url]
        started = time.time()
        self._run(cmd, timeout + 40)
        self.requests += len(jobs)
        self._pace(started, len(jobs))
        return {
            str(path): bool(path.exists() and path.stat().st_size > 0)
            for _, path in jobs
        }


# --------------------------------------------------------------------------
# URL builders / response parsing
# --------------------------------------------------------------------------


def ranking_url(mode: str, date: str | None, page: int = 1) -> str:
    url = (
        "https://www.pixiv.net/ranking.php?"
        f"mode={mode}&content=illust&p={page}&format=json"
    )
    if date:
        url += f"&date={date}"
    return url


def search_popular_url(tag: str) -> str:
    quoted = urllib.parse.quote(tag, safe="")
    return (
        f"https://www.pixiv.net/ajax/search/artworks/{quoted}"
        f"?word={quoted}&order=popular_d&mode=all&p=1&s_mode=s_tag&type=all&lang=zh"
    )


def detail_url(illust_id: str) -> str:
    return f"https://www.pixiv.net/ajax/illust/{illust_id}?lang=zh"


def user_url(user_id: str) -> str:
    return f"https://www.pixiv.net/ajax/user/{user_id}?full=1&lang=zh"


def user_profile_all_url(user_id: str) -> str:
    return f"https://www.pixiv.net/ajax/user/{user_id}/profile/all?lang=zh"


def parse_detail_response(resp: Any) -> dict[str, Any] | None:
    """Return the detail body for a valid response, else None."""
    if not isinstance(resp, dict):
        return None
    if resp.get("error"):
        return None
    body = resp.get("body")
    if not isinstance(body, dict) or not body.get("illustId"):
        return None
    return body


def parse_body(resp: Any) -> dict[str, Any] | None:
    if not isinstance(resp, dict) or resp.get("error"):
        return None
    body = resp.get("body")
    return body if isinstance(body, dict) else None


def banned_tag(tags: Iterable[Any]) -> str | None:
    for raw in tags or []:
        tag = str(raw).strip()
        low = tag.casefold()
        if low in BANNED_TAG_EXACT:
            return tag
        for kw in BANNED_TAG_SUBSTR:
            if kw in low:
                return tag
    return None


def is_vocaloid(tags: Iterable[Any]) -> bool:
    joined = " ".join(str(t).casefold() for t in tags)
    return any(hint in joined for hint in VOCALOID_HINTS)


def source_key(source: dict[str, Any]) -> tuple[Any, ...]:
    if source["type"] == "tag":
        return ("tag", source.get("tag"), source.get("kind"))
    return (source["type"], source.get("date"), source.get("page"), source.get("rank"))


def source_sort_key(source: dict[str, Any]) -> tuple[Any, ...]:
    kind = source["type"]
    rank = int(source.get("rank") or 999)
    date = int(source.get("date") or 0)
    if kind == "monthly":
        return (0, rank, -date)
    if kind in ("weekly", "daily", "rookie"):
        return (SRC_ORDER[kind], rank, -date)
    return (4, 0 if source.get("kind") == "recent" else 1, 0)


def format_source(source: dict[str, Any]) -> str:
    kind = source["type"]
    rank = source.get("rank")
    date = str(source.get("date") or "")
    if kind == "monthly":
        return f"monthly #{rank} ({date[:4]}-{date[4:6]})"
    if kind == "weekly":
        return f"weekly #{rank} ({fmt_ymd(date)})"
    if kind == "daily":
        return f"daily #{rank} ({fmt_ymd(date)})"
    if kind == "rookie":
        return f"rookie #{rank} ({fmt_ymd(date)})"
    return f"tag {source.get('tag')} popular ({source.get('kind')})"


# --------------------------------------------------------------------------
# Collector
# --------------------------------------------------------------------------


class Collector:
    def __init__(self, args: argparse.Namespace) -> None:
        self.args = args
        self.workdir = Path(args.work_dir).resolve()
        self.dry_run = bool(args.dry_run)
        self.quick = bool(args.quick)
        self.exit_when_done = bool(args.exit_when_done)
        self.start_id = int(args.start_id)
        self.target = int(args.target)
        self.batch_size = int(args.batch_size)
        if self.target < 1 or self.batch_size < 1:
            raise SystemExit("--target and --batch-size must be positive")
        self.batch_count = int(math.ceil(self.target / self.batch_size))
        self.batch_need = {
            n: min(self.batch_size, self.target - (n - 1) * self.batch_size)
            for n in range(1, self.batch_count + 1)
        }
        if args.minutes is not None:
            self.duration = float(args.minutes) * 60.0
        elif args.hours is not None:
            self.duration = float(args.hours) * 3600.0
        else:
            self.duration = 2.0 * 3600.0
        self.duration = max(1.0, self.duration)
        self.max_details = int(args.max_details or 0)
        self.batch2_at = float(args.batch2_at_min) * 60.0
        self.batch3_at = float(args.batch3_at_min) * 60.0
        self.curl = args.curl or os.environ.get("ROUND4_CURL") or (
            shutil.which("curl") or CURL_FALLBACK
        )
        self.proxy = args.proxy if args.proxy is not None else (
            os.environ.get("ROUND4_PROXY") or DEFAULT_PROXY
        )
        self.pace = max(0.0, float(args.pace))
        self.phase = "init"
        self.action = "starting"
        self.errors: list[dict[str, Any]] = []
        self._last_status_write = 0.0
        self._state_loaded = False
        self._canary_fail_streak = 0
        self._canary_changed = False
        self._lock_owned = False
        self.existing_ids: set[str] = set()
        self.existing_pairs: set[tuple[str, str]] = set()
        self.existing_author_ids: set[str] = set()
        self.existing_author_names: set[str] = set()
        self.existing_profiles: dict[str, dict[str, Any]] = {}
        self.existing_profile_names: set[str] = set()
        self.existing_profiles_by_uid: dict[str, dict[str, Any]] = {}
        self.candidates: dict[str, dict[str, Any]] = {}
        self.staged: dict[str, dict[str, Any]] = {}
        self.state: dict[str, Any] = {}
        self.fetcher: Fetcher | None = None

    # -- setup / persistence ----------------------------------------------
    def _init_dirs(self) -> None:
        self.workdir.mkdir(parents=True, exist_ok=True)
        (self.workdir / "batches").mkdir(exist_ok=True)
        (self.workdir / "media").mkdir(exist_ok=True)
        (self.workdir / ".tmp").mkdir(exist_ok=True)

    def _load_repo_data(self) -> None:
        """Load the frozen "existing collection" baseline.

        The baseline is snapshotted on the first run into
        workdir/baseline-existing.json and reused afterwards. This keeps the
        exclusion of the original 166 works, the existing-author detection and
        the existing author profiles stable even if the repository data is
        updated (e.g. batch-1 imported) while this round is still running.
        """
        baseline_path = self.workdir / "baseline-existing.json"
        baseline = read_json(baseline_path)
        if not isinstance(baseline, dict) or not isinstance(baseline.get("pixivIds"), list):
            baseline = self._snapshot_repo_baseline()
            if not self.dry_run:
                atomic_write_json(baseline_path, baseline, indent=1)
                LOG.info(
                    "baseline-existing.json created: %d works, %d pixiv ids, %d profiles",
                    baseline["artworksCount"], len(baseline["pixivIds"]), len(baseline["profiles"]),
                )
        else:
            LOG.info(
                "using frozen existing baseline: %d works, %d pixiv ids, %d profiles",
                baseline.get("artworksCount", 0), len(baseline.get("pixivIds", [])),
                len(baseline.get("profiles", {})),
            )
        self.existing_ids = {str(x) for x in baseline.get("pixivIds", [])}
        self.existing_pairs = {
            (str(pair[0]), str(pair[1]))
            for pair in baseline.get("titleAuthorPairs", [])
            if isinstance(pair, (list, tuple)) and len(pair) == 2
        }
        self.existing_author_ids = {str(x) for x in baseline.get("authorIds", [])}
        self.existing_author_names = {str(x) for x in baseline.get("authorNames", [])}
        self.existing_profiles = {
            str(name): profile
            for name, profile in (baseline.get("profiles") or {}).items()
            if isinstance(profile, dict)
        }
        self.existing_profile_names = {
            norm_text(name) for name in self.existing_profiles
        } | {str(x) for x in baseline.get("profileNames", [])}
        self.existing_profiles_by_uid = {}
        for profile in self.existing_profiles.values():
            uid = str(profile.get("pixivUserId") or "").strip()
            if uid:
                self.existing_profiles_by_uid[uid] = profile

    def _snapshot_repo_baseline(self) -> dict[str, Any]:
        arts = read_json(ARTWORKS_JSON, []) or []
        pixiv_ids: set[str] = set()
        pairs: set[tuple[str, str]] = set()
        author_ids: set[str] = set()
        author_names: set[str] = set()
        for art in arts:
            if not isinstance(art, dict):
                continue
            author = norm_text(art.get("author"))
            title = norm_text(art.get("title") or art.get("name"))
            if author:
                author_names.add(author)
            pixiv = art.get("pixiv") or {}
            iid = str(pixiv.get("illustId") or "").strip()
            if iid:
                pixiv_ids.add(iid)
                aid = str(pixiv.get("authorId") or "").strip()
                if aid:
                    author_ids.add(aid)
            else:
                # Title+author matching is only needed for the old works that
                # have no Pixiv illustId. Works with an illustId are excluded by
                # exact id, so generic titles such as "无题" by the same author
                # are not treated as duplicates.
                pairs.add((title, author))
        profiles = read_json(AUTHOR_PROFILES_JSON, {}) or {}
        clean_profiles: dict[str, dict[str, Any]] = {}
        profile_names: set[str] = set()
        if isinstance(profiles, dict):
            for name, profile in profiles.items():
                if not isinstance(profile, dict):
                    continue
                clean_profiles[str(name)] = profile
                profile_names.add(norm_text(name))
        return {
            "createdAt": iso_now(),
            "note": "frozen snapshot of the collection as it was when round-4 started",
            "artworksCount": len(arts),
            "pixivIds": sorted(pixiv_ids),
            "titleAuthorPairs": sorted([list(p) for p in pairs]),
            "authorIds": sorted(author_ids),
            "authorNames": sorted(author_names),
            "profileNames": sorted(profile_names),
            "profiles": clean_profiles,
        }

    def _new_state(self, now: float) -> dict[str, Any]:
        batches = {}
        for n in range(1, self.batch_count + 1):
            batches[str(n)] = {
                "batch": n,
                "size": self.batch_need[n],
                "status": "pending",
                "slots": [],
                "readyAt": None,
                "floorKey": None,
                "ids": [],
            }
        return {
            "version": 1,
            "createdAt": iso_now(now),
            "startedAt": iso_now(now),
            "startedAtEpoch": now,
            "durationSec": self.duration,
            "plannedEndAt": iso_now(now + self.duration),
            "plannedEndAtEpoch": now + self.duration,
            "target": self.target,
            "batchSize": self.batch_size,
            "startId": self.start_id,
            "batches": batches,
            "initialScanDone": False,
            "initialScanAt": None,
            "latestDates": {},
            "lastRefreshAt": None,
            "lastTagRefresh": None,
            "canaryIds": [],
            "failures": [],
            "blockEvents": 0,
            "runCount": 0,
            "lastRunAt": None,
        }

    def _load_state(self) -> None:
        now = time.time()
        state = read_json(self.workdir / "state.json")
        if not isinstance(state, dict):
            state = self._new_state(now)
        else:
            # Make sure the configured batch set exists (config change tolerance).
            state.setdefault("batches", {})
            for n in range(1, self.batch_count + 1):
                key = str(n)
                if key not in state["batches"]:
                    state["batches"][key] = {
                        "batch": n, "size": self.batch_need[n], "status": "pending",
                        "slots": [], "readyAt": None, "floorKey": None, "ids": [],
                    }
            state.setdefault("failures", [])
            state.setdefault("canaryIds", [])
            state.setdefault("latestDates", {})
            self.state = state  # needed by _all_ready() below
            # Resume after the planned end: extend the window so remaining batches
            # can still be delivered (unless everything is already ready).
            if now >= float(state.get("plannedEndAtEpoch") or 0) and not self._all_ready():
                new_end = now + self.duration
                state["plannedEndAtEpoch"] = new_end
                state["plannedEndAt"] = iso_now(new_end)
                state["durationSec"] = self.duration
                LOG.info(
                    "Resume after planned end: extending window by %s (new plannedEndAt %s)",
                    human_secs(self.duration), state["plannedEndAt"],
                )
        state["runCount"] = int(state.get("runCount") or 0) + 1
        state["lastRunAt"] = iso_now(now)
        self.state = state
        self._state_loaded = True

    def _load_candidates(self) -> None:
        data = read_json(self.workdir / "candidates.json", {})
        self.candidates = data if isinstance(data, dict) else {}
        self._refresh_derived()

    def _load_staged(self) -> None:
        data = read_json(self.workdir / "authors-staged.json", {})
        self.staged = data if isinstance(data, dict) else {}
        # Reconcile newAuthor flags with the frozen existing baseline (the
        # first run may have staged profiles before the baseline was available).
        changed = False
        for name, record in self.staged.items():
            if not isinstance(record, dict):
                continue
            author_name = str(record.get("authorName") or name)
            uid = str(record.get("pixivUserId") or "")
            correct = self._is_new_author(author_name, uid)
            if bool(record.get("newAuthor")) != correct:
                record["newAuthor"] = correct
                changed = True
        if changed:
            LOG.info("reconciled newAuthor flags in authors-staged.json against the baseline")
            self.save_staged()

    def _apply_baseline_filters(self) -> None:
        """Re-check already-enriched candidates against the frozen baseline.

        Needed when resuming state that was produced before the baseline /
        `_load_repo_data()` fix: those candidates may include works from the
        original collection or may have been scored without existing-author
        knowledge. Candidates already published in a ready batch are protected.
        """
        protected: set[str] = set()
        for batch in self.state.get("batches", {}).values():
            if batch.get("status") == "ready":
                for slot in batch.get("slots", []):
                    if slot.get("illustId"):
                        protected.add(str(slot["illustId"]))
        rejected: list[str] = []
        for cand in self.candidates.values():
            if cand.get("status") not in ("enriched", "reserved", "failed_download"):
                continue
            iid = str(cand["illustId"])
            if iid in protected:
                continue
            detail = cand.get("detail") or {}
            reason = None
            if iid in self.existing_ids:
                reason = "existing_illust"
            else:
                pair = (
                    norm_text(detail.get("title") or cand.get("title")),
                    norm_text(detail.get("author") or cand.get("author")),
                )
                if pair in self.existing_pairs:
                    reason = "existing_title_author"
            if reason:
                cand["status"] = "rejected"
                cand["rejectStage"] = "baseline"
                cand["rejectReason"] = reason
                cand["rejectedAt"] = iso_now()
                rejected.append(iid)
        if rejected:
            LOG.info(
                "baseline filter rejected %d previously-enriched candidate(s): %s",
                len(rejected), ", ".join(rejected[:10]),
            )
            self._reset_invalid_in_progress_batches()
            self.save_candidates()

    def _reset_invalid_in_progress_batches(self) -> None:
        """Drop slots of unfinished batches that reference rejected candidates."""
        for n in range(1, self.batch_count + 1):
            batch = self.state["batches"][str(n)]
            if batch.get("status") not in ("in_progress", "stalled"):
                continue
            if self._batch_file(n).exists():
                continue
            slots = batch.get("slots") or []
            invalid = False
            for slot in slots:
                iid = slot.get("illustId")
                cand = self.candidates.get(iid) if iid else None
                if not iid or not cand or cand.get("status") == "rejected":
                    invalid = True
                    break
            if not invalid:
                continue
            LOG.warning("resetting unfinished batch-%d because a candidate was rejected", n)
            for slot in slots:
                iid = slot.get("illustId")
                cand = self.candidates.get(iid) if iid else None
                if cand and cand.get("status") == "reserved":
                    cand["status"] = "enriched"
                    for key in ("reservedId", "reservedBatch"):
                        cand.pop(key, None)
                media_id = int(slot.get("id") or 0)
                media_dir = self.workdir / "media" / str(media_id)
                if media_id and media_dir.exists():
                    shutil.rmtree(media_dir, ignore_errors=True)
            batch["slots"] = []
            batch["status"] = "pending"
            batch["floorKey"] = None
            batch["ids"] = []
            batch["readyAt"] = None

    def _refresh_derived(self) -> None:
        """Recompute new-author / vocaloid / score fields after (re)loading."""
        for cand in self.candidates.values():
            detail = cand.get("detail")
            if not isinstance(detail, dict):
                continue
            cand["isNewAuthor"] = self._is_new_author(cand["author"], cand["authorId"])
            cand["vocaloid"] = is_vocaloid(detail.get("tags") or [])
            self._set_source_and_score(cand)

    def save_state(self) -> None:
        if self.dry_run:
            return
        atomic_write_json(self.workdir / "state.json", self.state, indent=1)

    def save_candidates(self) -> None:
        if self.dry_run:
            return
        atomic_write_json(self.workdir / "candidates.json", self.candidates, indent=None)

    def save_staged(self) -> None:
        if self.dry_run:
            return
        atomic_write_json(self.workdir / "authors-staged.json", self.staged, indent=2)

    def _acquire_lock(self) -> None:
        lock = self.workdir / ".lock"
        if lock.exists():
            data = read_json(lock, {}) or {}
            pid = int(data.get("pid") or 0)
            if pid and pid != os.getpid() and pid_alive(pid):
                raise SystemExit(
                    f"Another collector is already running in {self.workdir} (pid {pid}). "
                    "Refusing to start a second writer."
                )
            LOG.warning("Removing stale lock (pid %s is not running)", pid or "?")
        lock.write_text(
            json.dumps({"pid": os.getpid(), "startedAt": iso_now(), "argv": sys.argv}, ensure_ascii=False),
            encoding="utf-8",
        )
        self._lock_owned = True

    def _release_lock(self) -> None:
        if not self._lock_owned:
            return
        lock = self.workdir / ".lock"
        try:
            data = read_json(lock, {}) or {}
            if int(data.get("pid") or 0) == os.getpid():
                lock.unlink(missing_ok=True)
        except Exception:
            pass
        self._lock_owned = False

    # -- error / status ----------------------------------------------------
    def record_error(self, stage: str, illust_id: str | None, message: str) -> None:
        entry = {"at": iso_now(), "stage": stage, "illustId": illust_id, "error": str(message)[:300]}
        self.errors.append(entry)
        if len(self.errors) > 100:
            self.errors = self.errors[-100:]

    def record_failure(self, stage: str, illust_id: str | None, message: str) -> None:
        self.record_error(stage, illust_id, message)
        failures = self.state.setdefault("failures", [])
        failures.append(
            {"at": iso_now(), "stage": stage, "illustId": illust_id, "error": str(message)[:300]}
        )
        if len(failures) > 300:
            del failures[: len(failures) - 300]
        LOG.warning("[failure] %s %s: %s", stage, illust_id or "-", str(message)[:200])

    def _batch_ready(self, n: int) -> bool:
        return self.state["batches"][str(n)].get("status") == "ready"

    def _all_ready(self) -> bool:
        return all(self._batch_ready(n) for n in range(1, self.batch_count + 1))

    def _ready_batches(self) -> list[int]:
        return [n for n in range(1, self.batch_count + 1) if self._batch_ready(n)]

    def _ready_count(self) -> int:
        total = 0
        for n in self._ready_batches():
            total += int(self.state["batches"][str(n)].get("size") or 0)
        return total

    def _batch_time(self, n: int) -> float:
        if n <= 1:
            return 0.0
        if n == 2:
            return self.batch2_at
        return self.batch3_at

    def _status_counts(self) -> dict[str, int]:
        counts: Counter[str] = Counter()
        for cand in self.candidates.values():
            counts[str(cand.get("status") or "unknown")] += 1
        return dict(counts)

    def _source_counts(self) -> dict[str, int]:
        counts = {key: 0 for key in SRC_ORDER}
        for cand in self.candidates.values():
            for kind in {s["type"] for s in cand.get("sources", [])}:
                if kind in counts:
                    counts[kind] += 1
        return counts

    def _media_stats(self) -> dict[str, int]:
        works = 0
        pages = 0
        total_bytes = 0
        for batch in self.state["batches"].values():
            for slot in batch.get("slots", []):
                if slot.get("status") != "done":
                    continue
                works += 1
                for file in slot.get("files") or []:
                    pages += 1
                    total_bytes += int(file.get("bytes") or 0)
        return {"works": works, "pages": pages, "bytes": total_bytes}

    def _build_status(self, now: float) -> dict[str, Any]:
        started = float(self.state.get("startedAtEpoch") or now)
        planned_end = float(self.state.get("plannedEndAtEpoch") or now)
        return {
            "startedAt": self.state.get("startedAt"),
            "plannedEndAt": self.state.get("plannedEndAt"),
            "phase": self.phase,
            "elapsedSec": round(now - started, 1),
            "remainingSec": round(max(0.0, planned_end - now), 1),
            "candidatePool": len(self.candidates),
            "candidatesEnriched": sum(1 for c in self.candidates.values() if c.get("detail")),
            "candidatesQualified": sum(
                1 for c in self.candidates.values()
                if c.get("status") in ("enriched", "reserved", "selected")
            ),
            "readyCount": self._ready_count(),
            "batchesReady": self._ready_batches(),
            "target": self.target,
            "plannedIds": [self.start_id, self.start_id + self.target - 1],
            "lastHeartbeat": iso_now(now),
            "countsBySource": self._source_counts(),
            "countsByStatus": self._status_counts(),
            "nextBatchDueAtSec": {
                str(n): self._batch_time(n)
                for n in range(1, self.batch_count + 1)
                if not self._batch_ready(n)
            },
            "errors": self.errors[-20:],
            "errorsCount": len(self.errors),
            "failuresCount": len(self.state.get("failures") or []),
            "blockEvents": int(self.state.get("blockEvents") or 0),
            "httpRequests": self.fetcher.requests if self.fetcher else 0,
            "media": self._media_stats(),
            "action": self.action,
            "pid": os.getpid(),
        }

    def tick(self, force: bool = False) -> None:
        if self.dry_run or not self._state_loaded:
            return
        now = time.time()
        if not force and now - self._last_status_write < STATUS_INTERVAL_SEC:
            return
        self._last_status_write = now
        try:
            atomic_write_json(self.workdir / "status.json", self._build_status(now), indent=1)
        except Exception as exc:
            LOG.warning("failed to write status.json: %s", exc)

    # -- candidate bookkeeping --------------------------------------------
    def _is_new_author(self, author: str, author_id: str) -> bool:
        if str(author_id) in self.existing_author_ids:
            return False
        key = norm_text(author)
        if key in self.existing_author_names or key in self.existing_profile_names:
            return False
        return True

    def _set_source_and_score(self, cand: dict[str, Any]) -> None:
        detail = cand.get("detail") or {}
        sources = cand.get("sources") or []
        if not sources:
            return
        best = min(sources, key=source_sort_key)
        cand["bestSource"] = best
        cand["rankingSource"] = format_source(best)
        bonus = 0.0
        for source in sources:
            kind = source["type"]
            if kind == "tag":
                bonus = max(bonus, TAG_SOURCE_BONUS.get(str(source.get("kind")), 0.0))
            elif kind in SRC_BONUS:
                bonus = max(bonus, float(SRC_BONUS[kind](source.get("rank"))))
        cand["sourceBonus"] = round(bonus, 2)
        new_bonus = NEW_AUTHOR_BONUS if cand.get("isNewAuthor") else 0.0
        score = (
            float(detail.get("bookmarks") or 0)
            + 0.5 * float(detail.get("likes") or 0)
            + bonus
            + new_bonus
        )
        cand["score"] = round(score, 2)

    def _add_candidate(self, illust_id: str, meta: dict[str, Any], source: dict[str, Any]) -> None:
        cand = self.candidates.get(illust_id)
        if cand is None:
            cand = {
                "illustId": illust_id,
                "title": meta.get("title", ""),
                "author": meta.get("author", ""),
                "authorId": meta.get("authorId", ""),
                "illustType": meta.get("illustType", 0),
                "pageCount": meta.get("pageCount", 1),
                "width": meta.get("width", 0),
                "height": meta.get("height", 0),
                "sexual": bool(meta.get("sexual")),
                "grotesque": bool(meta.get("grotesque")),
                "violent": bool(meta.get("violent")),
                "rankingTags": list(meta.get("rankingTags") or []),
                "sources": [],
                "status": "new",
                "addedAt": iso_now(),
                "detailAttempts": 0,
            }
            self.candidates[illust_id] = cand
        else:
            if not cand.get("title") and meta.get("title"):
                cand["title"] = meta["title"]
            if not cand.get("author") and meta.get("author"):
                cand["author"] = meta["author"]
            if not cand.get("authorId") and meta.get("authorId"):
                cand["authorId"] = meta["authorId"]
            # Conservative merge: a work flagged in any source stays flagged.
            cand["sexual"] = bool(cand.get("sexual")) or bool(meta.get("sexual"))
            cand["grotesque"] = bool(cand.get("grotesque")) or bool(meta.get("grotesque"))
            cand["violent"] = bool(cand.get("violent")) or bool(meta.get("violent"))
            known_tags = set(cand.get("rankingTags") or [])
            known_tags.update(meta.get("rankingTags") or [])
            cand["rankingTags"] = sorted(known_tags)
        existing_keys = {source_key(s) for s in cand["sources"]}
        if source_key(source) not in existing_keys:
            cand["sources"].append(source)

    def _add_ranking_candidate(
        self,
        kind: str,
        requested_date: str,
        resolved_date: str,
        date_range: str | None,
        page: int,
        item: dict[str, Any],
    ) -> None:
        iid = str(item.get("illust_id") or "").strip()
        if not iid:
            return
        content = item.get("illust_content_type") or {}
        meta = {
            "title": str(item.get("title") or ""),
            "author": str(item.get("user_name") or ""),
            "authorId": str(item.get("user_id") or ""),
            "illustType": int(item.get("illust_type") or 0),
            "pageCount": int(item.get("illust_page_count") or 1),
            "width": int(item.get("width") or 0),
            "height": int(item.get("height") or 0),
            "sexual": bool(content.get("sexual")),
            "grotesque": bool(content.get("grotesque")),
            "violent": bool(content.get("violent")),
            "rankingTags": [str(t) for t in (item.get("tags") or [])],
        }
        source = {
            "type": kind,
            "rank": int(item.get("rank") or 0) or None,
            "date": resolved_date,
            "requestedDate": requested_date,
            "dateRange": date_range,
            "page": page,
        }
        self._add_candidate(iid, meta, source)

    def _add_tag_candidate(self, tag: str, kind: str, item: dict[str, Any]) -> None:
        iid = str(item.get("id") or "").strip()
        if not iid:
            return
        meta = {
            "title": str(item.get("title") or ""),
            "author": str(item.get("userName") or ""),
            "authorId": str(item.get("userId") or ""),
            "illustType": int(item.get("illustType") or 0),
            "pageCount": int(item.get("pageCount") or 1),
            "width": int(item.get("width") or 0),
            "height": int(item.get("height") or 0),
            "sexual": bool(item.get("xRestrict")),
            "grotesque": False,
            "violent": False,
            "rankingTags": [str(t) for t in (item.get("tags") or [])],
        }
        source = {"type": "tag", "tag": tag, "kind": kind, "rank": None, "date": None, "page": 1}
        self._add_candidate(iid, meta, source)

    # -- filters -----------------------------------------------------------
    def _prefilter_reason(self, cand: dict[str, Any]) -> str | None:
        iid = str(cand["illustId"])
        if iid in self.existing_ids:
            return "existing_illust"
        pair = (norm_text(cand.get("title")), norm_text(cand.get("author")))
        if pair in self.existing_pairs:
            return "existing_title_author"
        if int(cand.get("illustType") or 0) != 0:
            return "not_illust"
        if int(cand.get("pageCount") or 1) > MAX_PAGES_HARD:
            return "too_many_pages"
        if cand.get("sexual"):
            return "ranking_sexual"
        if cand.get("grotesque"):
            return "ranking_grotesque"
        if cand.get("violent"):
            return "ranking_violent"
        tag = banned_tag(cand.get("rankingTags") or [])
        if tag:
            return f"banned_tag:{tag}"
        return None

    def _classify_candidates(self) -> None:
        for cand in self.candidates.values():
            if cand.get("status") not in ("new", "pending"):
                continue
            reason = self._prefilter_reason(cand)
            if reason:
                cand["status"] = "rejected"
                cand["rejectStage"] = "prefilter"
                cand["rejectReason"] = reason
            else:
                cand["status"] = "pending"

    def _reject(self, cand: dict[str, Any], reason: str, stage: str = "detail") -> None:
        cand["status"] = "rejected"
        cand["rejectStage"] = stage
        cand["rejectReason"] = reason
        cand["enrichedAt"] = iso_now()

    def _apply_detail(self, cand: dict[str, Any], body: dict[str, Any]) -> None:
        iid = str(cand["illustId"])
        urls = body.get("urls") or {}
        tags = [
            str(t.get("tag"))
            for t in ((body.get("tags") or {}).get("tags") or [])
            if isinstance(t, dict) and t.get("tag") is not None
        ]
        detail = {
            "title": str(body.get("title") or cand.get("title") or ""),
            "author": str(body.get("userName") or cand.get("author") or ""),
            "authorId": str(body.get("userId") or cand.get("authorId") or ""),
            "userAccount": body.get("userAccount") or "",
            "bookmarks": int(body.get("bookmarkCount") or 0),
            "likes": int(body.get("likeCount") or 0),
            "views": int(body.get("viewCount") or 0),
            "createDate": body.get("createDate"),
            "xRestrict": body.get("xRestrict"),
            "aiType": body.get("aiType"),
            "sl": body.get("sl"),
            "illustType": body.get("illustType"),
            "pageCount": int(body.get("pageCount") or 1),
            "width": int(body.get("width") or 0),
            "height": int(body.get("height") or 0),
            "tags": tags,
            "originalUrl": urls.get("original") if isinstance(urls, dict) else None,
            "regularUrl": urls.get("regular") if isinstance(urls, dict) else None,
        }
        cand["detail"] = detail
        cand["enrichedAt"] = iso_now()
        cand["title"] = detail["title"]
        cand["author"] = detail["author"]
        cand["authorId"] = detail["authorId"]
        cand["pageCount"] = detail["pageCount"]
        cand["width"] = detail["width"]
        cand["height"] = detail["height"]
        cand.pop("error", None)
        # Keep a known-good id list for soft-block detection.
        canaries = self.state.setdefault("canaryIds", [])
        if iid not in canaries:
            canaries.append(iid)
            if len(canaries) > 5:
                del canaries[: len(canaries) - 5]
            self._canary_changed = True
        self._evaluate_detail(cand)

    def _evaluate_detail(self, cand: dict[str, Any]) -> None:
        detail = cand["detail"]
        iid = str(cand["illustId"])
        if detail["illustType"] != 0:
            self._reject(cand, "not_illust")
            return
        if detail["pageCount"] < 1 or detail["pageCount"] > MAX_PAGES_HARD:
            self._reject(cand, "too_many_pages")
            return
        if detail["xRestrict"] != 0:
            self._reject(cand, "xrestrict")
            return
        if detail["aiType"] == 2:
            self._reject(cand, "ai_generated")
            return
        sl = detail["sl"]
        if sl is not None and int(sl) > 2:
            self._reject(cand, f"sensitive_level_{sl}")
            return
        original = detail.get("originalUrl")
        if not original or not str(original).startswith("http"):
            self._reject(cand, "no_original_url")
            return
        long_edge = max(detail["width"], detail["height"])
        if long_edge < MIN_LONG_EDGE:
            self._reject(cand, "long_edge_lt_1400")
            return
        tag = banned_tag(detail["tags"])
        if tag:
            self._reject(cand, f"banned_tag:{tag}")
            return
        if iid in self.existing_ids:
            self._reject(cand, "existing_illust")
            return
        pair = (norm_text(detail["title"]), norm_text(detail["author"]))
        if pair in self.existing_pairs:
            self._reject(cand, "existing_title_author")
            return
        cand["isNewAuthor"] = self._is_new_author(detail["author"], detail["authorId"])
        cand["vocaloid"] = is_vocaloid(detail["tags"])
        cand["status"] = "enriched"
        cand["rejectStage"] = None
        cand["rejectReason"] = None
        self._set_source_and_score(cand)

    # -- enrichment --------------------------------------------------------
    def _priority_class(self, cand: dict[str, Any]) -> int:
        sources = cand.get("sources") or []
        for source in sources:
            if source["type"] == "monthly" and int(source.get("page") or 1) == 1:
                if int(source.get("rank") or 999) <= 20:
                    return 0
        for source in sources:
            kind = source["type"]
            rank = int(source.get("rank") or 999)
            if kind == "tag":
                return 1
            if kind == "weekly" and rank <= 20:
                return 1
            if kind == "daily" and rank <= 15:
                return 1
            if kind == "rookie" and rank <= 20:
                return 1
        return 2

    def _priority_sort_key(self, cand: dict[str, Any]) -> tuple[Any, ...]:
        sources = cand.get("sources") or []
        best = min(sources, key=source_sort_key) if sources else None
        return (
            self._priority_class(cand),
            source_sort_key(best) if best else (9, 999, 0),
            str(cand["illustId"]),
        )

    def _pending(self, max_prio: int | None = None) -> list[dict[str, Any]]:
        pending = [c for c in self.candidates.values() if c.get("status") == "pending"]
        if max_prio is not None:
            pending = [c for c in pending if self._priority_class(c) <= max_prio]
        pending.sort(key=self._priority_sort_key)
        return pending

    def _enriched_count(self) -> int:
        return sum(1 for c in self.candidates.values() if c.get("detail"))

    def _initial_priority_done(self) -> bool:
        if self.max_details and self._enriched_count() >= self.max_details:
            return True
        return not self._pending(1)

    def _canary_ok(self) -> bool:
        canaries = [str(i) for i in (self.state.get("canaryIds") or []) if i]
        if not canaries:
            return True
        assert self.fetcher is not None
        for iid in reversed(canaries[-3:]):
            resp = self.fetcher.fetch_json_single(detail_url(iid), retries=1)
            if parse_detail_response(resp):
                self._canary_fail_streak = 0
                return True
        self._canary_fail_streak += 1
        return False

    def _handle_block(self, context: str) -> bool:
        assert self.fetcher is not None
        self.fetcher.blocks += 1
        self.state["blockEvents"] = int(self.state.get("blockEvents") or 0) + 1
        self.record_error("rate-limit", None, f"possible Pixiv soft block during {context}")
        LOG.warning("Possible Pixiv soft block during %s; backing off", context)
        for _ in range(BLOCK_BACKOFF_ROUNDS):
            self.fetcher._sleep(BLOCK_BACKOFF_SEC)
            if self._canary_ok():
                LOG.info("Pixiv detail API recovered after backoff")
                return True
        LOG.error("Pixiv detail API still unavailable after backoff")
        return False

    def enrich_chunk(self, max_prio: int | None = None) -> int:
        """Enrich one batch of pending candidates. Returns how many were resolved."""
        assert self.fetcher is not None
        pending = self._pending(max_prio)
        if not pending:
            return 0
        allowance = DETAIL_BATCH
        if self.max_details:
            remaining = self.max_details - self._enriched_count()
            if remaining <= 0:
                return 0
            allowance = min(allowance, remaining)
        batch = pending[:allowance]
        items = [(c["illustId"], detail_url(c["illustId"])) for c in batch]
        responses = self.fetcher.fetch_json_batch(items)
        valid: dict[str, dict[str, Any]] = {}
        for c in batch:
            body = parse_detail_response(responses.get(c["illustId"]))
            if body is not None:
                valid[c["illustId"]] = body
        missing = [c for c in batch if c["illustId"] not in valid]
        if missing and len(missing) >= max(2, len(batch) // 2):
            if not self._canary_ok():
                self._handle_block("detail batch")
                return 0
        resolved = 0
        for c in batch:
            if c["illustId"] in valid:
                self._apply_detail(c, valid[c["illustId"]])
                resolved += 1
        retry_missing = missing if not (missing and resolved == 0 and len(missing) >= max(2, len(batch) // 2)) else []
        for c in retry_missing:
            body = None
            for attempt in range(2):
                if attempt:
                    self.fetcher._sleep(1.4 * attempt)
                resp = self.fetcher.fetch_json_single(detail_url(c["illustId"]), retries=1)
                body = parse_detail_response(resp)
                if body is not None:
                    break
            if body is not None:
                self._apply_detail(c, body)
                resolved += 1
                continue
            if not self._canary_ok():
                self._handle_block("detail single")
                break
            attempts = int(c.get("detailAttempts") or 0) + 1
            c["detailAttempts"] = attempts
            if attempts >= DETAIL_MAX_ATTEMPTS:
                c["status"] = "failed"
                c["rejectStage"] = "detail"
                c["rejectReason"] = "detail_unavailable"
                c["enrichedAt"] = iso_now()
                self.record_failure("detail", c["illustId"], "detail API unavailable after retries")
        self._classify_candidates()
        self.save_candidates()
        if self._canary_changed:
            self.save_state()
            self._canary_changed = False
        counts = Counter(c.get("status") for c in self.candidates.values())
        LOG.info(
            "detail chunk: resolved=%d pending=%d enriched=%d rejected=%d failed=%d",
            resolved, counts.get("pending", 0), counts.get("enriched", 0),
            counts.get("rejected", 0), counts.get("failed", 0),
        )
        self.tick()
        return resolved

    # -- selection ---------------------------------------------------------
    def _quality_key(self, cand: dict[str, Any]) -> tuple[float, int, int]:
        detail = cand.get("detail") or {}
        return (
            float(cand.get("score") or 0.0),
            int(detail.get("bookmarks") or 0),
            int(detail.get("likes") or 0),
        )

    def _source_group(self, cand: dict[str, Any]) -> int:
        """Selection preference group for later batches.

        0 = has a 2026 ranking source (monthly / weekly / daily / rookie)
        1 = only tag-popular(recent) sources (recent, non-classic tag works)
        2 = tag-popular(permanent) classics (never preferred after batch-1)
        """
        sources = cand.get("sources") or []
        types = {s["type"] for s in sources}
        if types & {"monthly", "weekly", "daily", "rookie"}:
            return 0
        tag_kinds = {s.get("kind") for s in sources if s["type"] == "tag"}
        if tag_kinds == {"recent"}:
            return 1
        return 2

    def select_candidates(
        self,
        need: int,
        floor: tuple[float, int, int] | None = None,
        prefer_ranking: bool = False,
    ) -> list[dict[str, Any]]:
        """Pick up to `need` candidates, best tier first, respecting caps.

        `floor` is the minimum quality key of the previous batch; candidates
        better than it are not eligible, which keeps batches strictly ordered
        (batch-1 best -> batch-2 -> batch-3) even when new works are discovered
        after batch-1 was delivered.

        `prefer_ranking` (used for batch-2/3): first fill from works that have
        a 2026 monthly / weekly / daily / rookie ranking source, then from
        tag-popular(recent), and only fall back to tag-popular(permanent)
        classics when the preferred groups cannot fill the batch. The fallback
        is recorded in the batch state and in collector-summary.json.
        """
        used_authors: Counter[str] = Counter()
        used_vocaloid = 0
        for batch in self.state["batches"].values():
            for slot in batch.get("slots", []):
                iid = slot.get("illustId")
                if not iid:
                    continue
                cand = self.candidates.get(iid)
                if not cand:
                    continue
                used_authors[cand["authorId"]] += 1
                if cand.get("vocaloid"):
                    used_vocaloid += 1
        pool: list[dict[str, Any]] = []
        for cand in self.candidates.values():
            if cand.get("status") != "enriched":
                continue
            if floor is not None and self._quality_key(cand) > floor:
                continue
            pool.append(cand)
        pool.sort(key=self._quality_key, reverse=True)
        chosen: list[dict[str, Any]] = []
        chosen_ids: set[str] = set()

        def fill(tier: Tier, group: int | None) -> None:
            nonlocal used_vocaloid
            for cand in pool:
                if len(chosen) >= need:
                    break
                if cand["illustId"] in chosen_ids:
                    continue
                if group is not None and self._source_group(cand) != group:
                    continue
                if not tier.ok(cand["detail"]):
                    continue
                limit = MAX_PER_AUTHOR if cand.get("isNewAuthor") else tier.existing_author_limit
                if used_authors[cand["authorId"]] >= limit:
                    continue
                if cand.get("vocaloid") and used_vocaloid >= VOCALOID_CAP:
                    continue
                chosen.append(cand)
                chosen_ids.add(cand["illustId"])
                used_authors[cand["authorId"]] += 1
                if cand.get("vocaloid"):
                    used_vocaloid += 1

        if prefer_ranking:
            # Group first (ranking works before tag works), quality tier inside.
            for group in (0, 1, 2):
                if len(chosen) >= need:
                    break
                for tier in TIERS:
                    if len(chosen) >= need:
                        break
                    fill(tier, group)
        else:
            for tier in TIERS:
                if len(chosen) >= need:
                    break
                fill(tier, None)
        return chosen

    # -- downloads ---------------------------------------------------------
    def _page_names(self, new_id: int, page_count: int) -> list[str]:
        return [
            f"{new_id}.webp" if index == 0 else f"{new_id}-{index + 1}.webp"
            for index in range(page_count)
        ]

    def _build_page_urls(self, detail: dict[str, Any], page_count: int) -> list[list[str]]:
        original = str(detail.get("originalUrl") or "")
        regular = str(detail.get("regularUrl") or "")
        pages: list[list[str]] = [[original]]
        for index in range(1, page_count):
            candidates: list[str] = []
            if regular and "_p0_master1200" in regular:
                candidates.append(regular.replace("_p0_master1200", f"_p{index}_master1200"))
            base = re.sub(r"_p0\.", f"_p{index}.", original)
            master = base.replace("/img-original/", "/img-master/")
            with_suffix = re.sub(
                r"(_p\d+)\.(jpg|jpeg|png|gif|webp)$", r"\1_master1200.\2", master, flags=re.I
            )
            candidates.append(with_suffix)
            root = re.sub(r"\.(jpg|jpeg|png|gif|webp)$", "", master, flags=re.I)
            candidates.extend([f"{root}_master1200.jpg", f"{root}_master1200.png"])
            unique: list[str] = []
            for url in candidates:
                if url and url not in unique:
                    unique.append(url)
            pages.append(unique)
        return pages

    def _existing_media_stats(self, new_id: int, page_count: int) -> list[dict[str, Any]] | None:
        from PIL import Image

        media_dir = self.workdir / "media" / str(new_id)
        names = self._page_names(new_id, page_count)
        stats: list[dict[str, Any]] = []
        hashes: set[str] = set()
        for index, name in enumerate(names):
            path = media_dir / name
            if not path.is_file() or path.stat().st_size <= 0:
                return None
            try:
                raw = path.read_bytes()
                with Image.open(io.BytesIO(raw)) as im:
                    im.load()
                    if im.format != "WEBP" or im.mode != "RGB":
                        return None
                    if max(im.size) > MAX_LONG_EDGE:
                        return None
                    width, height = im.size
                digest = sha256_bytes(raw)
                if digest in hashes:
                    return None
                hashes.add(digest)
            except Exception:
                return None
            stats.append({
                "index": index, "file": name, "href": f"/public/image/original/{name}",
                "width": width, "height": height, "bytes": path.stat().st_size,
            })
        return stats

    def _convert_to_webp(self, raw: bytes, target: Path) -> dict[str, Any]:
        from PIL import Image, ImageOps

        image = Image.open(io.BytesIO(raw))
        image.load()
        image = ImageOps.exif_transpose(image)
        if image.mode in ("RGBA", "LA") or (image.mode == "P" and "transparency" in image.info):
            rgba = image.convert("RGBA")
            background = Image.new("RGB", rgba.size, (255, 255, 255))
            background.paste(rgba, mask=rgba.split()[-1])
            image = background
        else:
            image = image.convert("RGB")
        width, height = image.size
        if max(width, height) > MAX_LONG_EDGE:
            scale = MAX_LONG_EDGE / float(max(width, height))
            new_size = (max(1, int(round(width * scale))), max(1, int(round(height * scale))))
            image = image.resize(new_size, Image.Resampling.LANCZOS)
        target.parent.mkdir(parents=True, exist_ok=True)
        tmp = target.with_name(target.name + ".part")
        try:
            image.save(tmp, format="WEBP", quality=WEBP_QUALITY, method=WEBP_METHOD)
            with Image.open(tmp) as check:
                check.load()
                if check.format != "WEBP" or check.mode != "RGB":
                    raise RuntimeError("webp validation failed (format/mode)")
                if max(check.size) > MAX_LONG_EDGE:
                    raise RuntimeError("webp validation failed (long edge)")
                out_w, out_h = check.size
            if tmp.stat().st_size <= 0:
                raise RuntimeError("webp output is empty")
            os.replace(tmp, target)
        finally:
            if tmp.exists():
                try:
                    tmp.unlink()
                except Exception:
                    pass
        return {
            "file": target.name, "width": out_w, "height": out_h,
            "bytes": target.stat().st_size,
        }

    def _fetch_raw_page(
        self,
        urls: list[str],
        raw_path: Path,
        seen_raw: set[str],
        seen_pixels: set[str],
    ) -> tuple[bytes, str, str]:
        from PIL import Image

        assert self.fetcher is not None
        last_error = "download_failed"
        for attempt in range(3):
            for url in urls:
                if attempt:
                    self.fetcher._sleep(1.2 * attempt)
                if raw_path.exists():
                    raw_path.unlink()
                ok = self.fetcher.fetch_downloads([(url, raw_path)], timeout=120)
                if not ok.get(str(raw_path)):
                    last_error = "empty_or_failed_download"
                    continue
                try:
                    raw = raw_path.read_bytes()
                    if len(raw) < 2000:
                        raise ValueError("response too small")
                    image = Image.open(io.BytesIO(raw))
                    image.load()
                    if image.format not in ("JPEG", "PNG", "WEBP", "GIF"):
                        raise ValueError(f"unexpected image format {image.format}")
                    raw_hash = sha256_bytes(raw)
                    px_hash = pixel_hash(image)
                    if raw_hash in seen_raw:
                        last_error = "duplicate_page_raw_hash"
                        continue
                    if px_hash in seen_pixels:
                        last_error = "duplicate_page_pixel_hash"
                        continue
                    return raw, raw_hash, px_hash
                except Exception as exc:
                    last_error = f"invalid_image:{type(exc).__name__}:{str(exc)[:80]}"
                    continue
        raise RuntimeError(last_error)

    def download_work(self, cand: dict[str, Any], new_id: int) -> list[dict[str, Any]]:
        """Download all pages of a work, convert to WebP and verify. Returns stats."""
        detail = cand["detail"]
        page_count = int(detail["pageCount"])
        if page_count < 1 or page_count > MAX_PAGES_HARD:
            raise RuntimeError(f"unsupported page count {page_count}")
        reused = self._existing_media_stats(new_id, page_count)
        if reused is not None:
            LOG.info("reuse existing media for #%s (%d pages)", new_id, page_count)
            return reused
        media_dir = self.workdir / "media" / str(new_id)
        raw_dir = self.workdir / ".tmp" / "raw" / str(new_id)
        raw_dir.mkdir(parents=True, exist_ok=True)
        media_dir.mkdir(parents=True, exist_ok=True)
        page_urls = self._build_page_urls(detail, page_count)
        names = self._page_names(new_id, page_count)
        seen_raw: set[str] = set()
        seen_pixels: set[str] = set()
        stats: list[dict[str, Any]] = []
        try:
            for index in range(page_count):
                urls = page_urls[index]
                raw_path = raw_dir / f"p{index}.bin"
                self.action = f"download #{new_id} page {index}/{page_count - 1}"
                self.tick()
                raw, raw_hash, px_hash = self._fetch_raw_page(
                    urls, raw_path, seen_raw, seen_pixels
                )
                seen_raw.add(raw_hash)
                seen_pixels.add(px_hash)
                target = media_dir / names[index]
                info = self._convert_to_webp(raw, target)
                info.update({
                    "index": index,
                    "href": f"/public/image/original/{names[index]}",
                    "rawSha256": raw_hash,
                })
                stats.append(info)
                try:
                    raw_path.unlink()
                except Exception:
                    pass
                self.tick()
            final_hashes = {sha256_file(media_dir / item["file"]) for item in stats}
            if len(final_hashes) != len(stats):
                raise RuntimeError("duplicate pages after webp conversion")
            for item in stats:
                item.pop("rawSha256", None)
            return stats
        finally:
            shutil.rmtree(raw_dir, ignore_errors=True)

    def _slot_media_ok(self, slot: dict[str, Any]) -> bool:
        files = slot.get("files") or []
        cand = self.candidates.get(slot.get("illustId") or "")
        if not cand or not cand.get("detail"):
            return False
        if len(files) != int(cand["detail"]["pageCount"]):
            return False
        media_dir = self.workdir / "media" / str(slot["id"])
        for item in files:
            path = media_dir / str(item.get("file") or "")
            if not path.is_file() or path.stat().st_size != int(item.get("bytes") or -1):
                return False
        return True

    # -- author profiles ---------------------------------------------------
    def _profile_for(self, cand: dict[str, Any]) -> dict[str, Any]:
        uid = str(cand["authorId"])
        for record in self.staged.values():
            if str(record.get("pixivUserId")) == uid:
                return {key: record.get(key) for key in PROFILE_FIELDS}
        existing = self.existing_profiles_by_uid.get(uid)
        if existing:
            return {key: existing.get(key) for key in PROFILE_FIELDS}
        return {
            "pixivUserId": uid,
            "pixivUrl": f"https://www.pixiv.net/users/{uid}",
            "bio": "",
            "webpage": None,
            "twitterUrl": None,
            "totalIllusts": None,
        }

    def ensure_author_profiles(self, cands: list[dict[str, Any]]) -> None:
        assert self.fetcher is not None
        need: dict[str, dict[str, Any]] = {}
        for cand in cands:
            uid = str(cand["authorId"])
            cached = any(str(r.get("pixivUserId")) == uid for r in self.staged.values())
            if cached:
                continue
            existing = self.existing_profiles_by_uid.get(uid)
            if existing and not cand.get("isNewAuthor"):
                continue
            need.setdefault(uid, cand)
        if not need:
            return
        self.action = f"fetching author profiles ({len(need)})"
        self.tick()
        user_jobs = {f"u:{uid}": user_url(uid) for uid in need}
        prof_jobs = {f"p:{uid}": user_profile_all_url(uid) for uid in need}
        user_res = self.fetcher.fetch_json_items(user_jobs, "author-user", batch_size=8, attempts=3)
        prof_res = self.fetcher.fetch_json_items(prof_jobs, "author-profile", batch_size=8, attempts=3)
        for uid, cand in need.items():
            user = parse_body(user_res.get(f"u:{uid}")) or {}
            prof = parse_body(prof_res.get(f"p:{uid}")) or {}
            total: int | None = None
            if prof:
                try:
                    total = sum(
                        len(prof.get(key) or {}) for key in ("illusts", "novels", "manga")
                    )
                except Exception:
                    total = None
            social = user.get("social") or {}
            twitter = ""
            if isinstance(social, dict):
                twitter_obj = social.get("twitter") or {}
                if isinstance(twitter_obj, dict):
                    twitter = str(twitter_obj.get("url") or "")
            if not user:
                self.record_failure("author", uid, "user API unavailable after retries")
            if not prof and total is None:
                self.record_failure("author-profile", uid, "profile/all API unavailable after retries")
            record = {
                "pixivUserId": uid,
                "pixivUrl": f"https://www.pixiv.net/users/{uid}",
                "bio": str(user.get("comment") or ""),
                "webpage": user.get("webpage") or None,
                "twitterUrl": twitter or None,
                "totalIllusts": total,
                "profileImage": user.get("image") or user.get("imageBig") or None,
                "imageBig": user.get("imageBig") or user.get("image") or None,
                "authorName": cand.get("author") or user.get("name") or "",
                "newAuthor": bool(cand.get("isNewAuthor")),
                "fetchedAt": iso_now(),
            }
            key = str(cand.get("author") or uid)
            if key in self.staged and str(self.staged[key].get("pixivUserId")) != uid:
                key = f"{key} ({uid})"
            self.staged[key] = record
            LOG.info(
                "author staged: %s (%s) new=%s totalIllusts=%s twitter=%s",
                record["authorName"], uid, record["newAuthor"], total,
                "yes" if twitter else "no",
            )
        self.save_staged()

    # -- batch delivery ----------------------------------------------------
    def _batch_file(self, n: int) -> Path:
        return self.workdir / "batches" / f"batch-{n}.json"

    def _write_batch_file(self, n: int, entries: list[dict[str, Any]]) -> tuple[list[dict[str, Any]], bool]:
        path = self._batch_file(n)
        expected_ids = [int(e["id"]) for e in entries]
        if path.exists():
            existing = read_json(path)
            if isinstance(existing, list) and [int(e.get("id", -1)) for e in existing] == expected_ids:
                LOG.info("batch-%d file already exists with expected ids; keeping it untouched", n)
                return existing, False
            LOG.warning("batch-%d file exists but ids differ; rebuilding", n)
        atomic_write_json(path, entries, indent=2)
        return entries, True

    def _make_entry(
        self,
        cand: dict[str, Any],
        new_id: int,
        files: list[dict[str, Any]],
        profile: dict[str, Any],
    ) -> dict[str, Any]:
        detail = cand["detail"]
        iid = str(cand["illustId"])
        return {
            "id": new_id,
            "name": detail["title"],
            "author": detail["author"],
            "href": [f"/public/image/original/{item['file']}" for item in files],
            "label": list(detail.get("tags") or []),
            "pixiv": {
                "illustId": iid,
                "url": f"https://www.pixiv.net/artworks/{iid}",
                "authorId": str(detail["authorId"]),
                "authorUrl": f"https://www.pixiv.net/users/{detail['authorId']}",
                "bookmarks": int(detail["bookmarks"]),
                "likes": int(detail["likes"]),
                "views": int(detail["views"]),
                "createDate": detail.get("createDate"),
                "pageCount": int(detail["pageCount"]),
                "rankingSource": cand.get("rankingSource"),
            },
            "authorProfile": profile,
        }

    def _finalize_batch(self, n: int, slots: list[dict[str, Any]]) -> bool:
        batch = self.state["batches"][str(n)]
        cands = [self.candidates[s["illustId"]] for s in sorted(slots, key=lambda s: s["id"])]
        self.ensure_author_profiles(cands)
        entries: list[dict[str, Any]] = []
        for slot in sorted(slots, key=lambda s: s["id"]):
            cand = self.candidates[slot["illustId"]]
            profile = self._profile_for(cand)
            entries.append(self._make_entry(cand, int(slot["id"]), slot["files"], profile))
        entries.sort(key=lambda e: int(e["id"]))
        stored, wrote = self._write_batch_file(n, entries)
        if wrote:
            for entry in stored:
                cand = self.candidates[str(entry["pixiv"]["illustId"])]
                cand["status"] = "selected"
                cand["selectedId"] = int(entry["id"])
                cand["selectedBatch"] = n
                cand["selectedAt"] = iso_now()
            self.save_candidates()
        for slot in slots:
            cand = self.candidates.get(slot["illustId"])
            if cand:
                cand["status"] = "selected"
        batch["status"] = "ready"
        batch["readyAt"] = iso_now()
        batch["ids"] = [int(e["id"]) for e in stored]
        batch["floorKey"] = list(min(self._quality_key(self.candidates[s["illustId"]]) for s in slots))
        batch["entries"] = len(stored)
        groups = Counter(self._source_group(self.candidates[s["illustId"]]) for s in slots)
        batch["preferRanking"] = n >= 2
        batch["sourceGroups"] = {
            "ranking": groups.get(0, 0),
            "tagRecent": groups.get(1, 0),
            "tagPermanent": groups.get(2, 0),
        }
        batch["permanentFallback"] = bool(n >= 2 and groups.get(2, 0) > 0)
        self.save_candidates()
        self.save_state()
        self.write_ready()
        self.write_alternates()
        self.tick(force=True)
        counts = {
            "min": min(int(e["pixiv"]["bookmarks"]) for e in stored),
            "median": int(round(statistics.median([int(e["pixiv"]["bookmarks"]) for e in stored]))),
            "max": max(int(e["pixiv"]["bookmarks"]) for e in stored),
        }
        LOG.info(
            "BATCH %d READY: ids %d-%d, %d entries, bookmarks min/median/max=%s/%s/%s, elapsed=%s",
            n, batch["ids"][0], batch["ids"][-1], len(stored),
            counts["min"], counts["median"], counts["max"],
            human_secs(time.time() - float(self.state["startedAtEpoch"])),
        )
        LOG.info(
            "batch %d source groups: %s%s",
            n, batch["sourceGroups"],
            " (tag-permanent fallback used)" if batch["permanentFallback"] else "",
        )
        if batch["permanentFallback"]:
            self.record_error(
                "selection", None,
                f"batch {n}: tag-popular(permanent) fallback used for {groups.get(2, 0)} work(s)",
            )
        return True

    def deliver_batch(self, n: int) -> bool:
        """Select, download, verify and publish batch n. Returns True when ready."""
        if self.dry_run:
            return False
        batch = self.state["batches"][str(n)]
        need = int(batch.get("size") or self.batch_need[n])
        if batch.get("status") == "ready":
            if self._batch_file(n).exists():
                return True
            LOG.warning("batch-%d marked ready but file is missing; rebuilding", n)
            batch["status"] = "in_progress"
        if n > 1:
            prev = self.state["batches"].get(str(n - 1))
            if not prev or prev.get("status") != "ready":
                return False
            floor = tuple(prev["floorKey"]) if prev.get("floorKey") else None
        else:
            floor = None
        slots: list[dict[str, Any]] = batch.setdefault("slots", [])
        if not slots:
            selected = self.select_candidates(need, floor, prefer_ranking=(n >= 2))
            if len(selected) < need:
                self.action = f"batch {n}: need more candidates ({len(selected)}/{need})"
                LOG.info("batch %d needs more candidates (%d/%d)", n, len(selected), need)
                return False
            base = self.start_id + (n - 1) * self.batch_size
            for index, cand in enumerate(selected):
                cand["status"] = "reserved"
                cand["reservedId"] = base + index
                cand["reservedBatch"] = n
                slots.append({
                    "id": base + index, "illustId": cand["illustId"],
                    "status": "pending", "files": [],
                })
            batch["status"] = "in_progress"
            batch["startedAt"] = iso_now()
            self.save_candidates()
            self.save_state()
            LOG.info(
                "batch %d selected %d candidates: %s",
                n, len(slots),
                ", ".join(f"#{s['id']}={s['illustId']}" for s in slots),
            )
        for _round in range(24):
            changed = False
            for slot in slots:
                if slot.get("status") == "done" and not self._slot_media_ok(slot):
                    LOG.warning("media for #%s missing/invalid; re-downloading", slot.get("id"))
                    slot["status"] = "pending"
                    slot["files"] = []
                    changed = True
            if changed:
                self.save_state()
            for slot in slots:
                if slot.get("status") != "pending":
                    continue
                cand = self.candidates.get(slot["illustId"])
                if not cand or not cand.get("detail"):
                    slot["status"] = "open"
                    slot["failedIllustId"] = slot.get("illustId")
                    slot["illustId"] = None
                    slot["files"] = []
                    continue
                self.phase = f"batch-{n}"
                self.tick()
                try:
                    files = self.download_work(cand, int(slot["id"]))
                    slot["files"] = files
                    slot["status"] = "done"
                    slot["downloadedAt"] = iso_now()
                    self.save_state()
                    LOG.info(
                        "download ok: #%s <- illust %s (%d pages, %d bytes)",
                        slot["id"], cand["illustId"], len(files),
                        sum(int(f["bytes"]) for f in files),
                    )
                except Exception as exc:
                    msg = f"{type(exc).__name__}: {exc}"
                    failed_id = slot.get("illustId")
                    LOG.warning("download failed: #%s illust %s: %s", slot["id"], failed_id, msg)
                    self.record_failure("download", failed_id, msg)
                    cand["status"] = "failed_download"
                    cand["rejectStage"] = "download"
                    cand["rejectReason"] = "download_failed"
                    cand["error"] = msg[:300]
                    cand["failedAt"] = iso_now()
                    slot["status"] = "open"
                    slot["failedIllustId"] = failed_id
                    slot["illustId"] = None
                    slot["files"] = []
                    self.save_candidates()
                    self.save_state()
                self.tick()
            open_slots = [s for s in slots if s.get("status") == "open"]
            if open_slots:
                replacements = self.select_candidates(
                    len(open_slots), floor, prefer_ranking=(n >= 2)
                )
                if not replacements:
                    self.action = f"batch {n}: waiting for replacements ({len(open_slots)} open)"
                    return False
                for slot, cand in zip(open_slots, replacements):
                    cand["status"] = "reserved"
                    cand["reservedId"] = slot["id"]
                    cand["reservedBatch"] = n
                    slot["illustId"] = cand["illustId"]
                    slot["status"] = "pending"
                    slot["files"] = []
                    slot.pop("failedIllustId", None)
                self.save_candidates()
                self.save_state()
                LOG.info(
                    "batch %d replacements: %s", n,
                    ", ".join(f"#{s['id']}={s['illustId']}" for s in open_slots),
                )
                continue
            if len(slots) == need and all(s.get("status") == "done" for s in slots):
                return self._finalize_batch(n, slots)
        self.action = f"batch {n}: retry round limit reached"
        return False

    # -- ready / alternates ------------------------------------------------
    def _ready_entries(self) -> list[dict[str, Any]]:
        entries: list[dict[str, Any]] = []
        for n in self._ready_batches():
            data = read_json(self._batch_file(n), [])
            if isinstance(data, list):
                entries.extend(e for e in data if isinstance(e, dict))
        entries.sort(key=lambda e: int(e.get("id", 0)))
        return entries

    def write_ready(self) -> None:
        if self.dry_run:
            return
        entries = self._ready_entries()
        batches = []
        for n in self._ready_batches():
            batch = self.state["batches"][str(n)]
            batches.append({
                "batch": n,
                "file": f"batches/batch-{n}.json",
                "count": len(batch.get("ids") or []),
                "ids": batch.get("ids") or [],
                "readyAt": batch.get("readyAt"),
                "floorKey": batch.get("floorKey"),
            })
        payload = {
            "generatedAt": iso_now(),
            "readyCount": len(entries),
            "target": self.target,
            "allBatchesReady": self._all_ready(),
            "batches": batches,
            "entries": entries,
            "note": "Only complete, downloaded and verified works are listed here and in batches/batch-N.json.",
        }
        atomic_write_json(self.workdir / "ready.json", payload, indent=2)

    def _alternate_record(self, cand: dict[str, Any]) -> dict[str, Any]:
        detail = cand.get("detail") or {}
        return {
            "illustId": cand["illustId"],
            "title": cand.get("title"),
            "author": cand.get("author"),
            "authorId": cand.get("authorId"),
            "bookmarks": detail.get("bookmarks"),
            "likes": detail.get("likes"),
            "views": detail.get("views"),
            "createDate": detail.get("createDate"),
            "pageCount": detail.get("pageCount"),
            "longEdge": max(int(detail.get("width") or 0), int(detail.get("height") or 0)),
            "tags": detail.get("tags") or [],
            "rankingSource": cand.get("rankingSource"),
            "score": cand.get("score"),
            "isNewAuthor": cand.get("isNewAuthor"),
            "vocaloid": cand.get("vocaloid"),
            "status": cand.get("status"),
        }

    def write_alternates(self) -> None:
        if self.dry_run:
            return
        pool = [
            c for c in self.candidates.values()
            if c.get("status") in ("enriched", "failed_download") and c.get("detail")
        ]
        pool.sort(key=self._quality_key, reverse=True)
        payload = {
            "generatedAt": iso_now(),
            "count": len(pool),
            "candidates": [self._alternate_record(c) for c in pool[:100]],
            "failed": (self.state.get("failures") or [])[-100:],
        }
        atomic_write_json(self.workdir / "alternates.json", payload, indent=1)

    # -- scanning ----------------------------------------------------------
    def _parse_latest_dates(
        self, responses: dict[str, Any]
    ) -> tuple[dict[str, str], list[str]]:
        dates: dict[str, str] = {}
        problems: list[str] = []
        for mode in ("weekly", "daily", "rookie"):
            resp = responses.get(f"latest:{mode}")
            date = str((resp or {}).get("date") or "") if isinstance(resp, dict) else ""
            if re.fullmatch(r"\d{8}", date):
                dates[mode] = date
            else:
                dates[mode] = dates.get("daily") or FALLBACK_LATEST
                problems.append(mode)
        return dates, problems

    def _scan_full(self) -> None:
        assert self.fetcher is not None
        self.phase = "initial-scan"
        self.action = "discovering latest ranking dates"
        LOG.info("initial scan: latest ranking dates")
        latest = self.fetcher.fetch_json_items(
            {
                "latest:weekly": ranking_url("weekly", None, 1),
                "latest:daily": ranking_url("daily", None, 1),
                "latest:rookie": ranking_url("rookie", None, 1),
            },
            "latest-dates", batch_size=3, attempts=3,
        )
        dates, problems = self._parse_latest_dates(latest)
        for mode in problems:
            self.record_failure("scan", None, f"latest {mode} ranking unavailable; using fallback date")
        latest_dt = datetime.strptime(dates["daily"], "%Y%m%d")
        latest_weekly = datetime.strptime(dates["weekly"], "%Y%m%d")
        latest_rookie = datetime.strptime(dates["rookie"], "%Y%m%d")

        months = QUICK_MONTHS if self.quick else month_ends(YEAR)
        weeks = 2 if self.quick else WEEKLY_WEEKS
        days = 3 if self.quick else DAILY_DAYS
        rookie_weeks = 2 if self.quick else ROOKIE_WEEKS
        tags = QUICK_TAGS if self.quick else TAG_KEYWORDS

        jobs: dict[str, str] = {}
        requested: dict[str, str] = {}
        for month in months:
            for page in (1, 2):
                key = f"monthly:{month}:{page}"
                jobs[key] = ranking_url("monthly", month, page)
                requested[key] = month
        for index in range(weeks):
            date = (latest_weekly - timedelta(days=7 * index)).strftime("%Y%m%d")
            key = f"weekly:{date}:1"
            jobs[key] = ranking_url("weekly", date, 1)
            requested[key] = date
        for index in range(days):
            date = (latest_dt - timedelta(days=index)).strftime("%Y%m%d")
            key = f"daily:{date}:1"
            jobs[key] = ranking_url("daily", date, 1)
            requested[key] = date
        for index in range(rookie_weeks):
            date = (latest_rookie - timedelta(days=7 * index)).strftime("%Y%m%d")
            key = f"rookie:{date}:1"
            jobs[key] = ranking_url("rookie", date, 1)
            requested[key] = date

        LOG.info(
            "initial scan: %d rankings (%d months x2 pages, %d weeks, %d days, %d rookie weeks) + %d tags",
            len(jobs), len(months), weeks, days, rookie_weeks, len(tags),
        )
        responses = self.fetcher.fetch_json_items(jobs, "rankings", batch_size=8, attempts=3)
        parsed = 0
        for key, resp in responses.items():
            if not isinstance(resp, dict) or not isinstance(resp.get("contents"), list):
                self.record_failure("scan", None, f"ranking {key}: invalid response")
                continue
            kind, req_date, page_s = key.split(":")
            resolved_date = str(resp.get("date") or req_date)
            for item in resp["contents"]:
                if isinstance(item, dict):
                    self._add_ranking_candidate(
                        kind, req_date, resolved_date, resp.get("date_range_text"), int(page_s), item
                    )
            parsed += 1
        missing = [k for k in jobs if k not in responses]
        if missing:
            self.record_failure("scan", None, f"{len(missing)} ranking pages failed: {', '.join(missing[:10])}")

        # Tag popular lists.
        tag_jobs = {f"tag:{tag}": search_popular_url(tag) for tag in tags}
        tag_resp = self.fetcher.fetch_json_items(tag_jobs, "tags", batch_size=6, attempts=2)
        tag_added = 0
        for tag in tags:
            body = parse_body(tag_resp.get(f"tag:{tag}"))
            if not body:
                self.record_failure("scan", None, f"tag popular list failed: {tag}")
                continue
            popular = body.get("popular") or {}
            for kind in ("recent", "permanent"):
                for item in popular.get(kind) or []:
                    if isinstance(item, dict):
                        self._add_tag_candidate(tag, kind, item)
                        tag_added += 1
        self._classify_candidates()
        self.state["latestDates"] = dates
        self.state["lastTagRefresh"] = iso_now()
        self.state["lastRefreshAt"] = iso_now()
        self.state["scanStats"] = {
            "rankingsRequested": len(jobs), "rankingsParsed": parsed,
            "tagsRequested": len(tags), "tagItems": tag_added,
        }
        self.save_candidates()
        self.save_state()
        LOG.info(
            "initial scan done: rankings %d/%d, tag items %d, candidates %d, statuses %s",
            parsed, len(jobs), tag_added, len(self.candidates), self._status_counts(),
        )
        LOG.info("candidate sources: %s", self._source_counts())
        self.tick(force=True)

    def _scan_refresh(self) -> None:
        """Light refresh of latest weekly/daily/rookie (and tags every ~25 min)."""
        assert self.fetcher is not None
        now = time.time()
        last_tag = self.state.get("lastTagRefresh")
        tags_due = True
        if last_tag:
            try:
                tags_due = now - datetime.fromisoformat(last_tag).timestamp() > 25 * 60
            except Exception:
                tags_due = True
        jobs = {
            "latest:weekly": ranking_url("weekly", None, 1),
            "latest:daily": ranking_url("daily", None, 1),
            "latest:rookie": ranking_url("rookie", None, 1),
        }
        tags = QUICK_TAGS if self.quick else TAG_KEYWORDS
        if tags_due:
            for tag in tags:
                jobs[f"tag:{tag}"] = search_popular_url(tag)
        LOG.info(
            "refresh scan: latest weekly/daily/rookie%s",
            f" + {len(tags)} tags" if tags_due else "",
        )
        responses = self.fetcher.fetch_json_items(jobs, "refresh", batch_size=8, attempts=2)
        dates, problems = self._parse_latest_dates(responses)
        before = len(self.candidates)
        changed_dates = {
            mode: date for mode, date in dates.items()
            if str((self.state.get("latestDates") or {}).get(mode)) != date
        }
        for mode in ("weekly", "daily", "rookie"):
            resp = responses.get(f"latest:{mode}")
            if isinstance(resp, dict) and isinstance(resp.get("contents"), list):
                resolved = str(resp.get("date") or dates[mode])
                for item in resp["contents"]:
                    if isinstance(item, dict):
                        self._add_ranking_candidate(
                            mode, dates[mode], resolved, resp.get("date_range_text"), 1, item
                        )
        if tags_due:
            for tag in tags:
                body = parse_body(responses.get(f"tag:{tag}"))
                if not body:
                    continue
                popular = body.get("popular") or {}
                for kind in ("recent", "permanent"):
                    for item in popular.get(kind) or []:
                        if isinstance(item, dict):
                            self._add_tag_candidate(tag, kind, item)
            self.state["lastTagRefresh"] = iso_now()
        if changed_dates or problems:
            self.state["latestDates"] = dates
        self._classify_candidates()
        new_count = len(self.candidates) - before
        self.state["lastRefreshAt"] = iso_now()
        self.state["lastRefreshNewCandidates"] = new_count
        self.save_candidates()
        self.save_state()
        LOG.info(
            "refresh done: +%d candidates (total %d), latest dates %s%s",
            new_count, len(self.candidates), dates,
            f", changed {changed_dates}" if changed_dates else "",
        )
        self.tick(force=True)

    # -- summary -----------------------------------------------------------
    def _validate_outputs(self) -> dict[str, Any]:
        from PIL import Image

        issues: list[str] = []
        entries: list[dict[str, Any]] = []
        for n in range(1, self.batch_count + 1):
            path = self._batch_file(n)
            if not path.exists():
                continue
            data = read_json(path, [])
            if not isinstance(data, list):
                issues.append(f"batch-{n}: not a list")
                continue
            need = self.batch_need[n]
            if len(data) != need:
                issues.append(f"batch-{n}: {len(data)} entries (expected {need})")
            expected_ids = list(range(self.start_id + (n - 1) * self.batch_size,
                                      self.start_id + (n - 1) * self.batch_size + need))
            if [int(e.get("id", -1)) for e in data] != expected_ids:
                issues.append(f"batch-{n}: ids mismatch")
            for entry in data:
                if not isinstance(entry, dict):
                    issues.append(f"batch-{n}: non-dict entry")
                    continue
                entries.append(entry)
                new_id = int(entry.get("id", 0))
                pixiv = entry.get("pixiv") or {}
                hrefs = entry.get("href") or []
                if len(hrefs) != int(pixiv.get("pageCount") or 0):
                    issues.append(f"#{new_id}: href count != pageCount")
                seen: set[str] = set()
                for href in hrefs:
                    name = Path(str(href)).name
                    path = self.workdir / "media" / str(new_id) / name
                    if not path.is_file():
                        issues.append(f"#{new_id}: missing media {name}")
                        continue
                    try:
                        raw = path.read_bytes()
                        with Image.open(io.BytesIO(raw)) as im:
                            im.load()
                            if im.format != "WEBP" or im.mode != "RGB":
                                issues.append(f"#{new_id}/{name}: bad format/mode")
                            if max(im.size) > MAX_LONG_EDGE:
                                issues.append(f"#{new_id}/{name}: long edge > {MAX_LONG_EDGE}")
                        digest = sha256_bytes(raw)
                        if digest in seen:
                            issues.append(f"#{new_id}: duplicate media page")
                        seen.add(digest)
                    except Exception as exc:
                        issues.append(f"#{new_id}/{name}: unreadable ({exc})")
                for key in ("illustId", "url", "authorId", "authorUrl", "bookmarks", "likes",
                            "views", "createDate", "pageCount", "rankingSource"):
                    if pixiv.get(key) in (None, ""):
                        issues.append(f"#{new_id}: pixiv.{key} missing")
                profile = entry.get("authorProfile") or {}
                for key in PROFILE_FIELDS:
                    if key not in profile:
                        issues.append(f"#{new_id}: authorProfile.{key} missing")
                for key in ("name", "author", "href", "label"):
                    if key not in entry:
                        issues.append(f"#{new_id}: {key} missing")
        ids = [int(e.get("id", 0)) for e in entries]
        if len(set(ids)) != len(ids):
            issues.append("duplicate ids across batches")
        illust_ids = [str((e.get("pixiv") or {}).get("illustId")) for e in entries]
        if len(set(illust_ids)) != len(illust_ids):
            issues.append("duplicate illustIds across batches")
        overlap = set(illust_ids) & self.existing_ids
        if overlap:
            issues.append(f"illustIds overlap existing collection: {sorted(overlap)}")
        author_counts = Counter(str((e.get("pixiv") or {}).get("authorId")) for e in entries)
        over = {a: c for a, c in author_counts.items() if c > MAX_PER_AUTHOR}
        if over:
            issues.append(f"author cap exceeded: {over}")
        vocaloid = 0
        for entry in entries:
            if is_vocaloid(entry.get("label") or []):
                vocaloid += 1
        if vocaloid > VOCALOID_CAP:
            issues.append(f"vocaloid count {vocaloid} > {VOCALOID_CAP}")
        if ids and ids != sorted(ids):
            issues.append("entries not ordered by id")
        return {
            "ok": not issues,
            "issues": issues,
            "entries": len(entries),
            "ids": [ids[0], ids[-1]] if ids else [],
            "vocaloid": vocaloid,
            "authorCount": len(author_counts),
        }

    def write_summary(self) -> None:
        if self.dry_run:
            return
        validation = self._validate_outputs()
        entries = self._ready_entries()
        selected_cands = []
        for entry in entries:
            cand = self.candidates.get(str((entry.get("pixiv") or {}).get("illustId")))
            if cand:
                selected_cands.append(cand)
        bookmarks = [int(e["pixiv"]["bookmarks"]) for e in entries]
        likes = [int(e["pixiv"]["likes"]) for e in entries]
        views = [int(e["pixiv"]["views"]) for e in entries]
        long_edges = [
            max(int((self.candidates.get(str(e["pixiv"]["illustId"])) or {}).get("detail", {}).get("width") or 0),
                int((self.candidates.get(str(e["pixiv"]["illustId"])) or {}).get("detail", {}).get("height") or 0))
            for e in entries
        ]
        page_counts = Counter(int(e["pixiv"]["pageCount"]) for e in entries)
        authors = {str(e["pixiv"]["authorId"]) for e in entries}
        new_authors = {
            str(e["pixiv"]["authorId"]) for e in entries
            if (self.candidates.get(str(e["pixiv"]["illustId"])) or {}).get("isNewAuthor")
        }
        by_source = Counter()
        by_source_detail = Counter()
        by_year = Counter()
        classic_works: list[dict[str, Any]] = []
        classic_by_year: Counter[str] = Counter()
        classic_by_tag: Counter[str] = Counter()
        classic_by_batch: Counter[int] = Counter()
        tag_permanent_count = 0
        for entry in entries:
            source = str(entry["pixiv"].get("rankingSource") or "")
            source_head = source.split(" ", 1)[0] if source else "unknown"
            by_source[source_head] += 1
            if source_head == "tag":
                kind = "permanent" if "permanent" in source else "recent"
                by_source_detail[f"tag {kind}"] += 1
            else:
                by_source_detail[source_head] += 1
            by_year[str(entry["pixiv"].get("createDate") or "")[:4]] += 1
            iid = str(entry["pixiv"]["illustId"])
            cand = self.candidates.get(iid) or {}
            best = cand.get("bestSource") or {}
            is_tag_permanent = best.get("type") == "tag" and best.get("kind") == "permanent"
            if is_tag_permanent:
                tag_permanent_count += 1
                classic_by_year[str(entry["pixiv"].get("createDate") or "")[:4]] += 1
                classic_by_tag[str(best.get("tag"))] += 1
                classic_by_batch[int(cand.get("selectedBatch") or 0)] += 1
                classic_works.append({
                    "id": int(entry["id"]),
                    "illustId": iid,
                    "title": entry.get("name"),
                    "author": entry.get("author"),
                    "createDate": entry["pixiv"].get("createDate"),
                    "bookmarks": int(entry["pixiv"]["bookmarks"]),
                    "likes": int(entry["pixiv"]["likes"]),
                    "tag": best.get("tag"),
                    "rankingSource": source,
                    "batch": int(cand.get("selectedBatch") or 0),
                })
        media = self._media_stats()
        batch_stats = []
        for n in self._ready_batches():
            data = read_json(self._batch_file(n), [])
            data = data if isinstance(data, list) else []
            group_counter: Counter[int] = Counter()
            batch_classics = 0
            for e in data:
                cand = self.candidates.get(str((e.get("pixiv") or {}).get("illustId"))) or {}
                group_counter[self._source_group(cand)] += 1
                best = cand.get("bestSource") or {}
                if best.get("type") == "tag" and best.get("kind") == "permanent":
                    batch_classics += 1
            batch_stats.append({
                "batch": n,
                "ids": [int(e["id"]) for e in data],
                "readyAt": self.state["batches"][str(n)].get("readyAt"),
                "bookmarks": stat_block([int(e["pixiv"]["bookmarks"]) for e in data]),
                "likes": stat_block([int(e["pixiv"]["likes"]) for e in data]),
                "pages": sum(int(e["pixiv"]["pageCount"]) for e in data),
                "classics": batch_classics,
                "sourceGroups": {
                    "ranking": group_counter.get(0, 0),
                    "tagRecent": group_counter.get(1, 0),
                    "tagPermanent": group_counter.get(2, 0),
                },
                "permanentFallback": bool(
                    n >= 2 and group_counter.get(2, 0) > 0
                ),
            })
        statuses = Counter(c.get("status") for c in self.candidates.values())
        qualified = sum(1 for c in self.candidates.values()
                        if c.get("status") in ("enriched", "reserved", "selected", "failed_download"))
        summary = {
            "generatedAt": iso_now(),
            "complete": self._all_ready() and validation["ok"],
            "startedAt": self.state.get("startedAt"),
            "plannedEndAt": self.state.get("plannedEndAt"),
            "elapsedSec": round(time.time() - float(self.state.get("startedAtEpoch") or time.time()), 1),
            "target": self.target,
            "ids": [self.start_id, self.start_id + self.target - 1],
            "readyCount": len(entries),
            "batchesReady": self._ready_batches(),
            "batchScheduleSec": {str(n): self._batch_time(n) for n in range(1, self.batch_count + 1)},
            "candidatePool": {
                "discovered": len(self.candidates),
                "enriched": self._enriched_count(),
                "qualified": qualified,
                "statuses": dict(statuses),
                "bySource": self._source_counts(),
                "scanStats": self.state.get("scanStats"),
                "failuresCount": len(self.state.get("failures") or []),
                "blockEvents": int(self.state.get("blockEvents") or 0),
                "httpRequests": self.fetcher.requests if self.fetcher else 0,
            },
            "selection": {
                "policies": {
                    "authorCap": MAX_PER_AUTHOR,
                    "existingAuthorLimitNormalTiers": EXISTING_AUTHOR_LIMIT,
                    "vocaloidCapPerRound": VOCALOID_CAP,
                    "tiers": [
                        {"name": t.name, "minBookmarks": t.min_bookmarks, "minLikes": t.min_likes,
                         "minLongEdge": t.min_long_edge, "maxPages": t.max_pages,
                         "existingAuthorLimit": t.existing_author_limit}
                        for t in TIERS
                    ],
                    "hardFilters": [
                        "exclude existing illustIds and normalized (title, author) pairs",
                        "ranking content flags sexual/grotesque/violent = false",
                        "detail xRestrict=0, aiType!=2, illustType=0, sl<=2, urls.original non-null",
                        "long edge >= 1400; pageCount 1-3 (4 only in fallback tiers D+)",
                        "banned tag keywords (adult/gore/violence)",
                    ],
                    "scoring": "bookmarks + 0.5*likes + max(source rank bonus) + 400*new-author",
                    "batchOrdering": "strictly descending quality; later batches never outrank the previous batch floor",
                    "laterBatchSourcePreference": (
                        "batch-2/3: works with a 2026 monthly/weekly/daily/rookie ranking source first, "
                        "then tag-popular(recent); tag-popular(permanent) classics are only used as a "
                        "fallback when the preferred groups cannot fill the batch (see "
                        "selection.classics.inLaterBatches and batch.permanentFallback)"
                    ),
                },
                "bookmarks": stat_block(bookmarks),
                "likes": stat_block(likes),
                "views": stat_block(views),
                "longEdge": stat_block(long_edges),
                "pageCounts": {str(k): v for k, v in sorted(page_counts.items())},
                "authors": len(authors),
                "newAuthors": len(new_authors),
                "existingAuthors": len(authors) - len(new_authors),
                "newAuthorShare": round(len(new_authors) / len(authors), 3) if authors else None,
                "vocaloid": sum(1 for e in entries if is_vocaloid(e.get("label") or [])),
                "bySource": dict(by_source),
                "bySourceDetail": dict(by_source_detail),
                "byYear": dict(sorted(by_year.items())),
                "worksFrom2026": int(by_year.get("2026", 0)),
                "classicCount": len(classic_works),
                "classics": {
                    "definition": (
                        "works whose best source is tag popular(permanent); these are the "
                        "hall-of-fame tag works (mostly pre-2026) delivered in batch-1"
                    ),
                    "count": len(classic_works),
                    "tagPermanentWorks": tag_permanent_count,
                    "byYear": dict(sorted(classic_by_year.items())),
                    "byTag": dict(classic_by_tag.most_common()),
                    "byBatch": {str(k): v for k, v in sorted(classic_by_batch.items())},
                    "inBatch1": classic_by_batch.get(1, 0),
                    "inLaterBatches": sum(v for k, v in classic_by_batch.items() if k >= 2),
                    "works": classic_works,
                },
                "batches": batch_stats,
            },
            "media": {
                "works": media["works"],
                "pages": media["pages"],
                "totalBytes": media["bytes"],
                "totalMB": round(media["bytes"] / (1024 * 1024), 2),
                "format": "WebP",
                "quality": WEBP_QUALITY,
                "maxLongEdge": MAX_LONG_EDGE,
                "pathPattern": "media/<id>/<id>.webp (p1+ -> <id>-2.webp, ...)",
                "hrefPattern": "/public/image/original/<id>.webp",
            },
            "alternates": {
                "file": "alternates.json",
                "pool": sum(1 for c in self.candidates.values()
                            if c.get("status") in ("enriched", "failed_download") and c.get("detail")),
            },
            "validation": validation,
            "failures": (self.state.get("failures") or [])[-50:],
            "errors": self.errors[-20:],
            "recentErrors": self.errors[-5:],
            "files": {
                "state": "state.json",
                "candidates": "candidates.json",
                "batches": "batches/batch-N.json",
                "ready": "ready.json",
                "status": "status.json",
                "log": "collector.log",
                "authorsStaged": "authors-staged.json",
                "alternates": "alternates.json",
                "media": "media/<id>/<id>.webp",
            },
        }
        atomic_write_json(self.workdir / "collector-summary.json", summary, indent=2)
        LOG.info(
            "summary written: ready=%d complete=%s validation=%s",
            len(entries), summary["complete"], "OK" if validation["ok"] else validation["issues"][:5],
        )

    # -- dry run -----------------------------------------------------------
    def run_dry(self) -> int:
        self.fetcher = Fetcher(
            self.workdir / ".tmp", self.curl, self.proxy, self.pace, on_tick=None
        )
        LOG.info("DRY RUN: scan + detail only, nothing is downloaded or written to state/batches")
        self._scan_full()
        self.phase = "dry-enrich"
        guard = 0
        while guard < 500:
            guard += 1
            if self.enrich_chunk(1) == 0:
                break
        enriched = [c for c in self.candidates.values() if c.get("status") == "enriched"]
        enriched.sort(key=self._quality_key, reverse=True)
        report = {
            "candidates": len(self.candidates),
            "statuses": self._status_counts(),
            "bySource": self._source_counts(),
            "enriched": len(enriched),
            "top": [self._alternate_record(c) for c in enriched[:30]],
            "tierCounts": {
                tier.name: sum(1 for c in enriched if tier.ok(c["detail"])) for tier in TIERS
            },
        }
        print(json.dumps(report, ensure_ascii=False, indent=1))
        shutil.rmtree(self.workdir / ".tmp", ignore_errors=True)
        return 0

    # -- main run ----------------------------------------------------------
    def run(self) -> int:
        if self.dry_run:
            self._init_dirs()
            return self.run_dry()
        self._init_dirs()
        self._acquire_lock()
        try:
            # Must be loaded before state/candidates: exclusion of the existing
            # 166 works, existing-author detection and existing author profiles
            # all depend on this data.
            self._load_repo_data()
            self.fetcher = Fetcher(
                self.workdir / ".tmp", self.curl, self.proxy, self.pace, on_tick=self.tick
            )
            self._load_state()
            self._load_candidates()
            self._load_staged()
            self._reconcile_batches()
            self._apply_baseline_filters()
            LOG.info(
                "collector start: workdir=%s pid=%d target=%d ids=%d..%d batches=%d "
                "startedAt=%s plannedEndAt=%s duration=%s quick=%s maxDetails=%s proxy=%s",
                self.workdir, os.getpid(), self.target, self.start_id,
                self.start_id + self.target - 1, self.batch_count,
                self.state.get("startedAt"), self.state.get("plannedEndAt"),
                human_secs(self.duration), self.quick, self.max_details or "unlimited",
                self.proxy,
            )
            self.phase = "startup"
            self.tick(force=True)

            # 1) Initial scan (all ranking sources + tags), once.
            if not self.state.get("initialScanDone"):
                self._scan_full()
                self.state["initialScanDone"] = True
                self.state["initialScanAt"] = iso_now()
                self.save_state()
            else:
                self._classify_candidates()
                LOG.info(
                    "resuming with existing candidates: %d (%s)",
                    len(self.candidates), self._status_counts(),
                )

            # 2) Enrich the top-priority pool, then deliver batch-1 immediately.
            self.phase = "initial-enrich"
            while not self._initial_priority_done():
                if self.enrich_chunk(1) == 0:
                    break
            self.phase = "batch-1"
            self.action = "preparing batch-1"
            batch1_guard = 0
            while not self._batch_ready(1):
                batch1_guard += 1
                if self.deliver_batch(1):
                    break
                if self.enrich_chunk(None) == 0:
                    self.tick()
                    self.fetcher._sleep(4)
                if batch1_guard > 400:
                    LOG.error("batch-1 could not be assembled after many attempts; continuing with other batches")
                    break
            self.phase = "between-batches"

            # 3) Main loop: deliver batch-2/3 at their scheduled times, keep
            #    enriching deep candidates, refresh rankings and heartbeat.
            last_refresh = time.time()
            refresh_interval = min(600.0, max(120.0, self.duration * 0.09))
            while True:
                now = time.time()
                started = float(self.state.get("startedAtEpoch") or now)
                elapsed = now - started
                planned_end = float(self.state.get("plannedEndAtEpoch") or now)
                remaining = planned_end - now
                if self._all_ready() and self.exit_when_done:
                    break
                if remaining <= 0 and not (self.exit_when_done and not self._all_ready()):
                    break
                if remaining <= 0 and self.exit_when_done:
                    # Testing convenience: keep going while due batches can be delivered.
                    if not any(
                        self._batch_time(n) <= elapsed
                        for n in range(2, self.batch_count + 1)
                        if not self._batch_ready(n)
                    ):
                        break
                due = [
                    n for n in range(2, self.batch_count + 1)
                    if not self._batch_ready(n) and elapsed >= self._batch_time(n)
                ]
                need_more = False
                for n in due:
                    if self._batch_ready(n):
                        continue
                    self.phase = f"batch-{n}"
                    self.action = f"preparing batch-{n}"
                    if not self.deliver_batch(n):
                        need_more = True
                if need_more:
                    if self.enrich_chunk(None) == 0:
                        self.tick()
                        self.fetcher._sleep(min(5.0, max(1.0, remaining)) if remaining > 0 else 1.0)
                    continue
                if self._all_ready():
                    # All batches delivered: keep working until the window ends.
                    if not self._initial_priority_done():
                        self.phase = "post-enrich"
                        self.enrich_chunk(1)
                        continue
                    self.phase = "post-scan" if self.enrich_chunk(None) else "monitoring"
                    self.action = "refreshing alternates / monitoring"
                    if time.time() - last_refresh >= refresh_interval:
                        self._scan_refresh()
                        self.write_alternates()
                        last_refresh = time.time()
                        continue
                    self.tick()
                    self.fetcher._sleep(min(8.0, max(1.0, remaining)))
                    continue
                # Waiting for the next batch's scheduled time: enrich deep
                # candidates and refresh rankings periodically.
                if self.enrich_chunk(None) == 0:
                    if time.time() - last_refresh >= refresh_interval:
                        self.phase = "refresh-scan"
                        self._scan_refresh()
                        self.write_alternates()
                        last_refresh = time.time()
                        continue
                    self.phase = "scheduled-wait"
                    self.action = "waiting for next batch slot"
                    self.tick()
                    self.fetcher._sleep(min(8.0, max(1.0, remaining)))

            # 4) Finish: refresh summary, alternates, status.
            self.phase = "finishing"
            self.action = "writing summary"
            self.tick(force=True)
            self.write_ready()
            self.write_alternates()
            self.write_summary()
            self.phase = "done"
            self.tick(force=True)
            LOG.info(
                "collector finished: ready=%d/%d batches=%s elapsed=%s",
                self._ready_count(), self.target, self._ready_batches(),
                human_secs(time.time() - float(self.state.get("startedAtEpoch") or time.time())),
            )
            return 0
        finally:
            self._release_lock()

    def _reconcile_batches(self) -> None:
        """Align state with batch files after a crash/restart."""
        for n in range(1, self.batch_count + 1):
            batch = self.state["batches"][str(n)]
            path = self._batch_file(n)
            if batch.get("status") == "ready":
                if not path.exists():
                    LOG.warning("state says batch-%d ready but its file is missing; will rebuild", n)
                    batch["status"] = "in_progress"
                    batch["readyAt"] = None
                continue
            if path.exists():
                data = read_json(path, [])
                expected = list(range(self.start_id + (n - 1) * self.batch_size,
                                      self.start_id + (n - 1) * self.batch_size + self.batch_need[n]))
                if isinstance(data, list) and [int(e.get("id", -1)) for e in data] == expected:
                    LOG.warning("batch-%d file exists and is valid; marking it ready in state", n)
                    batch["status"] = "ready"
                    batch["ids"] = expected
                    batch["entries"] = len(data)
                    batch["readyAt"] = batch.get("readyAt") or iso_now()
                    files = []
                    for entry in data:
                        new_id = int(entry["id"])
                        files.append([f for f in (self.workdir / "media" / str(new_id)).glob("*.webp")])
                    if not batch.get("floorKey"):
                        keys = []
                        for entry in data:
                            cand = self.candidates.get(str(entry["pixiv"]["illustId"]))
                            if cand:
                                keys.append(self._quality_key(cand))
                        if keys:
                            batch["floorKey"] = list(min(keys))


# --------------------------------------------------------------------------
# CLI
# --------------------------------------------------------------------------


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Round 4 Pixiv collector: 2026 monthly rankings + recent weekly/daily/rookie + tag popularity -> 72 WebP works in 3 batches over a 2-hour window.",
        formatter_class=argparse.ArgumentDefaultsHelpFormatter,
    )
    parser.add_argument("--hours", type=float, default=None, help="run duration in hours (default 2)")
    parser.add_argument("--minutes", type=float, default=None, help="run duration in minutes (overrides --hours; for tests)")
    parser.add_argument("--work-dir", default=str(DEFAULT_WORK_DIR), help="state / media / batch output directory")
    parser.add_argument("--start-id", type=int, default=206, help="first artwork id")
    parser.add_argument("--target", type=int, default=72, help="number of works to deliver")
    parser.add_argument("--batch-size", type=int, default=24, help="works per batch")
    parser.add_argument("--batch2-at-min", type=float, default=45.0, help="deliver batch-2 at this elapsed minute")
    parser.add_argument("--batch3-at-min", type=float, default=95.0, help="deliver batch-3 at this elapsed minute")
    parser.add_argument("--pace", type=float, default=0.6, help="target seconds per HTTP request (minimum spacing, batched)")
    parser.add_argument("--proxy", default=None, help="HTTP proxy for curl (default env ROUND4_PROXY or http://127.0.0.1:7890)")
    parser.add_argument("--curl", default=None, help="curl executable path")
    parser.add_argument("--dry-run", action="store_true", help="scan + enrich only; no downloads, batches or state writes")
    parser.add_argument("--max-details", type=int, default=0, help="limit detail enrichments (0 = unlimited; for tests)")
    parser.add_argument("--quick", action="store_true", help="small source subset for fast tests")
    parser.add_argument("--exit-when-done", action="store_true", help="exit as soon as all batches are ready (tests)")
    return parser.parse_args(argv)


def setup_logging(workdir: Path) -> None:
    workdir.mkdir(parents=True, exist_ok=True)
    LOG.setLevel(logging.INFO)
    LOG.handlers.clear()
    LOG.propagate = False
    formatter = logging.Formatter("%(asctime)s %(levelname)s %(message)s", "%Y-%m-%d %H:%M:%S")
    stream = logging.StreamHandler(sys.stdout)
    stream.setFormatter(formatter)
    stream.setLevel(logging.INFO)
    LOG.addHandler(stream)
    try:
        file_handler = logging.FileHandler(workdir / "collector.log", encoding="utf-8")
        file_handler.setFormatter(formatter)
        file_handler.setLevel(logging.INFO)
        LOG.addHandler(file_handler)
    except Exception as exc:  # pragma: no cover
        sys.stderr.write(f"[collector] cannot open log file: {exc}\n")


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    workdir = Path(args.work_dir).resolve()
    setup_logging(workdir)
    collector = Collector(args)
    return collector.run()


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    ensure_pillow()
    sys.exit(main())

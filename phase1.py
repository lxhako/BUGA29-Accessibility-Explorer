"""Source caching, retry, normalization and cautious deduplication.

Only public geographic data is stored. Never place API tokens or full request
URLs with credentials in the cache or in diagnostics.
"""
from __future__ import annotations

import asyncio
from contextlib import closing
import json
import math
import os
import re
import sqlite3
import threading
import time
import unicodedata
from datetime import datetime, timezone
from pathlib import Path

import httpx

ROOT = Path(__file__).resolve().parent
DB_PATH = Path(os.getenv("BUGA_CACHE_DB", str(ROOT / "data" / "places.sqlite3")))
TTL_SECONDS = max(60, int(os.getenv("BUGA_CACHE_SECONDS", "900")))
STALE_SECONDS = max(TTL_SECONDS, int(os.getenv("BUGA_STALE_SECONDS", "604800")))
REQUEST_TIMEOUT = max(5, float(os.getenv("BUGA_API_TIMEOUT", "25")))
RETRIES = min(4, max(1, int(os.getenv("BUGA_API_RETRIES", "3"))))
_LOCK = threading.RLock()


def now_iso():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def setup_cache():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with _LOCK, closing(sqlite3.connect(DB_PATH)) as db:
        db.execute("""CREATE TABLE IF NOT EXISTS responses (
            cache_key TEXT PRIMARY KEY,
            payload TEXT NOT NULL,
            saved_at REAL NOT NULL
        )""")
        db.commit()


def cache_read(key):
    setup_cache()
    with _LOCK, closing(sqlite3.connect(DB_PATH)) as db:
        row = db.execute(
            "SELECT payload, saved_at FROM responses WHERE cache_key = ?", (key,)
        ).fetchone()
    if row is None:
        return None
    try:
        return {"data": json.loads(row[0]), "saved_at": row[1],
                "age_seconds": max(0, int(time.time() - row[1]))}
    except (ValueError, TypeError):
        return None


def cache_write(key, data):
    setup_cache()
    with _LOCK, closing(sqlite3.connect(DB_PATH)) as db:
        db.execute(
            "INSERT OR REPLACE INTO responses(cache_key,payload,saved_at) VALUES(?,?,?)",
            (key, json.dumps(data, ensure_ascii=False), time.time()),
        )
        db.commit()


async def request_with_retry(client, method, url, **kwargs):
    """Retry temporary upstream failures. The request URL is never logged."""
    last_error = None
    for attempt in range(RETRIES):
        try:
            response = await client.request(
                method, url, timeout=REQUEST_TIMEOUT, **kwargs
            )
            if response.status_code not in (429, 502, 503, 504):
                response.raise_for_status()
                return response
            response.raise_for_status()
        except (httpx.TimeoutException, httpx.NetworkError, httpx.HTTPStatusError) as exc:
            last_error = exc
            if isinstance(exc, httpx.HTTPStatusError) and exc.response.status_code not in (
                429, 502, 503, 504
            ):
                raise
            if attempt == RETRIES - 1:
                raise
            pause = min(4.0, 0.5 * (2 ** attempt))
            if isinstance(exc, httpx.HTTPStatusError):
                header = exc.response.headers.get("Retry-After", "")
                if header.isdecimal():
                    pause = min(10.0, max(pause, float(header)))
            await asyncio.sleep(pause)
    if last_error:
        raise last_error
    raise RuntimeError("Unexpected empty HTTP retry loop")


def safe_error(exc):
    """Do not expose auth query strings or response bodies."""
    if type(exc).__name__ == "OverpassUnavailable":
        return "All Overpass servers unavailable"
    if isinstance(exc, httpx.HTTPStatusError):
        return "HTTP " + str(exc.response.status_code)
    if isinstance(exc, httpx.TimeoutException):
        return "Timeout"
    if isinstance(exc, httpx.RequestError):
        return "Network unavailable"
    if isinstance(exc, (ValueError, KeyError, TypeError)):
        return "Invalid source data"
    return "Unexpected source error"


def text(value, fallback="Unknown"):
    if isinstance(value, str):
        return value.strip() or fallback
    if isinstance(value, dict):
        for language in ("de", "en"):
            v = value.get(language)
            if isinstance(v, str) and v.strip():
                return v.strip()
    return fallback


def wheelchair(value):
    if value is True:
        return "yes"
    if value is False:
        return "no"
    v = str(value).casefold().strip()
    if v in ("yes", "true", "designated"):
        return "yes"
    if v in ("limited", "partially", "partial"):
        return "limited"
    if v in ("no", "false"):
        return "no"
    return "unknown"


def valid_coords(lat, lon):
    return (isinstance(lat, (int, float)) and not isinstance(lat, bool)
            and isinstance(lon, (int, float)) and not isinstance(lon, bool)
            and math.isfinite(lat) and math.isfinite(lon)
            and -90 <= lat <= 90 and -180 <= lon <= 180)


def list_to_lookup(value):
    if isinstance(value, dict):
        return value
    if isinstance(value, list):
        return {str(item.get("_id")): item for item in value
                if isinstance(item, dict) and item.get("_id") is not None}
    return {}


def osm_ref(value):
    """Extract an OSM ID from a controlled original ID or source URL."""
    if not value:
        return None
    s = str(value)
    match = re.search(r"(node|way|relation)[/:](\d+)", s, re.I)
    return (match.group(1).lower() + "/" + match.group(2)) if match else None


def normalize_category(value):
    """Keep unknown provider categories unknown; never infer from a name."""
    category = re.sub(r"[\s-]+", "_", text(value, "other").casefold())
    return "other" if category in {"", "undefined", "null", "none", "unknown", "other"} else category


def place_category(tags):
    """A stable category from source tags, independent of partial name matches."""
    for key in ("amenity", "shop", "leisure", "railway", "highway", "tourism", "historic"):
        value = tags.get(key)
        if isinstance(value, str) and value.strip():
            if key == "historic" and value != "castle":
                continue
            if key == "highway" and value != "bus_stop":
                continue
            return normalize_category(value)
    return "other"


def osm_address(tags):
    """Return a partial address only when its components are explicitly mapped."""
    street = text(tags.get("addr:street"), "")
    number = text(tags.get("addr:housenumber"), "")
    postcode = text(tags.get("addr:postcode"), "")
    city = text(tags.get("addr:city"), "")
    road = " ".join(item for item in (street, number) if item)
    return ", ".join(part for part in (road, " ".join(x for x in (postcode, city) if x)) if part) or None


def osm_metadata(tags):
    """Optional factual fields; absent tags must remain unknown."""
    return {
        "address": osm_address(tags),
        "opening_hours": text(tags.get("opening_hours"), "") or None,
        "cuisine": text(tags.get("cuisine"), "") or None,
        "website": text(tags.get("website") or tags.get("contact:website"), "") or None,
        "phone": text(tags.get("phone") or tags.get("contact:phone"), "") or None,
        "wheelchair_toilet": wheelchair(tags.get("toilets:wheelchair")),
        "wheelchair_description": text(tags.get("wheelchair:description"), "") or None,
    }


def normalize_osm(item):
    if not isinstance(item, dict) or item.get("type") not in ("node", "way", "relation"):
        return None
    tags = item.get("tags") or {}
    if not isinstance(tags, dict):
        return None
    point = item if item["type"] == "node" else (item.get("center") or {})
    if not isinstance(point, dict):
        return None
    lat, lon = point.get("lat"), point.get("lon")
    if not valid_coords(lat, lon):
        return None
    kind = place_category(tags)
    ident = osm_ref(f"{item['type']}/{item.get('id')}")
    if not ident:
        return None
    return {
        "id": "osm:" + ident, "osm_id": ident,
        "name": text(tags.get("name"), kind.replace("_", " ").title()),
        "lat": lat, "lon": lon, "category": kind,
        "wheelchair": wheelchair(tags.get("wheelchair")), "source": "osm",
        "sources": ["osm"], "provider": "OpenStreetMap",
        "license": "ODbL", "url": "https://www.openstreetmap.org/" + ident,
        "updated_at": item.get("timestamp") if isinstance(item.get("timestamp"), str) else None,
        **osm_metadata(tags),
    }


def normalize_cloud(feature, related=None):
    if not isinstance(feature, dict):
        return None
    geometry = feature.get("geometry") or {}
    if not isinstance(geometry, dict) or geometry.get("type") != "Point":
        return None
    coords = geometry.get("coordinates") or []
    if not isinstance(coords, (list, tuple)) or len(coords) < 2 or not valid_coords(coords[1], coords[0]):
        return None
    props = feature.get("properties") or {}
    if not isinstance(props, dict):
        return None
    ident = props.get("_id") or feature.get("id")
    if not ident:
        return None
    related = related if isinstance(related, dict) else {}
    sources = list_to_lookup(related.get("sources"))
    licenses = list_to_lookup(related.get("licenses"))
    src = sources.get(str(props.get("sourceId"))) or {}
    src = src if isinstance(src, dict) else {}
    license_info = licenses.get(str(src.get("licenseId"))) or {}
    license_info = license_info if isinstance(license_info, dict) else {}
    access = props.get("accessibility") or {}
    access = access if isinstance(access, dict) else {}
    accessible = access.get("accessibleWith") or {}
    accessible = accessible if isinstance(accessible, dict) else {}
    category = normalize_category(props.get("category"))
    original_id = props.get("originalId") or props.get("osmId")
    return {
        "id": "cloud:" + str(ident),
        "osm_id": osm_ref(original_id),
        "name": text(props.get("name"), category.replace("_", " ").title()),
        "lat": coords[1], "lon": coords[0],
        "category": category,
        "wheelchair": wheelchair(accessible.get("wheelchair")),
        "source": "cloud", "sources": ["cloud"],
        "provider": text(src.get("name"), "accessibility.cloud provider"),
        "license": text(license_info.get("name"), "Check source licence"),
        "url": "https://www.openstreetmap.org/" + osm_ref(original_id) if osm_ref(original_id) else None,
        "updated_at": props.get("updatedAt") if isinstance(props.get("updatedAt"), str) else None,
        "source_id": str(props.get("sourceId")) if props.get("sourceId") else None,
        "address": text(props.get("address"), "") or None,
        "opening_hours": text(props.get("openingHours"), "") or None,
        "cuisine": None, "website": None, "phone": None,
        "wheelchair_toilet": "unknown", "wheelchair_description": None,
    }


def distance_m(a, b):
    p1, p2 = math.radians(a["lat"]), math.radians(b["lat"])
    dlat = p2 - p1
    dlon = math.radians(b["lon"] - a["lon"])
    h = math.sin(dlat / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dlon / 2) ** 2
    return 6371000 * 2 * math.atan2(math.sqrt(h), math.sqrt(max(0, 1 - h)))


def match_name(value):
    value = unicodedata.normalize("NFKD", text(value, "").casefold())
    value = "".join(c for c in value if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]+", " ", value).strip()


def merge_places(osm_places, cloud_places):
    """Only merge a strong OSM ID match or a unique close name/category match.

    Unknown and conflicting accessibility data never become a positive claim.
    """
    merged = [dict(p) for p in osm_places]
    by_id = {p.get("osm_id"): index for index, p in enumerate(merged)
             if p.get("osm_id")}
    used = set()
    for cloud in cloud_places:
        i = by_id.get(cloud.get("osm_id")) if cloud.get("osm_id") else None
        # An explicit but unmatched original OSM identifier must not be
        # overridden by proximity-based guessing.
        if i is None and not cloud.get("osm_id"):
            name = match_name(cloud.get("name"))
            candidates = [
                j for j, place in enumerate(merged)
                if j not in used and name and len(name) >= 4
                and match_name(place.get("name")) == name
                and (place.get("category") == cloud.get("category")
                     or "other" in (place.get("category"), cloud.get("category")))
                and distance_m(place, cloud) <= 12
            ]
            if len(candidates) == 1:
                i = candidates[0]
        if i is None or i in used:
            merged.append(dict(cloud))
            continue
        used.add(i)
        base = merged[i]
        ratings = [base["wheelchair"], cloud["wheelchair"]]
        known = {x for x in ratings if x != "unknown"}
        conflicting = len(known) > 1
        base["sources"] = ["osm", "cloud"]
        base["source"] = "merged"
        base["source_records"] = [
            {"id": base["id"], "osm_id": base.get("osm_id"),
             "provider": base["provider"], "license": base["license"],
             "wheelchair": ratings[0], "url": base.get("url"),
             "updated_at": base.get("updated_at")},
            {"id": cloud["id"], "osm_id": cloud.get("osm_id"),
             "source_id": cloud.get("source_id"),
             "provider": cloud["provider"], "license": cloud["license"],
             "wheelchair": ratings[1], "url": cloud.get("url"),
             "updated_at": cloud.get("updated_at")},
        ]
        # Preserve complementary metadata without treating missing fields as evidence.
        # Source records remain separate for ratings and provenance.
        for field in ("address", "opening_hours", "cuisine", "website", "phone",
                      "wheelchair_description"):
            if not base.get(field) and cloud.get(field):
                base[field] = cloud[field]
        if base.get("wheelchair_toilet", "unknown") == "unknown":
            base["wheelchair_toilet"] = cloud.get("wheelchair_toilet", "unknown")
        base["conflict"] = conflicting
        base["wheelchair"] = "unknown" if conflicting else next(iter(known), "unknown")
    return merged


class SourceStore:
    """Per-source persistent cache with in-memory lock and stale fallback."""
    def __init__(self):
        self.status = {}
        self.locks = {}
        self.last_attempt = {}
        self._pending = {}
        self._retry_until = {}

    def _load_background(self, key, fetcher, configured):
        """Return a usable cache immediately and refresh it without blocking the map.

        A single background task per source prevents overlapping upstream requests.
        Retry cooldown prevents repeated failed requests while clients poll.
        """
        record = cache_read(key)
        cached = record is not None and record["age_seconds"] <= STALE_SECONDS
        saved_at = (datetime.fromtimestamp(record["saved_at"], timezone.utc).isoformat(timespec="seconds")
                    if record else None)
        if not configured:
            self.status[key] = {"status": "token_missing", "updated_at": None,
                                "count": 0, "error": None}
            return []

        pending = self._pending.get(key)
        if pending is not None and not pending.done():
            # Keep the loading status and any stale age visible to the frontend.
            return record["data"] if cached else []

        if record and record["age_seconds"] < TTL_SECONDS:
            self.status[key] = {"status": "cached", "updated_at": saved_at,
                                "age_seconds": record["age_seconds"],
                                "count": len(record["data"]), "error": None,
                                "last_attempt": self.last_attempt.get(key)}
            return record["data"]

        if time.monotonic() < self._retry_until.get(key, 0):
            return record["data"] if cached else []

        self.last_attempt[key] = now_iso()
        self.status[key] = {
            "status": "refreshing" if cached else "loading",
            "updated_at": saved_at if cached else None,
            "count": len(record["data"]) if cached else 0,
            "age_seconds": record["age_seconds"] if cached else None,
            "last_attempt": self.last_attempt[key],
        }
        task = asyncio.create_task(self._refresh_background(key, fetcher))
        self._pending[key] = task
        task.add_done_callback(lambda completed: self._pending.pop(key, None)
                               if self._pending.get(key) is completed else None)
        return record["data"] if cached else []

    async def _refresh_background(self, key, fetcher):
        # Reuse the existing lock, retry, cache and safe-error implementation.
        try:
            await self.load(key, fetcher, configured=True, background=False)
            if self.status.get(key, {}).get("status") in ("error", "stale"):
                self._retry_until[key] = time.monotonic() + 30
            else:
                self._retry_until.pop(key, None)
        except Exception:
            # Do not leave a source perpetually marked as loading.
            self._retry_until[key] = time.monotonic() + 30
            self.status[key] = {"status": "error", "error": "Unexpected source error",
                                "updated_at": None, "count": 0,
                                "last_attempt": self.last_attempt.get(key)}

    async def load(self, key, fetcher, configured=True, background=False):
        if background:
            return self._load_background(key, fetcher, configured)
        record = cache_read(key)
        self.last_attempt[key] = now_iso()
        if not configured:
            self.status[key] = {"status": "token_missing", "updated_at": None, "count": 0,
                                "last_attempt": self.last_attempt[key], "error": None}
            return []
        if record and record["age_seconds"] < TTL_SECONDS:
            self.status[key] = {"status": "cached", "updated_at": datetime.fromtimestamp(
                record["saved_at"], timezone.utc).isoformat(timespec="seconds"),
                "age_seconds": record["age_seconds"], "count": len(record["data"]),
                "last_attempt": self.last_attempt[key], "error": None}
            return record["data"]
        if key not in self.locks:
            self.locks[key] = asyncio.Lock()
        async with self.locks[key]:
            # Concurrent requests can reuse the result populated by another request.
            record = cache_read(key)
            if record and record["age_seconds"] < TTL_SECONDS:
                self.status[key] = {"status": "cached", "updated_at": datetime.fromtimestamp(
                    record["saved_at"], timezone.utc).isoformat(timespec="seconds"),
                    "age_seconds": record["age_seconds"], "count": len(record["data"]),
                    "last_attempt": self.last_attempt[key], "error": None}
                return record["data"]
            try:
                data = await fetcher()
                if not isinstance(data, list):
                    raise ValueError("Source must return a list")
                cache_write(key, data)
                self.status[key] = {"status": "ok", "updated_at": now_iso(),
                                    "age_seconds": 0, "count": len(data),
                                    "last_attempt": self.last_attempt[key], "error": None}
                return data
            except Exception as exc:
                error = safe_error(exc)
                if record and record["age_seconds"] <= STALE_SECONDS:
                    self.status[key] = {"status": "stale", "error": error,
                        "updated_at": datetime.fromtimestamp(record["saved_at"], timezone.utc).isoformat(timespec="seconds"),
                        "age_seconds": record["age_seconds"], "count": len(record["data"]),
                        "last_attempt": self.last_attempt[key]}
                    return record["data"]
                self.status[key] = {"status": "error", "error": error,
                                    "updated_at": None, "count": 0,
                                    "last_attempt": self.last_attempt[key]}
                return []


store = SourceStore()

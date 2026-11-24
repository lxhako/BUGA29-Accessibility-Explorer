"""BUGA29 Accessibility Explorer: phase-one API.

Run from the repository root:
    python -m uvicorn app:app --reload

Tokens are loaded only from the local .env file and are never returned by an API.
"""
from __future__ import annotations

import asyncio
import math
import os
import sqlite3
import time
from datetime import datetime, timezone
from pathlib import Path

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import FileResponse, JSONResponse

ROOT = Path(__file__).resolve().parent
load_dotenv(ROOT / ".env", override=True)

from phase1 import (  # noqa: E402
    TTL_SECONDS, cache_read, cache_write, distance_m,
    merge_places, normalize_cloud, normalize_osm, now_iso, request_with_retry,
    safe_error, store, valid_coords,
)
from overpass import (  # noqa: E402
    OverpassUnavailable, configured_servers, overpass_query as query_overpass,
)
from planning import PILOTS, design_preview  # noqa: E402

ACCESSIBILITY_TOKEN = ""  # Legacy cloud disabled in Google-first mode.
MAPILLARY_TOKEN = os.getenv("MAPILLARY_ACCESS_TOKEN", "").strip()
# Browser-only, HTTP-referrer-restricted Maps Embed API key. Never use an
# unrestricted Google Cloud server key for a client-side iframe.
GOOGLE_MAPS_EMBED_API_KEY = os.getenv("GOOGLE_MAPS_EMBED_API_KEY", "").strip()
# Separate referrer- and API-restricted public key for Google's Places UI Kit.
# This is intentionally NOT the server-side Places API credential.
GOOGLE_PLACES_UI_KIT_API_KEY = os.getenv("GOOGLE_PLACES_UI_KIT_API_KEY", "").strip()
LAT = 50.057556
LON = 7.7705002
RADIUS = 1500
OVERPASS_DIAGNOSTICS = {}
CLOUD_URL = "https://accessibility-cloud-v2.freetls.fastly.net/place-infos.json"
MAPILLARY_URL = "https://graph.mapillary.com/images"

app = FastAPI(title="BUGA29 Accessibility Explorer", version="0.3.0")


def overpass_query(region="bacharach"):
    config = PILOTS[region]
    radius, lat, lon = config["radius"], config["lat"], config["lon"]
    return f"""
    [out:json][timeout:25];
    (
      nwr(around:{radius},{lat},{lon})["amenity"~"^(restaurant|cafe|fast_food|food_court|bar|pub|biergarten|ice_cream|toilets|parking|bench|drinking_water)$"];
      nwr(around:{radius},{lat},{lon})["shop"~"^(bakery|pastry|confectionery|deli|supermarket|greengrocer)$"];
      nwr(around:{radius},{lat},{lon})["leisure"~"^(park|playground|garden)$"];
      nwr(around:{radius},{lat},{lon})["railway"~"^(station|halt|tram_stop)$"];
      nwr(around:{radius},{lat},{lon})["highway"="bus_stop"];
      nwr(around:{radius},{lat},{lon})["amenity"="bus_station"];
      nwr(around:{radius},{lat},{lon})["amenity"="ferry_terminal"];
      nwr(around:{radius},{lat},{lon})["tourism"~"^(information|museum|attraction|hotel|guest_house|hostel)$"];
      nwr(around:{radius},{lat},{lon})["historic"="castle"];
    );
    out center;
    """


async def fetch_osm(region="bacharach"):
    """Query an available public Overpass server and normalize the response."""
    OVERPASS_DIAGNOSTICS[region] = {}
    async with httpx.AsyncClient(
        headers={"User-Agent": "BUGA29-Accessibility-Student-Project/0.3"}
    ) as client:
        try:
            payload, details = await query_overpass(
                client, overpass_query(region), servers=configured_servers()
            )
        except OverpassUnavailable as error:
            OVERPASS_DIAGNOSTICS[region]["attempts"] = error.attempts
            raise

    OVERPASS_DIAGNOSTICS[region].update(details)
    return [
        record for item in payload["elements"]
        if (record := normalize_osm(item)) is not None
    ]

async def fetch_cloud(region="bacharach"):
    config = PILOTS[region]
    async with httpx.AsyncClient(
        headers={"User-Agent": "BUGA29-Accessibility-Student-Project/0.3"}
    ) as client:
        response = await request_with_retry(
            client, "GET", CLOUD_URL,
            params={"appToken": ACCESSIBILITY_TOKEN, "latitude": config["lat"],
                    "longitude": config["lon"], "accuracy": config["radius"], "limit": 1000,
                    "includePlacesWithoutAccessibility": 1,
                    "includeRelated": "source,source.license"},
        )
    payload = response.json()
    if not isinstance(payload, dict) or not isinstance(payload.get("features"), list):
        raise ValueError("Unexpected accessibility.cloud response")
    return [
        place for feature in payload["features"]
        if (place := normalize_cloud(feature, payload.get("related") or {})) is not None
    ]


async def load_places(background=False, region="bacharach"):
    osm = await store.load(f"osm:{region}", lambda: fetch_osm(region), background=background)
    cloud = []
    statuses = {provider: dict(store.status.get(f"{provider}:{region}", {"status": "unknown"}))
                for provider in ("osm",)}
    diagnostics = OVERPASS_DIAGNOSTICS.get(region, {})
    if statuses["osm"].get("status") == "ok" and diagnostics:
        statuses["osm"].update(diagnostics)
    elif statuses["osm"].get("status") in ("error", "stale") and diagnostics.get("attempts"):
        statuses["osm"]["attempts"] = diagnostics["attempts"]
    store.status[f"osm:{region}"] = statuses["osm"]
    places = merge_places(osm, cloud)
    warnings = []
    for source, state in statuses.items():
        if state["status"] in ("error", "stale", "token_missing"):
            warnings.append(
                f"{source}: {state['status']}"
                + (f" ({state['error']})" if state.get("error") else "")
            )
    if statuses["osm"].get("fallback_used") and statuses["osm"].get("status") == "ok":
        warnings.append("OpenStreetMap loaded through a backup Overpass server")
    if len(cloud) >= 1000:
        warnings.append("accessibility.cloud returned the first-page limit; results may be incomplete")
    return {"region": region, "places": places, "source_status": statuses,
            "warnings": warnings, "updated_at": now_iso(),
            "raw_counts": {"osm": len(osm), "cloud": len(cloud)},
            "duplicates_merged": len(osm) + len(cloud) - len(places)}


@app.get("/api/places")
async def get_places(
    fast: bool = False,
    region: str = Query(default="bacharach"),
):
    if region not in PILOTS:
        raise HTTPException(status_code=422, detail="Unknown pilot region")
    # Background mode gives cached results immediately without blocking the map.
    return await load_places(background=fast, region=region)


@app.get("/api/regions")
async def get_regions():
    return {"regions": {key: {**value} for key, value in PILOTS.items()},
            "default": "bacharach"}


@app.get("/api/design-preview")
async def get_design_preview(region: str = Query(default="st-goar-rheinfels")):
    if region not in PILOTS:
        raise HTTPException(status_code=422, detail="Unknown pilot region")
    return design_preview(region)


@app.get("/api/health")
async def health():
    # Configuration is intentionally reduced to booleans.
    return {
        "status": "ok",
        "pilot": "Bacharach",
        "generated_at": now_iso(),
        "sources": {
            "osm": {"configured": True, **store.status.get("osm:bacharach", {"status": "not_requested"})},
            "cloud": {"configured": bool(ACCESSIBILITY_TOKEN),
                      **store.status.get("cloud:bacharach", {"status": "not_requested"})},
            "mapillary": {"configured": bool(MAPILLARY_TOKEN),
                          **store.status.get("mapillary", {"status": "not_requested"})},
        },
    }


@app.get("/api/streetview")
async def get_streetview(
    lat: float = Query(ge=-90, le=90),
    lon: float = Query(ge=-180, le=180),
):
    """Nearest street photo, not proof that a path or entrance is accessible."""
    if not valid_coords(lat, lon):
        raise HTTPException(400, "Invalid coordinates")
    target = {"lat": lat, "lon": lon}
    # Mapillary is an optional fallback for both official pilot areas.
    # The previous fixed Bacharach-only boundary rejected St. Goar requests.
    if not any(
        distance_m(target, {"lat": value["lat"], "lon": value["lon"]}) <= 3500
        for value in PILOTS.values()
    ):
        raise HTTPException(400, "Location outside the BUGA29 pilot areas")

    if not MAPILLARY_TOKEN:
        store.status["mapillary"] = {"status": "token_missing", "updated_at": None}
        return {"status": "token_missing", "message": "Mapillary token not configured"}

    key = f"photo:{round(lat,4)}:{round(lon,4)}"
    cached = cache_read(key)
    if cached and cached["age_seconds"] < TTL_SECONDS:
        return cached["data"]

    radius = 160
    dlat = radius / 111320
    dlon = radius / (111320 * max(.1, math.cos(math.radians(lat))))
    bbox = (f"{lon-dlon:.7f},{lat-dlat:.7f},"
            f"{lon+dlon:.7f},{lat+dlat:.7f}")
    try:
        async with httpx.AsyncClient(
            headers={"User-Agent": "BUGA29-Accessibility-Student-Project/0.3"}
        ) as client:
            response = await request_with_retry(
                client, "GET", MAPILLARY_URL,
                params={"access_token": MAPILLARY_TOKEN,
                        "fields": "id,computed_geometry,captured_at",
                        "bbox": bbox, "limit": 200}
            )
        payload = response.json()
        if not isinstance(payload, dict) or not isinstance(payload.get("data"), list):
            raise ValueError("Unexpected Mapillary response")
        best, best_dist = None, float("inf")
        for image in payload["data"]:
            point = (image.get("computed_geometry") or {}).get("coordinates") or []
            if len(point) < 2 or not valid_coords(point[1], point[0]):
                continue
            dist = distance_m(target, {"lat": point[1], "lon": point[0]})
            if dist < best_dist:
                best, best_dist = image, dist
        if best is None or best_dist > radius:
            result = {"status": "not_found", "message": "No nearby Mapillary image found"}
        else:
            image_id = str(best["id"])
            captured = None
            if isinstance(best.get("captured_at"), (int, float)):
                captured = datetime.fromtimestamp(
                    best["captured_at"] / 1000, timezone.utc
                ).date().isoformat()
            result = {
                "status": "ok", "image_id": image_id,
                "distance_m": round(best_dist), "captured_at": captured,
                "embed_url": f"https://www.mapillary.com/embed?image_key={image_id}&style=photo",
                "view_url": f"https://www.mapillary.com/app/?pKey={image_id}",
            }
        store.status["mapillary"] = {"status": "ok", "updated_at": now_iso()}
        cache_write(key, result)
        return result
    except Exception as exc:
        if cached and cached["age_seconds"] <= 604800:
            store.status["mapillary"] = {"status": "stale", "updated_at": now_iso(),
                                         "error": safe_error(exc)}
            return {**cached["data"], "stale": True}
        store.status["mapillary"] = {"status": "error", "updated_at": now_iso(),
                                     "error": safe_error(exc)}
        return {"status": "error", "message": "Mapillary unavailable: " + safe_error(exc)}


@app.get("/api/google-embed/config")
def google_embed_config():
    # The key used by Google Maps Embed is intentionally browser-visible.
    # Restrict it in Google Cloud to the Maps Embed API and approved referrers.
    return JSONResponse(
        {"enabled": bool(GOOGLE_MAPS_EMBED_API_KEY),
         "browser_key": GOOGLE_MAPS_EMBED_API_KEY or None},
        headers={"Cache-Control": "no-store"},
    )


# Local estimate of authorized UI Kit actions; not a billing meter.
GOOGLE_QUERY_LIMIT = min(9000, max(0, int(os.getenv("BUGA_GOOGLE_QUERY_LIMIT", "9000"))))

def google_usage(reserve=False):
    month = datetime.now(timezone.utc).strftime("%Y-%m")
    path = Path(os.getenv("BUGA_GOOGLE_USAGE_DB", str(ROOT / "data" / "google-usage.sqlite3")))
    path.parent.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(path, timeout=10) as db:
        db.execute("CREATE TABLE IF NOT EXISTS usage (month TEXT PRIMARY KEY, count INTEGER NOT NULL)")
        db.execute("BEGIN IMMEDIATE")
        row = db.execute("SELECT count FROM usage WHERE month=?", (month,)).fetchone()
        used = row[0] if row else 0
        allowed = used < GOOGLE_QUERY_LIMIT
        if reserve and allowed:
            used += 1
            db.execute("INSERT INTO usage VALUES (?, ?) ON CONFLICT(month) DO UPDATE SET count=excluded.count", (month, used))
        return {"month": month, "used": used, "limit": GOOGLE_QUERY_LIMIT,
                "remaining": max(0, GOOGLE_QUERY_LIMIT-used), "allowed": allowed}

@app.get("/api/google-usage")
def get_google_usage():
    return JSONResponse(google_usage(), headers={"Cache-Control": "no-store"})

@app.post("/api/google-usage/reserve")
def reserve_google_usage():
    if not GOOGLE_PLACES_UI_KIT_API_KEY:
        raise HTTPException(503, "Google Places UI Kit is not configured")
    usage = google_usage(reserve=True)
    return JSONResponse(usage, status_code=200 if usage["allowed"] else 429,
                        headers={"Cache-Control": "no-store"})

@app.get("/api/google-places/config")
def google_places_config():
    # Google Places UI Kit uses a browser-visible, explicitly restricted key.
    # Do not return Google Places web-service secrets or Google Places data.
    return JSONResponse(
        {"enabled": bool(GOOGLE_PLACES_UI_KIT_API_KEY),
         "browser_key": GOOGLE_PLACES_UI_KIT_API_KEY or None},
        headers={"Cache-Control": "no-store"},
    )


@app.get("/assets/google-places-uikit.mjs", include_in_schema=False)
def google_places_uikit_module():
    return FileResponse(ROOT / "static" / "google-places-uikit.mjs",
                        media_type="text/javascript")


@app.get("/assets/curated-google-embed.mjs", include_in_schema=False)
def curated_google_module():
    return FileResponse(ROOT / "static" / "curated-google-embed.mjs",
                        media_type="text/javascript")


@app.get("/assets/google-links.mjs", include_in_schema=False)
def google_links_module():
    return FileResponse(ROOT / "static" / "google-links.mjs",
                        media_type="text/javascript")


@app.get("/favicon.ico", include_in_schema=False)
def favicon():
    return FileResponse(ROOT / "static" / "favicon.svg", media_type="image/svg+xml")


@app.get("/", include_in_schema=False)
def home():
    return FileResponse(ROOT / "static" / "google-first.html", headers={"Cache-Control": "no-store"})


@app.get("/assets/google-first.mjs", include_in_schema=False)
def google_first_module():
    return FileResponse(ROOT / "static" / "google-first.mjs", media_type="text/javascript",
                        headers={"Cache-Control": "no-store"})


@app.get("/legacy", include_in_schema=False)
def legacy_home():
    return FileResponse(ROOT / "static" / "index.html")

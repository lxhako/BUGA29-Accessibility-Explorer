"""BUGA29 Accessibility Explorer: phase-one API.

Run from the repository root:
    python -m uvicorn app:app --reload

Tokens are loaded only from the local .env file and are never returned by an API.
"""
from __future__ import annotations

import asyncio
import math
import os
import time
from datetime import datetime, timezone
from pathlib import Path

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.responses import FileResponse, JSONResponse, HTMLResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles

ROOT = Path(__file__).resolve().parent
load_dotenv(ROOT / ".env", override=True)

from phase1 import (  # noqa: E402
    TTL_SECONDS, cache_read, cache_write, distance_m,
    merge_places, normalize_category, normalize_cloud, normalize_osm, now_iso, request_with_retry,
    safe_error, store, valid_coords,
)
from overpass import (  # noqa: E402
    OverpassUnavailable, configured_servers, overpass_query as query_overpass,
)
from planning import PILOTS  # noqa: E402
from terrain import local_terrain  # noqa: E402

ACCESSIBILITY_TOKEN = os.getenv("ACCESSIBILITY_CLOUD_TOKEN", "").strip()
MAPILLARY_TOKEN = os.getenv("MAPILLARY_ACCESS_TOKEN", "").strip()
# Browser-only, HTTP-referrer-restricted Maps Embed API key. Never use an
# unrestricted Google Cloud server key for a client-side iframe.
GOOGLE_MAPS_EMBED_API_KEY = os.getenv("GOOGLE_MAPS_EMBED_API_KEY", "").strip()
GOOGLE_MAPS_JS_API_KEY = os.getenv("GOOGLE_MAPS_JS_API_KEY", "").strip()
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


def source_key(provider, region):
    # Invalidate old broad-area cache without deleting unrelated pilot data.
    suffix = f":radius-{PILOTS[region]['radius']}" if region == "st-goar-rheinfels" else ""
    return f"{provider}:{region}{suffix}"


def filter_pilot_records(records, region):
    if region != "st-goar-rheinfels":
        return records
    config = PILOTS[region]
    return [record for record in records
            if valid_coords(record.get("lat"), record.get("lon"))
            and distance_m(record, config) <= config["radius"]]


async def load_places(background=False, region="bacharach"):
    osm, cloud = await asyncio.gather(
        store.load(source_key("osm", region), lambda: fetch_osm(region), background=background),
        store.load(source_key("cloud", region), lambda: fetch_cloud(region),
                   configured=bool(ACCESSIBILITY_TOKEN), background=background),
    )
    statuses = {provider: dict(store.status.get(source_key(provider, region), {"status": "unknown"}))
                for provider in ("osm", "cloud")}
    diagnostics = OVERPASS_DIAGNOSTICS.get(region, {})
    if statuses["osm"].get("status") == "ok" and diagnostics:
        statuses["osm"].update(diagnostics)
    elif statuses["osm"].get("status") in ("error", "stale") and diagnostics.get("attempts"):
        statuses["osm"]["attempts"] = diagnostics["attempts"]
    store.status[source_key("osm", region)] = statuses["osm"]
    cloud_page_full = len(cloud) >= 1000
    osm = filter_pilot_records(osm, region)
    cloud = filter_pilot_records(cloud, region)
    # Old cache records may still contain the literal provider category 'undefined'.
    osm = [dict(p, category=normalize_category(p.get('category'))) for p in osm]
    cloud = [dict(p, category=normalize_category(p.get('category'))) for p in cloud]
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
    if cloud_page_full:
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


# Fixed-area, cached pedestrian topology; no visitor coordinates are requested.
WALK_NETWORK = None
WALK_NETWORK_AT = 0.0
WALK_NETWORK_LOCK = asyncio.Lock()

@app.get("/api/walking-network")
async def walking_network():
    global WALK_NETWORK, WALK_NETWORK_AT
    async with WALK_NETWORK_LOCK:
        if WALK_NETWORK is not None and time.monotonic() - WALK_NETWORK_AT < 900:
            return WALK_NETWORK
        query = """
        [out:json][timeout:25];
        way(around:1000,50.1543,7.7046)["highway"~"^(footway|path|pedestrian|steps|living_street|residential|service|unclassified|track|tertiary|secondary|primary|corridor)$"];
        (._;>;);out body;
        """
        try:
            async with httpx.AsyncClient(headers={"User-Agent":"BUGA29-Accessibility-Student-Project/0.3"}) as client:
                payload, _ = await query_overpass(client, query, servers=configured_servers())
        except (OverpassUnavailable, ValueError):
            raise HTTPException(status_code=503, detail="Walking network unavailable")
        nodes, ways = [], []
        for item in payload["elements"]:
            if item.get("type") == "node" and valid_coords(item.get("lat"), item.get("lon")):
                nodes.append({"id":item["id"],"point":[item["lon"],item["lat"]],"tags":item.get("tags",{})})
            elif item.get("type") == "way" and len(item.get("nodes",[])) >= 2:
                ways.append({"id":item["id"],"nodes":item["nodes"],"tags":item.get("tags",{})})
        if not nodes or not ways:
            raise HTTPException(status_code=503, detail="Walking network unavailable")
        WALK_NETWORK = await asyncio.to_thread(local_terrain, {"nodes":nodes,"ways":ways,"source":"OpenStreetMap","updated_at":now_iso()}, ROOT / "data" / "terrain")
        WALK_NETWORK_AT = time.monotonic()
        return WALK_NETWORK


@app.get("/api/regions")
async def get_regions():
    return {"regions": {key: {**value} for key, value in PILOTS.items()},
            "default": "bacharach"}


@app.get("/api/health")
async def health(region: str = Query(default="bacharach")):
    if region not in PILOTS:
        raise HTTPException(status_code=422, detail="Unknown pilot region")
    # Configuration is intentionally reduced to booleans.
    return {
        "status": "ok",
        "pilot": PILOTS[region]["name"],
        "generated_at": now_iso(),
        "sources": {
            "osm": {"configured": True, **store.status.get(source_key("osm", region), {"status": "not_requested"})},
            "cloud": {"configured": bool(ACCESSIBILITY_TOKEN),
                      **store.status.get(source_key("cloud", region), {"status": "not_requested"})},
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


@app.get("/api/google-map/config")
def google_map_config():
    # A browser-visible, HTTP-referrer and API-restricted key, not a server secret.
    return JSONResponse({"enabled": bool(GOOGLE_MAPS_JS_API_KEY),
                         "browser_key": GOOGLE_MAPS_JS_API_KEY or None},
                        headers={"Cache-Control": "no-store"})


@app.get("/api/google-embed/config")
def google_embed_config():
    # The key used by Google Maps Embed is intentionally browser-visible.
    # Restrict it in Google Cloud to the Maps Embed API and approved referrers.
    return JSONResponse(
        {"enabled": bool(GOOGLE_MAPS_EMBED_API_KEY),
         "browser_key": GOOGLE_MAPS_EMBED_API_KEY or None},
        headers={"Cache-Control": "no-store"},
    )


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


def local_cad_allowed(request: Request):
    # Private survey material must stay on the local application.
    return (request.client is not None
            and request.client.host in {"127.0.0.1", "::1"}
            and request.url.hostname in {"localhost", "127.0.0.1", "::1", "[::1]"})


LOCAL_CAD_FILE = ROOT / "data" / "cad" / "rheinfels.geojson"
LOCAL_CAD_MAX_BYTES = 50 * 1024 * 1024


@app.get("/api/local-cad/rheinfels", include_in_schema=False)
def local_cad_survey(request: Request):
    # Fixed local file only: no arbitrary path, upload or public distribution.
    if not local_cad_allowed(request):
        raise HTTPException(403, "Local CAD material is available only on localhost")
    try:
        if not LOCAL_CAD_FILE.is_file():
            raise HTTPException(404, "Local CAD survey has not been converted")
        if LOCAL_CAD_FILE.stat().st_size > LOCAL_CAD_MAX_BYTES:
            raise HTTPException(413, "Local CAD survey exceeds the size limit")
    except OSError:
        raise HTTPException(404, "Local CAD survey is unavailable")
    return FileResponse(LOCAL_CAD_FILE, media_type="application/geo+json", headers={
        "Cache-Control": "no-store",
        "Cross-Origin-Resource-Policy": "same-origin",
        "X-Content-Type-Options": "nosniff",
    })


@app.get("/legacy", include_in_schema=False)
def legacy_map():
    # Old bookmarks lead to the current CAD-based map, never the PDF viewer.
    return RedirectResponse("/map")


REACT_DIST = ROOT / "frontend" / "dist"
if REACT_DIST.is_dir():
    app.mount("/react-ui", StaticFiles(directory=REACT_DIST, html=True), name="react-ui")


@app.get("/map", include_in_schema=False)
def geographical_map():
    if (REACT_DIST / "index.html").is_file():
        return FileResponse(REACT_DIST / "index.html")
    return HTMLResponse('<!doctype html><html lang="en"><title>BUGA29 setup</title><h1>Build the React frontend</h1><p>Run npm install and npm run build in frontend/, then restart FastAPI.</p></html>')


@app.get("/", include_in_schema=False)
def home():
    return geographical_map()

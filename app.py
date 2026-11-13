"""BUGA29 Accessibility Explorer.

Run with: python -m uvicorn app:app --reload
"""
import asyncio
import math
import os
import time
from datetime import datetime, timezone
from pathlib import Path

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import FileResponse

ROOT = Path(__file__).resolve().parent
load_dotenv(ROOT / ".env", override=True)

ACCESSIBILITY_TOKEN = os.getenv("ACCESSIBILITY_CLOUD_TOKEN", "").strip()
MAPILLARY_TOKEN = os.getenv("MAPILLARY_ACCESS_TOKEN", "").strip()

LAT = 50.057556
LON = 7.7705002
RADIUS = 1500
CACHE_SECONDS = 300
PLACE_CACHE = {"until": 0.0, "data": None}
PHOTO_CACHE = {}

app = FastAPI(title="BUGA29 Accessibility Explorer")


def rating(value):
    if value is True or str(value).lower() in ("yes", "designated", "true"):
        return "yes"
    if str(value).lower() in ("limited", "partial", "partially"):
        return "limited"
    if value is False or str(value).lower() in ("no", "false"):
        return "no"
    return "unknown"


def label(value, fallback="Unknown"):
    if isinstance(value, str):
        return value.strip() or fallback
    if isinstance(value, dict):
        for language in ("en", "de"):
            if isinstance(value.get(language), str) and value[language].strip():
                return value[language].strip()
    return fallback


def distance_metres(lat1, lon1, lat2, lon2):
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = p2 - p1
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 6371000 * 2 * math.atan2(math.sqrt(a), math.sqrt(max(0, 1 - a)))


async def fetch_osm(client):
    query = f"""
    [out:json][timeout:25];
    (
      nwr(around:{RADIUS},{LAT},{LON})["amenity"~"^(restaurant|cafe|toilets|parking|bench|drinking_water)$"];
      nwr(around:{RADIUS},{LAT},{LON})["leisure"~"^(park|playground)$"];
      nwr(around:{RADIUS},{LAT},{LON})["railway"="station"];
      nwr(around:{RADIUS},{LAT},{LON})["tourism"~"^(information|museum|attraction)$"];
    );
    out center;
    """
    response = await client.post(
        "https://overpass-api.de/api/interpreter", data={"data": query}
    )
    response.raise_for_status()
    places = []
    for item in response.json().get("elements", []):
        tags = item.get("tags") or {}
        point = item if item.get("type") == "node" else (item.get("center") or {})
        if not isinstance(point.get("lat"), (int, float)) or not isinstance(point.get("lon"), (int, float)):
            continue
        kind = next((tags[k] for k in ("amenity", "leisure", "railway", "tourism") if tags.get(k)), "other")
        osm_type, osm_id = item.get("type"), item.get("id")
        places.append({
            "id": f"osm:{osm_type}/{osm_id}",
            "name": label(tags.get("name"), kind.replace("_", " ").title()),
            "lat": point["lat"], "lon": point["lon"], "category": kind,
            "wheelchair": rating(tags.get("wheelchair")),
            "source": "osm", "provider": "OpenStreetMap", "license": "ODbL",
            "url": f"https://www.openstreetmap.org/{osm_type}/{osm_id}",
        })
    return places


async def fetch_accessibility_cloud(client):
    if not ACCESSIBILITY_TOKEN:
        return []
    response = await client.get(
        "https://accessibility-cloud-v2.freetls.fastly.net/place-infos.json",
        params={
            "appToken": ACCESSIBILITY_TOKEN, "latitude": LAT, "longitude": LON,
            "accuracy": RADIUS, "limit": 1000,
            "includePlacesWithoutAccessibility": 1,
            "includeRelated": "source,source.license",
        },
    )
    response.raise_for_status()
    payload = response.json()
    related = payload.get("related") or {}
    sources = related.get("sources") or {}
    licenses = related.get("licenses") or {}
    places = []
    for feature in payload.get("features") or []:
        geometry = feature.get("geometry") or {}
        if geometry.get("type") != "Point":
            continue
        coords = geometry.get("coordinates") or []
        if len(coords) < 2 or not all(isinstance(c, (float, int)) for c in coords[:2]):
            continue
        props = feature.get("properties") or {}
        cloud_id = props.get("_id") or feature.get("id")
        if not cloud_id:
            continue
        src = sources.get(props.get("sourceId")) or {}
        lic = licenses.get(src.get("licenseId")) or {}
        accessibility = props.get("accessibility") or {}
        wheelchair = (accessibility.get("accessibleWith") or {}).get("wheelchair")
        category = label(props.get("category"), "other")
        places.append({
            "id": f"cloud:{cloud_id}",
            "name": label(props.get("name"), category.replace("_", " ").title()),
            "lat": coords[1], "lon": coords[0], "category": category,
            "wheelchair": rating(wheelchair), "source": "cloud",
            "provider": label(src.get("name"), "accessibility.cloud data provider"),
            "license": label(lic.get("name"), "Check source licence"),
            "url": None,
        })
    return places


@app.get("/api/places")
async def get_places():
    if PLACE_CACHE["data"] is not None and time.monotonic() < PLACE_CACHE["until"]:
        return PLACE_CACHE["data"]
    async with httpx.AsyncClient(timeout=40, headers={"User-Agent": "BUGA29-Student-Prototype/0.2"}) as client:
        results = await asyncio.gather(
            fetch_osm(client), fetch_accessibility_cloud(client), return_exceptions=True
        )
    places, warnings, statuses = [], [], {}
    for source, result in zip(("osm", "cloud"), results):
        if isinstance(result, BaseException):
            statuses[source] = "error"
            detail = f"HTTP {result.response.status_code}" if isinstance(result, httpx.HTTPStatusError) else type(result).__name__
            warnings.append(f"{source}: {detail}")
        else:
            statuses[source] = "ok"
            places.extend(result)
    if not ACCESSIBILITY_TOKEN:
        statuses["cloud"] = "token_missing"
        warnings.append("Add ACCESSIBILITY_CLOUD_TOKEN to .env")
    if sum(p["source"] == "cloud" for p in places) >= 1000:
        warnings.append("accessibility.cloud results reach the first-page limit")
    result = {"places": places, "source_status": statuses, "warnings": warnings}
    PLACE_CACHE["data"] = result
    PLACE_CACHE["until"] = time.monotonic() + (60 if "error" in statuses.values() else CACHE_SECONDS)
    return result


@app.get("/api/streetview")
async def get_streetview(
    lat: float = Query(ge=-90, le=90),
    lon: float = Query(ge=-180, le=180),
):
    """Find nearest Mapillary photo. Token stays on the server."""
    if distance_metres(lat, lon, LAT, LON) > 3500:
        raise HTTPException(400, "Location outside the Bacharach pilot area")
    if not MAPILLARY_TOKEN:
        return {"status": "token_missing", "message": "Add MAPILLARY_ACCESS_TOKEN to .env"}

    cache_key = (round(lat, 4), round(lon, 4))
    cached = PHOTO_CACHE.get(cache_key)
    if cached and time.monotonic() < cached[0]:
        return cached[1]

    search_radius = 160
    dlat = search_radius / 111320
    dlon = search_radius / (111320 * max(0.1, math.cos(math.radians(lat))))
    bbox = f"{lon - dlon:.7f},{lat - dlat:.7f},{lon + dlon:.7f},{lat + dlat:.7f}"
    try:
        async with httpx.AsyncClient(timeout=25) as client:
            response = await client.get(
                "https://graph.mapillary.com/images",
                params={
                    "access_token": MAPILLARY_TOKEN,
                    "fields": "id,computed_geometry,captured_at",
                    "bbox": bbox,
                    "limit": 200,
                },
            )
            response.raise_for_status()
            images = response.json().get("data") or []
    except httpx.HTTPStatusError as error:
        return {"status": "error", "message": f"Mapillary returned HTTP {error.response.status_code}"}
    except (httpx.RequestError, ValueError):
        return {"status": "error", "message": "Could not reach Mapillary"}

    nearest = None
    best_distance = float("inf")
    for image in images:
        coords = (image.get("computed_geometry") or {}).get("coordinates") or []
        if len(coords) < 2 or not all(isinstance(c, (int, float)) for c in coords[:2]):
            continue
        dist = distance_metres(lat, lon, coords[1], coords[0])
        if dist < best_distance:
            nearest, best_distance = image, dist

    if nearest is None or best_distance > search_radius:
        result = {"status": "not_found", "message": "No nearby Mapillary image found"}
    else:
        image_id = str(nearest["id"])
        taken = nearest.get("captured_at")
        captured = None
        if isinstance(taken, (int, float)):
            captured = datetime.fromtimestamp(taken / 1000, tz=timezone.utc).date().isoformat()
        result = {
            "status": "ok", "image_id": image_id,
            "distance_m": round(best_distance), "captured_at": captured,
            "embed_url": f"https://www.mapillary.com/embed?image_key={image_id}&style=photo",
            "view_url": f"https://www.mapillary.com/app/?pKey={image_id}",
        }
    PHOTO_CACHE[cache_key] = (time.monotonic() + CACHE_SECONDS, result)
    return result


@app.get("/", include_in_schema=False)
def home():
    return FileResponse(ROOT / "static" / "index.html")

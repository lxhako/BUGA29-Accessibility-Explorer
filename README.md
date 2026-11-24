# BUGA29 Accessibility Explorer

Interactive multilingual 2D/3D accessibility web application for Bacharach, the BUGA 2029 pilot area. University project at Frankfurt University of Applied Sciences.

## Current features

- MapLibre 2D and 3D map with OpenStreetMap / OpenFreeMap vector tiles.
- Region selector for Bacharach and St. Goar / Burg Rheinfels with independent provider retrieval and caches.
- Architecture plan preview for Burg Rheinfels with source-labelled draft entries and no invented coordinates or accessibility claims. See `docs/RHEINFELS_DESIGN_PREVIEW.md`.
- Browser-only Rheinfels Plan Studio: load your own PDF or image without sending it to the server, align the drawing with three or more matching map landmarks, preview a translucent image overlay and trace explicitly unverified draft points or paths. Export drafts to GeoJSON or a local calibration project. PDF.js is fetched on demand from a pinned CDN; images remain on your device. No source PDF is included in this repository.
- OSM Overpass locations and accessibility.cloud (Wheelmap ecosystem) records.
- Automatic switching to a backup public Overpass server after timeouts, rate limits or invalid responses.
- Mapillary nearby street photographs.
- Persistent SQLite caching per provider with retries and stale fallback.
- Fast initial data loading: cached locations display immediately while expired data refreshes in the background. A first uncached load still depends on external provider speed.
- English is the default language on each new page load. Language changes apply to the current page only.
- Branded SVG favicon served at `/favicon.ico`.
- Data source diagnostics without exposing tokens.
- Conservative duplicate detection with original records and conflicts preserved.
- Search, category and accessibility filters in English, German, Greek, Albanian, Italian, Spanish and French with a flag-and-name selector.
- Translated common place categories and data-source statuses in all seven languages.
- Modern map-first interface with restrained liquid-glass controls, native clustered map markers, a map legend and a dedicated place-details tab.
- Search, category shortcuts and source filters with incremental place results.
- Exact category-matched quick filters, with unrelated basemap points of interest hidden when filtering.
- Broader OpenStreetMap food, grocery, public transport and hospitality coverage.
- More detailed place records where OSM data exists: address, opening hours, cuisine, website, phone and wheelchair toilet information.
- Responsive layout with keyboard-accessible place result list and reduced-motion support.
- Opt-in location discovery with radius-based nearest-first results, user location and GPS accuracy visualization; no server-side location tracking.
- Mock location testing from Bacharach center, a mapped station, bench or castle, custom coordinates or a map click. Simulation is labelled and works without GPS or travelling to Bacharach.
- High-contrast and larger-text display options, preserved locally.
- Evidence update dates where provided, including source-level dates for conflicting records.
- Containerized deployment using Docker Compose with non-root execution, read-only filesystem and health checks.


## Installation (Windows PowerShell)

    git clone https://github.com/lxhako/BUGA29-Accessibility-Explorer.git
    cd BUGA29-Accessibility-Explorer
    python -m venv .venv
    .\.venv\Scripts\Activate.ps1
    python -m pip install -r requirements.txt
    Copy-Item .env.example .env

Edit the new .env file and insert your own values:

    ACCESSIBILITY_CLOUD_TOKEN=your_accessibility_cloud_token
    MAPILLARY_ACCESS_TOKEN=your_mapillary_access_token

Never push .env to GitHub. Start the server:

    python -m uvicorn app:app --reload

Open http://localhost:8000. For diagnostics visit http://localhost:8000/api/health.

Public Overpass endpoints are shared and may be slow or unavailable. The backend tries the next configured server only on failure and observes per-server cooldowns. If all fail, previously cached data is shown when available. The map and OSM layer do not require a token. Mapillary and accessibility.cloud data need their respective tokens. If a source fails, the app may show older cached data with a stale label.

## Docker deployment

For local Docker testing, create your private `.env` from `.env.example` and run:

    docker compose up --build -d

Open http://localhost:8000. The Compose configuration binds only to localhost. Full deployment instructions and production considerations are in `docs/DEPLOYMENT.md`.

## Testing

    python -m unittest discover -s tests -v

Tests use mock HTTP responses and require no tokens or live network. GitHub Actions also runs tests on pull requests.

Manual browser testing is documented in docs/SMOKE_TEST.md and still needs to be performed on actual devices.

## Main files

- app.py: FastAPI endpoints and provider requests.
- overpass.py: public Overpass failover and per-server cooldown.
- phase1.py: resilient cache, normalization and duplicate matching.
- static/index.html: 3D map, search and multilingual UI.
- tests/test_phase1.py: automated baseline tests.
- docs/API_CONTRACTS.md: API format, attribution and duplicate matching.
- docs/ACCESSIBILITY_REQUIREMENTS.md: accessibility and reliability checklist.
- docs/DATA_MODEL.md: database design for the next stages.
- docs/USABILITY_STUDY.md: proposed evaluation protocol.
- docs/SMOKE_TEST.md: manual test checklist.
- .env.example: configuration template only.

## Optional configuration

| Variable | Default | Use |
| --- | --- | --- |
| ACCESSIBILITY_CLOUD_TOKEN | empty | Accessibility dataset token |
| MAPILLARY_ACCESS_TOKEN | empty | Street imagery token |
| BUGA_OVERPASS_URL | https://overpass-api.de/api/interpreter | Primary Overpass endpoint |
| BUGA_OVERPASS_URLS | empty | Optional ordered comma-separated Overpass URLs |
| BUGA_OVERPASS_TIMEOUT | 18 | Timeout seconds per Overpass server |
| BUGA_OVERPASS_COOLDOWN | 45 | Default cooldown in seconds for failed servers |
| BUGA_API_TIMEOUT | 25 | Request timeout seconds |
| BUGA_API_RETRIES | 3 | Retry attempts |
| BUGA_CACHE_SECONDS | 900 | Fresh cache lifetime |
| BUGA_STALE_SECONDS | 604800 | Maximum stale fallback age |
| BUGA_CACHE_DB | data/places.sqlite3 | SQLite cache file |

## Known limitations

Data comes from external providers. A wheelchair accessibility rating is not proof of safe access. Unknown locations must remain unknown. Conflicting source ratings are shown as uncertain. Nearby images may be historical. Matching duplicate places is intentionally cautious. The accessibility.cloud query only fetches its first page (up to 1,000 places). The pilot does not describe future BUGA 2029 construction as already accessible.

## Attribution

OpenStreetMap contributors (ODbL), OpenFreeMap, relevant accessibility.cloud data providers and Mapillary contributors. Respect each provider's data and image licence before redistributing.

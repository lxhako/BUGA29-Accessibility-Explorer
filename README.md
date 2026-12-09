## React redesign (experimental branch)

Install Node.js 22 LTS, then run `npm install` and `npm run build` in `frontend/`. Start FastAPI from the root with `python -m uvicorn app:app --reload`. The built React UI opens at `/`; `/legacy` preserves the previous fully featured interface. The existing private `data/castle_plan` bundle is reused. For hot reload run `npm run dev` in frontend and open http://localhost:5173/react-ui/ while FastAPI runs on port 8000. This migration includes the map, architectural vector layers, audit areas, community search and source details. Embedded Google UI Kit, Mapillary imagery, reference raster, clustering and complete translations are not yet migrated; use `/legacy` for those. No public deployment of private plans is authorized.

# BUGA29 Accessibility Explorer

Interactive multilingual 2D/3D accessibility web application for Burg Rheinfels in St. Goar, the proposed BUGA 2029 research pilot. University project at Frankfurt University of Applied Sciences.

## Research focus (proposed)

Burg Rheinfels in St. Goar is the proposed primary research and evaluation pilot and default frontend location. Bacharach remains a secondary demonstration outside current evaluation. Existing API defaults remain backward compatible. Rheinfels provider searches and returned POIs are restricted to an approximate 300 m circle around 50.1543, 7.7046. Radius-specific cache keys prevent reuse of the former 1,700 m results. This is not a surveyed site boundary; surrounding-area mode remains future work. See [research direction and methodology](docs/RESEARCH_DIRECTION.md) for the proposed research question, stakeholder interviews, requirement traceability and backlog priorities. User research and field validation are pending.

## Unified architectural accessibility map (local research)

The geographical map is the main application at `/` and `/map`. With the existing local `data/castle_plan` bundle installed, it automatically overlays 9 traced red/blue path sections, 40 numbered annotations and 71 source-highlight outlines. Select an audit area, enable slope labels, inspect source evidence or show the architectural reference background in the same map. Community markers remain independently selectable. The registration is approximate and not field verified. See [unified map methodology and setup](docs/UNIFIED_RHEINFELS_MAP.md). The standalone `/castle-plan` viewer remains an optional research tool; no source drawings are committed. [Local plan import instructions](docs/LOCAL_CASTLE_PLAN.md).

## Rheinfels accessibility audit

The supplied eight-page audit is represented by a source-labelled text catalog at `/api/rheinfels-audit`. The sidebar supports area and evidence-type filters, and shows counts of sourced POI ratings separately from plan findings. The optional dashed 300 m circle is an approximate research boundary, not castle geometry. Original drawings are not distributed. Audit content is in the source language (English); the existing map remains multilingual. The separate unified local map can display approximate draft positions; no plan features are field verified. The 6% threshold is the audit authors' stated criterion, not a compliance determination.

## Current features

- MapLibre 2D and 3D map with OpenStreetMap / OpenFreeMap vector tiles.
- Region selector for Bacharach and St. Goar / Burg Rheinfels with independent provider retrieval and caches.
- Architecture plan preview for Burg Rheinfels with source-labelled draft entries and no invented coordinates or accessibility claims. See `docs/RHEINFELS_DESIGN_PREVIEW.md`.
- Google satellite and Google Street View external links require no key. Optional **Featured views** embed shows interactive Google satellite/360° Street View directly inside the app for up to six curated points per pilot after configuring an API-restricted, HTTP-referrer-restricted Maps Embed browser key. Embeds are loaded only on demand. See `docs/GOOGLE_MAPS_EMBED.md`.
- **Place details uses Google 360° Street View as its main imagery button**, with Google satellite alongside it. Mapillary is an explicitly selected alternative. Google embeds load only on a click and still require a Maps Embed API browser key with website and API restrictions. External Google links remain available without a key.
- Rheinfels architecture-plan catalog remains separate from verified location markers. The experimental PDF upload and GIS tracing workbench have been removed from the interface.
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

## Google accessibility information

The **Place details** panel optionally shows a Google Places UI Kit card for named places. Click **Check Google accessibility**, then select the corresponding Google business. Google's own Place Details component shows whatever accessibility features the listing provides, without modifying our OpenStreetMap or accessibility.cloud data or the MapLibre wheelchair filter.

This is a separate Google Cloud service from Maps Embed API. Enable **Places UI Kit API** and set a referrer- and API-restricted browser key in the ignored `.env` file as `GOOGLE_PLACES_UI_KIT_API_KEY`. The user must explicitly request and select a listing, and availability depends on Google's data. Read `docs/GOOGLE_PLACES_ACCESSIBILITY.md`.

## External imagery

Use the **Imagery** menu above the map to open Google satellite imagery or Street View at the displayed map centre. In **Place details**, links open Google imagery at the selected place. This is user-initiated, external navigation. Google content is never displayed as part of the MapLibre base map, downloaded to our server or saved to the OSM dataset.

Google might not have a panorama within Burg Rheinfels, and the nearest panorama can show an adjacent road rather than the castle interior. Google imagery cannot independently establish wheelchair accessibility. Mapillary remains an optional source of street-level images when its configured token and coverage are available.

To show Google satellite and 360-degree Street View **inside** the app at selected locations, create a Maps Embed API browser key in Google Cloud, enable billing and add `GOOGLE_MAPS_EMBED_API_KEY` to `.env`. The Maps Embed API has unlimited no-charge requests. See `docs/GOOGLE_MAPS_EMBED.md` for safe website and API restrictions. Without a key, the existing external Google Maps links remain available.

The previous local PDF Plan Studio has been removed. If you stored unsaved draft work in your browser using the old workbench, those values are not displayed by the new interface. Export any needed work using an earlier version before updating.

## Known limitations

Data comes from external providers. A wheelchair accessibility rating is not proof of safe access. Unknown locations must remain unknown. Conflicting source ratings are shown as uncertain. Nearby images may be historical. Matching duplicate places is intentionally cautious. The accessibility.cloud query only fetches its first page (up to 1,000 places). The pilot does not describe future BUGA 2029 construction as already accessible.

## Attribution

OpenStreetMap contributors (ODbL), OpenFreeMap, relevant accessibility.cloud data providers and Mapillary contributors. Respect each provider's data and image licence before redistributing.

## Local Rheinfels CAD survey

On the React interface, choose St. Goar / Burg Rheinfels and Map layers, then Local CAD survey. The optional converter creates a local GeoJSON from an authorized DWG/DXF. The survey is independent from the architectural audit and community ratings. See [CAD import instructions](docs/RHEINFELS_CAD_IMPORT.md).

The React map automatically loads `data/cad/rheinfels.geojson` when available on localhost; no file chooser is required. Manual selection and reload controls remain available. Private CAD data is not committed.

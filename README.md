# BUGA29 Accessibility Explorer

University research project at Frankfurt University of Applied Sciences. The React/TypeScript frontend uses MapLibre and FastAPI to explore Burg Rheinfels in St. Goar, with Bacharach as a secondary demonstration.

## Current map

- The authorized local DWG survey, converted to GeoJSON, is the primary site geometry. It loads automatically from data/cad/rheinfels.geojson on localhost.
- CAD visibility, layer selection, reload, manual file selection and zoom controls.
- 2D and 3D basemap modes, with the CAD overlay remaining two-dimensional.
- Community accessibility information from OpenStreetMap and accessibility.cloud, independent of CAD geometry.
- Place search, rating/category/provider filters, nearby search, source details and external Google Maps / Street View links.
- Seven language choices for core navigation and CAD controls, plus high contrast and larger text controls.
- The previous PDF/audit previews, numbered annotations, traced routes, original drawing viewer and related API routes are retired. They are not used in the map. Legacy bookmarks redirect to the React map.

CAD geometry is unverified for accessibility and must not be used as a safe route or as proof of compliance. The 300 m research boundary is approximate.

## Installation (Windows PowerShell)

    git clone --branch react-typescript-redesign https://github.com/lxhako/BUGA29-Accessibility-Explorer.git
    cd BUGA29-Accessibility-Explorer
    python -m venv .venv
    .\.venv\Scripts\Activate.ps1
    python -m pip install -r requirements.txt
    Copy-Item .env.example .env
    cd frontend
    npm install
    npm run build
    cd ..
    python -m uvicorn app:app --reload --host 127.0.0.1 --port 8000

Use Node.js 22 LTS or a compatible version. Open http://localhost:8000. Build the React frontend before starting the server; restart FastAPI after the first build. For frontend development run npm run dev in frontend while FastAPI runs on port 8000.

## Local CAD survey

See [CAD import instructions](docs/RHEINFELS_CAD_IMPORT.md) for installing the optional CAD dependencies, ODA File Converter, inspecting layers and conversion with a confirmed source CRS. If you have already converted the survey, leave data/cad/rheinfels.geojson in place. No file chooser or new conversion is needed. The data directory and original DWG are ignored by Git. Do not publish private geometry or screenshots without authorization. The private CAD endpoint is loopback-only; do not expose it through a public reverse proxy.

## Community data and deployment

Set ACCESSIBILITY_CLOUD_TOKEN and MAPILLARY_ACCESS_TOKEN in the private .env if needed by the backend. OSM works without a token. The current React frontend does not expose every old legacy-only control (such as embedded Google UI Kit and Mapillary images); backend provider APIs are retained. The legacy HTML source is not served. See [deployment](docs/DEPLOYMENT.md), [API contracts](docs/API_CONTRACTS.md) and [accessibility requirements](docs/ACCESSIBILITY_REQUIREMENTS.md). Run docker compose up --build -d for local container testing; the local CAD guard may require running directly on the host.

## Tests

    python -m unittest discover -s tests -v
    cd frontend
    npm run build

Install requirements-cad.txt to enable optional CAD conversion tests. Automated checks are not a substitute for field verification, surveyed control-point checks or usability testing.

## Attribution

OpenStreetMap contributors (ODbL), OpenFreeMap and relevant accessibility.cloud data providers. Respect the survey rights holder's permission and source licences.

The CAD sidebar now offers independent colour-coded infrastructure filters, feature inspection and advanced import settings. The expanded converter can retain raw CAD Z and annotation evidence; see the CAD import guide for the optional re-export. Existing GeoJSON remains supported.

CAD display presets (Accessibility, Infrastructure and Technical survey) control presentation without changing the source survey. The default hides technical annotation points and hidden edges; zoom-sensitive detail, a floating legend and searchable CAD inspection keep the map readable. The experimental CAD tests run with `npm run test:cad` from frontend (Node 22).

## Optional Google satellite comparison

Use Google satellite on the map toolbar to open an official Google Maps JavaScript API hybrid basemap with the same independent CAD overlay. The app preserves center and zoom on provider switch and does not change survey coordinates. Google loads only after confirmation and only with a configured browser key. Enable Maps JavaScript API and billing in your Google Cloud project, create an HTTP-referrer/API-restricted browser key, and set `GOOGLE_MAPS_JS_API_KEY` in the private `.env`; restart FastAPI. The Embed-only key is not sufficient. Google charges may apply. The street map remains the default. Do not expose private CAD material without permission; Google imagery is visual context, not a surveyed control point or a data source for deriving geometry. No Google Places records are merged, cached or used to assign accessibility ratings. Check applicable Google Maps terms and attribution requirements before deployment. The Google map is 2D; 3D and the research boundary remain on the street map. Install frontend dependencies again after pulling this update.

Visitor mode groups nearby stairs, entrance, signage and facility geometry into 8 m display-grid markers (not verified physical objects). Original strokes remain inspectable; switch to infrastructure or technical mode, or disable markers. Survey opacity, line thickness and subtle structural context are configurable. The distance tool measures straight horizontal segments on either map, not routes. Feature details include raw endpoint Z differences where available and nearby independent community places within 50 m, not confirmed Google Places matches. Google Maps and Street View links open on demand. No new Google Places queries are made. Survey-based 3D reconstruction, validated slope and clearance analysis and accessible routing remain future work.

## Rheinfels visitor interface
The active frontend is Rheinfels-only. Visitor mode provides icon-based category controls and a keyboard-operable list of displayed marker groups; Research mode keeps the full technical survey controls. Marker grouping varies with zoom and is a display approximation, not physical object identification. Seven languages are supported for main interface labels; external provider records, raw CAD and some technical diagnostics remain in their original language. Historical backend pilot support is retained for compatibility. Final accessibility milestone: optional user-controlled text-to-speech narrator, language/voice availability detection, pause/stop, screen-reader and keyboard testing with blind users. Narration is not yet implemented.

## Visitor evidence and experimental analysis
On-demand Street View uses the existing Maps JavaScript browser key and searches within 50 m; imagery is not an access assessment. Google Places UI Kit renders separately attributed search results and selected accessibility details. Visitors select results themselves; nothing is merged into survey or community ratings. Both features may incur Google charges and require valid API restrictions. No Google queries run automatically. Experimental raw gradient is endpoint Z difference divided by horizontal CAD line length, not a measured path grade; no threshold or route accessibility claim is made. Research shows raw Z range and elevation annotation counts. Community parking/toilet/bus-stop icons and seven-language common category labels are included. Survey reconstruction, entrance measurement interpretation, accessible routing and narrator remain outstanding.

## Survey 3D wireframe
CAD 3D opens an independent local orthographic wireframe using complete per-vertex raw Z arrays already exported by the converter. The viewer supports pointer rotation, keyboard-operable rotation/tilt/zoom sliders, fullscreen, category filters, height colouring and selection highlighting. Features without complete Z, annotation anchors and all-zero placeholder heights are omitted. No invented wall extrusion, terrain interpolation or assumed elevations are used. The original map 3D remains a separate basemap view. Research details show an elevation profile for eligible individual lines; visitor details hide raw technical fields. The wireframe is an experimental visualization, not a watertight mesh, surveyed terrain surface or navigation model. Vertical datum and survey interpretation remain unverified. Narration remains a final milestone.

### Annotation height point cloud
The local survey diagnostic found zero nonzero geometric Z coordinates but 2,449 annotations with prefixes T-Pt, Rail-Pt, G-Pt, O-Pt, Pt-Unterirdisch and Pt. CAD 3D now displays strictly parsed numeric annotation values at their text insertion positions as a separate experimental point cloud. Candidate ground, stairs, railings and openings are enabled by default; underground and unspecified points can be enabled separately. A muted 2D reference plane is optional and is not a reconstructed surface. Text positions, units, prefix semantics and vertical datum need surveyor confirmation. No terrain interpolation, clearance inference or accessibility rating is performed. The original GeoJSON is unchanged.

## Wheelchair-first visitor inspection
Wheelchair mode is on by default. Clicking a blank map position or a feature opens local evidence, with a selected-position marker on both basemaps. Stair geometry within 2 m or a selected stair gives a barrier indication (not a verified inaccessible route); stairs within 8 m and kerbs within 5 m trigger caution. Distances use nearest line segments, excluding hidden edges and annotations. Candidate ground annotations within 12 m may yield a local height-variation screening ratio for pairs 3–12 m apart passing within 2 m of the selection; this is explicitly NOT a walking gradient and may cross walls or levels. A ratio above 6% triggers caution, not a compliance assessment. Nearby community reports are separate and never transferred to the clicked location. Missing evidence never implies accessibility. CAD 3D is now a research-only control. All calculations are local and do not add API calls. No safe route, ramp, clearance or surface suitability is inferred.

## Multi-profile accessibility preferences
Visitors can combine wheelchair, limited mobility, blindness, low vision, hearing, cognitive and sensory profiles. The settings panel offers text size, high contrast, simple summaries, larger map icons, reduced motion, list-only browsing and optional device speech. Preferences are stored locally; speech is intentionally not persisted or auto-enabled across sessions. Speech requires an installed matching-language voice and is not a navigation system. Nearby reported facilities and railing geometry are displayed with straight-line distances. Hearing loops, sign-language services, tactile guidance and quiet areas remain explicitly unconfirmed. This is an initial accessibility interface, not WCAG certification; keyboard, screen-reader and browser-specific speech testing remain necessary.

## Responsive visitor application shell
All seven profiles are direct, multi-select icon buttons in the shared visitor toolbar. A desktop Phone view toggle uses the same React components and mobile layout as a narrow browser; it is not a native app or device emulator. Mobile navigation provides map-only, infrastructure, places, details and settings views, with a collapsible/expandable information sheet and automatic details opening on selection. Cognitive and sensory profiles automatically apply simple summaries and reduced UI motion respectively; other display and speech choices remain independently adjustable. The app retains the underlying evidence model and does not infer physical accessibility for hearing or sensory profiles. Mobile browser/device and assistive-technology verification is still required.

## Simplified web visitor experience
The explicit desktop/phone preview switch and mobile navigation mode have been removed. The web interface remains automatically responsive for narrow browser windows. All seven profiles remain directly selectable. Frequently used display preferences are exposed in the header, with one settings panel for remaining controls. Explore has unified search across reported community places and survey infrastructure, quick category filters and reversible reset. Survey search uses fixed-scale grouping independent of map zoom. Advanced map controls, provider filters and technical measurement evidence are collapsed. Selected details start with warnings, a read-aloud action and essential proximity information. Research remains available via a secondary toggle. No verified accessible route is inferred. Native mobile application work is deferred.

## Destination-first public interface (12 December 2026)
The active React app offers destination search, an opt-in current location and a simple map plus destination details. Only grouped stairs, kerbs and entrance symbols and reported places are displayed. Raw architecture, research mode, CAD layers, 3D and measurement controls are no longer exposed. The previous research implementation remains in ResearchApp.tsx but is not routed. All seven languages and accessibility preferences remain accessible in settings. Reported wheelchair status and obstacle evidence are separate; conflicting reports remain unknown. Terrain shows nearby height variation only, not verified flat/uphill/downhill classifications. No safe route is inferred. Location is held in browser memory, not transmitted to the backend; distance is straight-line. Private local survey data and backend restrictions are unchanged. Google and research components remain in source, not exposed to visitors.

## Bottom sheet and local route planning
The visitor map uses a collapsible bottom panel. Select a destination, open Plan route, then select a mapped start, click the map or use the local GPS position. The backend fetches and caches a fixed-area OSM pedestrian network (1 km radius), with no user coordinates sent. The browser computes up to three distinct connected paths, respecting access and foot-direction tags. Mobility profiles exclude mapped steps and barriers; wheelchair additionally excludes known rough surfaces and grades above 6%. Visual and sensory preferences affect cost heuristics; cognitive mode ranks the found candidates by turns. Hearing does not have dedicated route data. OSM tags are incomplete; routes are not verified, endpoints may be snapped up to 25 m without a verified connector, and no safe step-free route is promised. The local CAD drawing is not a connected route graph. Numeric OSM incline tags support partial ascent/descent estimates only. No fabricated route is returned when topology is disconnected. OSM attribution applies.

## Remote route testing
Opening the route planner automatically loads the local pedestrian network and selects a connected mapped main entrance near Burg Rheinfels when available, otherwise a nearby mapped pedestrian start. This is explicitly labeled as a demo start, never live GPS. It can be reset after choosing a manual start. If the network is unavailable or no suitable mapped node exists, no location is fabricated; the visitor can retry or choose a start. Real local GPS remains optional; locations outside the local area do not change the map or show misleading destination distances. Entrance accessibility is not verified.

## Castle-only visitor map
The visitor app masks the map outside a fixed approximately 600 x 600 m rectangle around the pilot center, limits camera movement and excludes outside-area clicks, GPS positions, markers and routing nodes. This is an approximate visitor area, not an official castle property boundary. The research view is unaffected. The existing pedestrian network is fetched at startup and shared with the route planner. A connected mapped entrance (or nearby pedestrian node) is displayed as a distinct demo marker before opening the planner when no local GPS position is available. When the network is unavailable no demo position is invented. CAD openings use an arch icon and a possible-entrance label, not an elevator or a verified visitor entrance. Routes are still unverified; the masked map remains online and uses existing basemap tiles with attribution.

## Full-width visitor navigation
The bottom sheet uses the entire available viewport width with a responsive destination grid, distributed map legend and side-by-side detail cards where space permits. Unverified CAD door/opening groups are excluded from public destination results, the route-start dropdown, map symbols and legend. The original geometry remains available for evidence and research. The separate OSM-derived demo starting point remains visible and selectable, without treating arbitrary door/opening groups as entrances or elevators. Stairs and kerbs remain visible as obstacle information and searchable when needed.

## Wheelchair route diagnostics and conditional candidates
The route engine projects endpoints onto actual mapped pedestrian segments (maximum 25 m gap) and splits those segments while retaining original tags and direction restrictions. It does not jump past an excluded nearest segment or draw an invented connector. Wheelchair routing first seeks the original conservative paths. If none exists, it may display a clearly conditional candidate on mapped rough surfaces or unquantified uphill/downhill sections, with explicit warnings and no claim of accessibility. Known stairs, mapped barriers, wheelchair=no/limited, measured grades over 6%, bad or impassable smoothness, sand and mud remain excluded. Results distinguish an off-network endpoint, coincident endpoints, a walking route blocked by profile constraints and a disconnected graph. CAD stair/kerb selections are not offered as wheelchair/mobility destinations. Field validation and CAD-to-path integration are still needed.

## Local terrain and CAD route evidence
Download DGM1 GeoTIFF tiles covering Burg Rheinfels from https://geoshop.rlp.de/opendata-dgm1.html (or the official bulk download https://geoshop.rlp.de/files/anpassungen/hvd/index.html?config=./products/dgm1.json). Extract TIFF files directly into data/terrain/ (ignored by Git), then install python -m pip install -r requirements-terrain.txt and restart FastAPI. No network calls to Google or private survey upload. Source attribution: GeoBasis-DE / LVermGeoRP, DGM1, data modified, dl-de/by-2-0, www.lvermgeo.rlp.de; record the actual acquisition year from downloaded metadata before distributing derived results. The backend samples existing path segments at about 5 m intervals, excludes explicitly elevated/indoor/covered segments and reports estimated maximum bare-earth grade and coverage, not verified walking slope. Missing tiles or optional dependencies leave routing usable without estimates. CAD raw stairs/kerbs near routes and wall crossings add warnings and route-cost penalties; unconfirmed survey alignment/levels prevent hard exclusion based only on CAD. OSM known barriers remain excluded for mobility profiles. No new path topology is invented. Private CAD evidence stays in the browser. Restart backend after adding tiles to invalidate the existing network cache. Synthetic tests cover missing terrain and geometry; real site data and final 2029 infrastructure remain unverified.

## Partial approach routes
Selecting stairs or kerbs no longer disables the mobility planner. It searches for a reachable mapped node within 60 m of the selected destination, at least 5 m away and closer than the start. For an obstacle target, edges passing within 5 m of that point are excluded, and CAD stair/wall warnings are excluded from approach candidates. No stairs, explicit mobility barriers or known excluded gradients are relaxed. Partial routes end at an amber map marker and show the remaining straight-line distance, not a continuation or proof of destination access. The user can choose a new map destination or start without closing the planner; deliberate point picking bypasses nearby icon selection. Full routes are still unverified. Synthetic tests cover an approach ending before stairs and rejection of a surveyed wall warning.

## Segment-level wheelchair route assessment
If a complete mobility route is unavailable, the planner first diagnoses connected walking-route candidates. A blue prefix shows mapped distance before the first known mobility exclusion or unverified CAD/terrain warning. A stop marker identifies that boundary (possibly at the start); the red dashed remainder is walking context, not wheelchair directions or a claim that every later segment is inaccessible. The assessment reports the reason and both distances, including a zero-length prefix if the first segment is restricted. No maximum destination proximity is required for this diagnostic. If there is no connected walking route the existing reachable approach search remains a fallback. Missing tags and unverified endpoints remain uncertainty. The 6% threshold is a conservative profile rule, not certification. Tests use synthetic routes; no claim of actual castle accessibility is made.

## Visitor route presentation
Only the selected route is drawn. A solid blue line indicates the mapped prefix before the first identified stopping restriction, not verified accessibility. The first excluded edge is red when a recorded restriction is present or amber for an unresolved CAD/terrain warning; the rest of the walking route is neutral grey dashed context and is not wheelchair navigation. A white casing and enlarged stopping marker improve contrast, and a map legend and summary show the reason and distance. Other candidates remain selectable in the bottom panel. Detailed evidence is collapsed by default, with all seven languages, audio and accessibility preferences retained. No routing safety rules or data sources changed.

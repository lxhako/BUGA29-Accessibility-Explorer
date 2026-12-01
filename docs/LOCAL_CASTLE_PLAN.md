# Local architectural viewer: Burg Rheinfels

This is a research prototype for the supplied private academic drawings. Do not publish the source images, generated bundle or draft registration without permission. The archive is not stored in Git. The local generated directory `data/castle_plan` is ignored and excluded from Docker builds. Source plans are served only for localhost requests; do not expose the development server through a proxy or tunnel.

## Import from the original archive (Windows PowerShell)

Run from the repository root with the virtual environment active.

    python -m pip install -r requirements.txt
    python -m pip install -r requirements-plan.txt
    python import_castle_plans.py "C:\path\to\WhatsApp Unknown 2026-12-01 at 18.18.50.zip"
    python -m uvicorn app:app --reload

Alternatively, extract the prepared local bundle directly into `data/castle_plan`, with manifest.json and the PNG files at that directory level. The optional importer dependency is not needed for a prebuilt bundle.

Open http://localhost:8000. The unified geographical map opens first and automatically loads the local audit overlays when the matching bundle is installed. The standalone viewer at /castle-plan is an optional research and calibration tool. See [unified map](UNIFIED_RHEINFELS_MAP.md).

## What was extracted

The supplied archive contains ten PDFs, 17 pages total. The eight audit sheets have 40 numbered markers (12 overview labels plus 27 detailed barriers and one numbered detailed candidate route) and 71 translucent vector highlights extracted in PDF drawing coordinates. The other nine pages are displayed as reference drawings. The original base images also contain painted red and blue routes; these raster paths are not independently vectorized. Overlay toggles hide extracted vector annotations and markers only. Turning off the original drawing hides its raster paths.

Selecting a numbered marker or its keyboard-accessible record shows the actual legend text and PDF page. Blue means the authors' candidate barrier-free route, red means a potential barrier, and neither is field verified. The authors' 6% threshold is not a compliance determination. Do not conflate audit annotations with the separate community POI ratings.

## Experimental geographic alignment (optional, not precomputed)

On the overview sheet open Research tools: experimental map alignment. In a separate /map?research=1 tab use Pick coordinates and click a known physical landmark. For each of three well-separated, non-collinear control points, select the same landmark on the drawing and enter its latitude and longitude. Repeat with a fourth independent check point. Do not use proposed features or guessed geographic positions.

The affine registration computes the fourth-point error in metres. Only a result of 10 m or less can open the draft map preview. This is a conservative prototype display threshold, not proof of surveying accuracy; one check point does not establish accuracy across the whole site. The preview stores data in the current browser session only, marks the image and labels as unverified, and separates community POIs while enabled. Toggle Draft plan off to return to the normal map. No draft is used for navigation or routing.

The inspected PDFs had no confirmed page-level geographic viewport or measurement metadata. The default unified map now has a separately documented approximate screenshot-based registration. Its control positions are visual estimates, not surveyed coordinates. The next step is obtaining surveyed reference points or authorized CAD/GIS and independent field validation.

## Tests

    python -m unittest discover -s tests -v

The regression suite checks local-only serving, route fallback, JavaScript syntax and synthetic affine-registration behavior. Actual document extraction was checked using the supplied archive outside Git. Live browser evaluation, source reuse permission, final geographic alignment and target-audience interviews are still pending.

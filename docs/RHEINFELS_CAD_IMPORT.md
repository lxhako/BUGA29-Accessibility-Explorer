# Local Rheinfels CAD import

The survey drawing supplied to the project has an AC1032 (AutoCAD 2018 format) header. The filename indicates UTM zone 32, but the geodetic datum, units, layer contents and control-point alignment have not been independently confirmed. This survey replaces the retired PDF-based architectural previews in the active app. No raw or derived survey geometry is included in Git.

## Windows workflow

1. Obtain permission for the local use of the survey and confirm its source CRS and units with the surveyor. ETRS89 / UTM zone 32N (EPSG:25832) is a candidate, not an established fact.
2. Install ODA File Converter from https://www.opendesign.com/guestfiles/oda_file_converter for direct DWG reading, or use an authorized DXF export. Install the optional Python requirements in the existing project environment.
3. Put your authorized drawing in the ignored data/cad directory. For example, rename your local copy to rheinfels.dwg.

    python -m pip install -r requirements-cad.txt
    python tools/rheinfels_cad.py data/cad/rheinfels.dwg --inspect

Review the reported units and layer names. If, and only if, the surveyor confirms EPSG:25832 with metre coordinates, run:

    python tools/rheinfels_cad.py data/cad/rheinfels.dwg --source-crs EPSG:25832 --output data/cad/rheinfels.geojson

You can repeat --layer "exact layer name" to reduce the overlay size. For an authorized DXF export use the same commands with the .dxf path; ODA is not required for DXF. See https://ezdxf.readthedocs.io/en/stable/addons/odafc.html for ODA executable configuration if not detected.

4. Build the React frontend with npm install and npm run build from frontend/, then start the app from the repository root using python -m uvicorn app:app --reload. The React app automatically requests the fixed local file `data/cad/rheinfels.geojson` from FastAPI and shows it in St. Goar / Burg Rheinfels. Under Map layers, Local CAD survey, use Zoom to survey, toggle visibility, filter layers or clear the overlay. Reload local survey restores the converted file without refreshing the page. Manual file selection remains available and reads a file only in the browser. The automatic endpoint requires loopback client and localhost host, has no public file listing, does not cache the response and is limited to 50 MiB. Run the server bound to 127.0.0.1 and do not proxy this private route publicly. Clearing removes the overlay from the current page, not the file on disk.
5. Compare against multiple surveyed control points. Check skipped geometry counts and layer names. Regional bounds only reject gross coordinate errors; they do not prove accurate georeferencing. Reimport using the correct confirmed CRS if alignment is wrong.

## Scope and limits

- Supported: points and common line/curve entities (including recursively expanded block geometry). Curves are flattened with 0.1 metre tolerance; output is two-dimensional longitude/latitude.
- Hatches, text, dimensions, external references, surfaces and meshes are not guaranteed to appear. Block layer 0 semantics and CAD visibility/style may not be retained. Unsupported or failed entities are counted. The converter does not derive building polygons, path widths, slopes, stairs or routes. No verified accessibility claims.
- The overlay is limited to 100,000 features, 500,000 vertices and 50 MiB. Select smaller groups of layers if needed. No automatic CRS guessing.
- Geometry is visually distinct from accessibility-rated POIs. Existing community POI search, provider filters and external imagery links remain independent of CAD.
- No DWG/DXF/GeoJSON is committed. Do not publish geometry or screenshots without appropriate rights-holder permission. Keep the application local when reviewing private source data.
- Real-file conversion, visual alignment, keyboard and mobile operation require local testing with the authorized survey. Synthetic fixtures cover basic conversion and validation only.

## Tests

    python -m pip install -r requirements-cad.txt
    python -m unittest discover -s tests -v
    cd frontend
    npm run build


## Expanded infrastructure import

The existing export still loads unchanged. To add more 3D-layer linework and measurement annotations, use the accessibility profile. The CRS below is only a candidate for local testing until confirmed with the surveyor.

    python tools/rheinfels_cad.py data/cad/rheinfels.dwg --source-crs EPSG:25832 --profile accessibility --annotations --tolerance 0.5 --output data/cad/rheinfels.geojson

The profile prioritizes 3D layers, stairs, elevation and clearance annotations, railings, kerbs, surfaces, drainage and other infrastructure. It deliberately omits the largest duplicate-looking 2D wall-edge layers and unrelated layers; use --profile all to attempt all supported layers, or repeat --layer to isolate specific layers. Neither preset guarantees a complete conversion of arbitrary CAD entities. The same 50 MiB, 100,000 feature and 500,000 vertex limits remain. A failed conversion preserves the existing export; increase curve tolerance (up to 5 m, only for visual exploration) or select fewer layers. Original raw geometry remains in the DWG.

Raw text anchors are not necessarily measurement locations. Raw CAD Z values are preserved separately per vertex in the export (when nonzero or on a 3D layer). A zero may be a placeholder; no vertical datum or ground elevation is established. Geometry lengths are projected horizontal approximations, not measured usable route distances. No widths, step counts, slope or accessibility claims are inferred. Colours categorize layer names, not accessibility. Use the Evidence tab for feature details. The current map is still 2D CAD linework even in the basemap's 3D view.

## Map display and inspection

Accessibility mode is the default and shows infrastructure categories relevant to visitor planning, not verified accessible routes. Infrastructure mode shows structures and terrain. Technical survey mode includes all categories, including hidden edges; raw annotation points appear at zoom 18.5 or higher with adaptive detail enabled. Below zoom 15 CAD is hidden; between 15 and 17 only less-dense line categories are shown. Turn adaptive detail off to inspect all enabled geometry at any zoom. Annotation labels remain opt-in and collision-managed at zoom 18.5. A custom mode is created by editing category checkboxes; no geometry is deleted or merged, since overlapping lines can represent different surveyed heights. Counts are filter/zoom eligible, not a viewport count. Search by layer, feature ID, category or original annotation, then inspect details and use Show selected on map. Raw measurement text and elevations remain unvalidated.

Google satellite comparison uses the same WGS84 GeoJSON coordinates through the official Maps JavaScript Data layer. Do not adjust the coordinates from Google imagery or digitize Google imagery. Verify against independent surveyed control points and confirm the source CRS and datum. See README for the optional browser key and permission requirements. The simplified default uses stairs, entrances, kerbs, signage and facilities; all other categories remain accessible in the advanced controls and the Infrastructure/Technical presets.

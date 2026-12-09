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

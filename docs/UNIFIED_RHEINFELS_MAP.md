# Unified Rheinfels research map

## Local start

The geographical map at `/` and `/map` is the primary application. It automatically requests `/api/local-plan/unified` from localhost and registers the installed audit manifest. The existing `data/castle_plan` bundle from the previous release is sufficient; do not download or import it again if it is already present. No additional Python, OpenCV or browser dependency is required to use the prepared bundle.

If the manifest is missing, use the original local bundle or the importer described in [LOCAL_CASTLE_PLAN.md](LOCAL_CASTLE_PLAN.md). The public-facing community map still works when local research plans are missing, malformed or not authorized. Do not expose the private local plan API through a tunnel or public proxy. The source images are ignored by Git and excluded from Docker builds.

## Visitor interface

- Default 2D map focuses on the castle plan when the exact local bundle loads. Existing 3D controls remain available; plan geometry is ground-level evidence, not a 3D obstacle or elevation survey.
- Blue solid lines are manually digitized candidate paths; red dashed lines represent source-indicated potential barriers. Neither is guaranteed accessible.
- Select an overview or detailed audit area, or all audit areas. The nine overview path traces remain geographic context. Numbered labels and extracted outlines filter by the chosen sheet.
- Click a line, outline or numbered annotation, or choose the keyboard-accessible source records in the sidebar. Each feature retains source file, page, method, note and unverified status.
- Documented slope labels display only explicit percentages from source notes. They are not calculated terrain slopes and do not assign a grade to an entire path.
- Independent controls for red, blue, outlines, numbered labels, slope text, community POIs and approximate 300 m research boundary. Community markers and boundary are off by default once local architectural data is loaded.
- Optional original audit image includes painted red/blue paths; switching off a traced layer does not remove its baked pixels. The separate architectural reference image contains original student markings but not the red/blue audit paint. Only one reference background is active at a time.
- Detailed audit notes and all original plan sheets remain available under research tools. GPS simulation and coordinate picking are in `/map?research=1`. No switch to a separate viewer is required for visitors.
- New controls and warnings have seven-language labels; source annotation wording and sheet names remain in their original language.

## Technical registration method and limitations

1. The source audit overview (817 × 900 preview of the 2950 × 3250 raster) was visually matched to the user's earlier north-up OpenFreeMap/OpenStreetMap map screenshot, `image(20261201-171653).webp`. The Am Tusculum selected POI coordinates (50.153779, 7.706976) and the displayed 30 m scale bar anchored an approximate local map coordinate transformation. Three castle wall/tower landmarks fit the affine map; a fourth was excluded from fitting and visually checked. Its estimated residual is 1.97 m. This is **not surveyed positional accuracy**. Screenshot scaling, source map geometry, visual landmark selection and design changes contribute unmeasured systematic error.
2. Nine centreline sections were manually traced from the red/blue paint on the actual overview image. The trace IDs are research identifiers, not source barrier identifiers or routing-network segments. No inferred connection, access guarantee or navigation is provided.
3. Seven detail sheets were registered against the overview with OpenCV SIFT mutual descriptor matching, a deterministic 25% holdout before RANSAC affine fitting and independent relative-image residual evaluation. All seven passed. The holdout inlier fractions are 86.7% to 97.5%, median residuals 0.006 to 0.327 overview-raster pixels. These measure **relative image agreement only**, not geographic accuracy. The precomputed transforms in `unified_plan.py` require no runtime OpenCV dependency.
4. The separately supplied student reference `Rheinfels_Wegemarierung` matched the overview with 458/482 held-out inliers and a median residual of 0.571 overview pixels. A crop removes the legend, leaving its original markings. The rotated professional masterplan did not produce sufficiently reliable matches and is not automatically aligned. The five architectural category polygons from the presentation have not been fabricated or assigned geographic geometry.
5. The local manifest yields 9 traced lines, 40 numbered markers and 71 source-highlight outlines (120 features). Overview and detail IDs are namespaced to avoid duplicate IDs. Slightly off-crop vector vertices are clipped to visible sheet bounds. No polygon area rating or wheelchair-safe route is inferred. Mismatching detail sheets are omitted rather than positioned incorrectly.
6. All draft plan features retain verification=`unverified_draft_alignment`. The user may use the existing optional four-point research calibration tool for a separate marker/image preview, but the default registration is the supplied screenshot-based research draft. No derived coordinates are submitted to OSM or Wheelmap.

## Evaluation tasks

Ask consenting users to locate the arrival area, interpret the red/blue distinction, find a slope or stairs annotation, compare the map's source notes with their planning requirements and correctly recognize that candidate routes are not verified. Measure task success, time, errors, clarity and usefulness. Include keyboard, screen-reader and mobile checks. Obtain authoritative survey/control points, permission to distribute the plan and field verification before public launch or real navigation.

## Tests

`python -m unittest discover -s tests -v`

The regression suite checks source-specific registration, geometry counts and provenance, source percentages, mismatching sheet handling, local-only APIs and JavaScript syntax. Actual document image matching and geometry extraction were checked on the supplied archive outside Git. Live browser, real 3D presentation and target audience testing are still required.

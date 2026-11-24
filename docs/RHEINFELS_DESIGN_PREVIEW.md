# St. Goar / Burg Rheinfels: architectural plan preview

## Implementation

The explorer now offers Bacharach and St. Goar / Burg Rheinfels as selectable regions, with independent OpenStreetMap and accessibility.cloud data caches. The castle-area centre is a publicly documented approximate coordinate, not a georeferencing control point from the architectural plan.

A separate planning panel displays named entries extracted from the supplied PDF. It deliberately does not plot these plan labels as precise map points or use them for wheelchair routing. The slope annotations printed on the sheet are shown only as examples without assignment to specific paths.

## Document provenance

- Supplied file: LP_251212_GOA_3_00_Entwurf Burg Rheinfels_DLA.pdf
- Title: Entwurf Burg M200
- Project: Sanierung der Wege- und Platzflächen in Burg Rheinfels
- Number: DLA_GOA_3_LP_01
- Design stage: LPH 3, dated 04.12.2025, scale 1:200
- Client: BUGA Oberes Mittelrheintal 2029 gGmbH
- Plan author: DieLandschaftsarchitekten (Bittkau-Bartfelder + Ingenieure PartG mbB)

The plan shows a design proposal and is not proof that any feature has been built or is accessible. Its data is marked documented_in_design and accessibility unknown. Neither the full PDF nor copied drawings are distributed through the app. Obtain rights-holder permission before public redistribution or deriving and republishing plan geometry.

## Next-stage GIS requirements

1. Obtain BUGA and architect permission to use the plans in the application.
2. Request DWG, DXF, IFC or georeferenced GIS layers with a verified coordinate reference system.
3. Ask for control points, actual surveyed path geometry, entrances, slopes, widths, surfaces and barrier positions.
4. Require feature status: existing, proposed, approved or built and verified.
5. Georeference carefully, check control-point error and keep proposed features distinct from field-verified data.
6. Only then build a draft route graph with linked slope, width, surface and source evidence.
7. Validate routes with on-site access surveys and accessibility stakeholders before making safe-access claims.

## Manual acceptance checks

- Bacharach opens by default and its current markers are preserved.
- St. Goar selection pans to the castle region and independently loads its actual mapped places.
- Design preview lists the named features and planning slopes with a prominent unverified warning.
- Design entries are not represented as real GPS points or verified wheelchair-accessible facilities.
- Switching rapidly between regions cannot show an old region's delayed network response.
- Demo location centres on the selected region, and changing regions resets any active demo GPS.
- Test keyboard and mobile display. Automated tests are not a substitute for live-device checks.

## Local interactive Plan Studio: how to use

This is a **research and calibration editor**. It is not a public wheelchair routing tool.

1. Start the app and select **St. Goar · Burg Rheinfels** in the pilot selector.
2. Expand **Plan studio: align PDF and digitize draft features**.
3. Upload the PDF provided by the BUGA team, or a PNG/JPEG/WebP export of the same drawing. PDF page one is rendered in your browser using PDF.js; neither the PDF nor the rendered artwork is uploaded to FastAPI or committed to GitHub.
4. Click **Match a reference point**. Select a recognizable fixed site landmark on the plan preview. Then click the **same landmark** on the interactive map.
5. Repeat with at least three non-collinear, well-distributed matches. Four or more give the editor an opportunity to detect inconsistent control points. The tool estimates an affine transformation in Web Mercator and displays a fit error. It rejects invalid, badly conditioned or implausibly scaled alignments.
6. Inspect the translucent overlay and adjust its opacity. Check additional landmarks across the full site, not only near your calibration points. Plan distortions, PDF scaling and manual picking errors remain possible even with a low fit error.
7. Choose a design catalog entry or enter your own label. Use **Place draft feature** to place one point or **Trace draft path** to draw a line with several clicks. Finish the path explicitly. Optional surface, slope and width are recorded as provisional observations only, not guarantees.
8. Export **draft GeoJSON** for further GIS editing. Export a **calibration project** to preserve the matched landmarks and draft features. The raw drawing is deliberately omitted from exported data.
9. Future sessions restore your draft work from local browser storage. You must select the same source PDF again. Switching to a different filename clears old calibration points to avoid accidental reuse.

### Data separation and quality limits

- MapLibre image source uses four affine-fitted corners. This is only a visual approximation, not surveyed registration. It cannot independently establish accurate coordinates, scale or path geometry.
- The drawing contains no verified coordinate control points. **Do not make these drafts public as field-verified data.**
- All saved or imported GIS features are forced to `verification=unverified_plan_digitization` and `accessibility=unknown`. Changing an imported file to claim accessibility cannot bypass the validation step.
- The special purple draft layers remain separate from the real OpenStreetMap and accessibility.cloud markers.
- Drawing-derived path lengths are indicative straight-segment distances. Gradient percentages on the PDF are not assigned to paths automatically.
- Obtain permission to use derived site design geometry before publishing it. Original drawings, their rendered copies and calibration art are not bundled with the app.
- The PDF.js module loads from a pinned external package CDN when opening PDF files. An internet connection is required for that dependency, while direct image-file imports need no PDF.js download.

### What is still required for a verified final visitor map

A CAD/IFC/DXF/GeoJSON export with reference system, surveyed control points, a reliable distinction between existing and planned features, rights clearance and accessibility field verification. These cannot be produced truthfully by hardcoding labels from this PDF.

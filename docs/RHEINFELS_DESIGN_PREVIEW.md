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

## Imagery for site exploration

The former experimental local PDF upload and calibration editor have been retired from the visitor interface. The architectural planning inventory remains available with its uncertainty labels.

The map's **Imagery** menu now provides **Google satellite** and **Google Street View** navigation for the current map position. The **Place details** panel provides matching links for selected real OSM or accessibility.cloud POIs.

- The links use Google's official Maps URLs API. They open Google Maps or Street View in a separate browser tab and do not require a Google Maps Platform API key.
- Google imagery is not embedded, copied or displayed on top of the MapLibre/OpenFreeMap map.
- Actual Street View availability around the castle or within its grounds is not confirmed. The nearest panorama may be on a nearby road and may be outdated.
- Photos and satellite views are visual references only. Do not infer wheelchair suitability, verified entrances or construction completion.
- Design-plan entries continue to have no precise geographic coordinates or verified accessibility status.

## Future verified GIS integration

The architectural team still needs to provide authorised, georeferenced CAD/GIS layers with a known CRS, surveyed control points and clear design versus built status. A separate GIS import/review workflow can be planned once those are available, without exposing an arbitrary PDF upload to visitors.

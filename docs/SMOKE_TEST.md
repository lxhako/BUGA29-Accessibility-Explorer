# Manual smoke-test checklist

These checks require an actual browser and a network connection. They are **not** claimed to have been completed automatically. The website starts in **2D**, not 3D.

1. Start the server with `python -m uvicorn app:app --reload`.
2. Visit `http://localhost:8000`. Confirm that 2D is selected by default and accessibility markers or numbered clusters appear when place data is available.
3. Select a numbered cluster and verify that the map zooms in. Select an individual marker and inspect place details.
4. Switch to 3D and confirm buildings appear where available without losing place points. Refresh and confirm the map returns to 2D with points.
5. Search for a place by name and category. Try food, toilets, transport and outdoor quick filters. Confirm that Food shows only restaurants, cafés, bakeries and other food businesses. Verify that unrelated transit POI labels from the basemap are hidden while food filtering is active and that street labels remain readable. Reset filters to restore the basemap POIs.
6. Filter by wheelchair rating, data source and category. Reset all filters and verify the result count.
7. Open a place from the keyboard-accessible results list. Navigate between Explore and Place Details tabs with keyboard controls.
8. Change the language to German, Greek, Albanian, Italian, Spanish and French. Confirm translated labels, category names, accessibility statuses and the flag next to each language. Refresh and verify the preference persists.
9. Test a mobile-width viewport and ideally a real Android or iOS device. Inspect tab navigation, map controls, language picker and touch targets.
10. Check that the bottom-left map scale is unobstructed by the floating information card at desktop and mobile widths.
11. Inspect data-source diagnostics when the OSM API is unavailable or an accessibility.cloud/Mapillary token is missing.
12. Restart while an upstream API is unavailable and verify stale cached data stays available where present.
13. Open a Mapillary image only when nearby imagery exists. Check photo date, distance and attribution when provided.
14. Confirm that `/api/health` and `/api/places` do not return raw API credentials.
15. Carry out keyboard, screen-reader and contrast checks against `docs/ACCESSIBILITY_REQUIREMENTS.md`.
16. From localhost or HTTPS, click Find nearby. Allow geolocation: confirm a blue position marker, accuracy circle and distances filtered by the selected radius.
17. Change the radius to 250 m, 500 m, 1 km and 2 km. Confirm the matching list updates and is nearest-first. Try denied permission, timeout and an outside-pilot location.
18. Click Clear location. Confirm the marker disappears, the full result list returns and no location is transmitted to the backend.
19. Enable high contrast and larger text. Confirm key results, controls and map remain usable at 200% browser zoom, then refresh and verify display preference persistence.
20. Inspect a merged record and confirm sources, accessibility conflicts and timestamps are visible. Missing timestamps must read as unknown.
21. Use a disconnected network or an invalid accessibility.cloud token in a local test environment and confirm a safe status without sensitive URLs or secrets.
22. Open **Test without GPS (simulated)**. Choose Bacharach pilot center and apply. Confirm a purple simulated-position marker and clearly labelled DEMO badge appear.
23. Choose station, bench and castle presets. Where a matching real mapped place is available, verify the coordinates update to that record. Where missing, confirm a clear no-data message instead of fabricated geometry.
24. Select custom coordinates, enter a point within 4 km of Bacharach and apply. Repeat with invalid coordinates and confirm they are rejected.
25. Choose **Pick on map**, click an arbitrary point in the map and verify the purple marker and nearest-place filtering. Test Escape to cancel selection without changing the position.
26. While a simulated position is active, change the radius and wheelchair filter. Verify distance sorting and that simulated GPS is never sent to the backend.
27. Stop the simulation, verify the marker and DEMO badge disappear, then press **Find nearby** to check that real GPS continues to be a separate opt-in action.
28. Begin an actual GPS request, then choose a simulated position before the GPS callback arrives. Verify that the late GPS response cannot overwrite the simulation.



Run `python -m unittest discover -s tests -v` for the isolated automated baseline tests. These tests do not replace manual browser validation.

Record test date, operating system, browser, device, pass/fail result and any follow-up issue for every manual check.

### Rheinfels plan georeferencing workbench

29. Select **St. Goar · Burg Rheinfels**, expand the Plan Studio and open the supplied PDF. Confirm it renders without an upload to `/api` or any external application endpoint.
30. Match three widely spaced recognisable landmarks on the PDF and map. Confirm a semi-transparent plan image appears aligned and the status warns that the overlay is approximate. Vary opacity.
31. Click **Place draft feature**, choose a documented plan entry, then click the map. Verify a purple draft marker appears, distinct from public OSM accessibility data.
32. Trace two or more path vertices, enter a known source slope only when justified and complete the draft line. Confirm the distance is presented as an estimate and accessibility remains unknown.
33. Export GeoJSON and calibration project JSON. Reopen the project and re-select the original plan. Confirm the source artwork was never embedded in either JSON file.
34. Attempt an invalid project (non-finite coordinates, a polygon, values far outside St. Goar, impossible slope, or an imported `accessibility: yes` claim). Confirm rejection or forced unknown status, never trusted accessibility claims.
35. Switch back to Bacharach and verify that the local plan overlay and draft layers disappear. Switch again to St. Goar and confirm they can be restored during the session.
36. Test on Chrome and Firefox, with keyboard access and at least one phone/tablet. Validate actual fit against multiple independent landmarks before relying on tracing precision.

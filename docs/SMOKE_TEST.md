# Manual smoke-test checklist

These checks require an actual browser and a network connection. They are **not** claimed to have been completed automatically. The website starts in **2D**, not 3D.

1. Start the server with `python -m uvicorn app:app --reload`.
2. Visit `http://localhost:8000`. Confirm that 2D is selected by default and accessibility markers or numbered clusters appear when place data is available.
3. Select a numbered cluster and verify that the map zooms in. Select an individual marker and inspect place details.
4. Switch to 3D and confirm buildings appear where available without losing place points. Refresh and confirm the map returns to 2D with points.
5. Search for a place by name and category. Try food, toilets, transport and outdoor quick filters.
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


Run `python -m unittest discover -s tests -v` for the isolated automated baseline tests. These tests do not replace manual browser validation.

Record test date, operating system, browser, device, pass/fail result and any follow-up issue for every manual check.

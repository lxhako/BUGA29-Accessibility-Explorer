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

### Google Maps and Street View navigation

29. Open St. Goar / Burg Rheinfels. Verify the PDF-upload Plan Studio is absent while the architecture-plan inventory remains available.
30. Use **Imagery** in the map toolbar. Choose Google satellite and confirm that an external Google Maps tab opens centred on the visible map position with satellite view selected.
31. Pan the map, then open Google Street View. Check that the new viewpoint coordinates follow the map centre and the interface warns about potentially unavailable panoramas.
32. Select a real mapped place. In **Place details**, use the Google satellite and Street View links and verify that each points to the selected place rather than the general pilot centre.
33. Switch between Bacharach and St. Goar, repeat the imagery actions and verify that neither link depends on the PDF design catalog or Mapillary API tokens.
34. On a narrow mobile viewport, confirm that the Imagery menu fits without overlapping the map controls.
35. Confirm no Google API key is required, no Google image is loaded into MapLibre and links open Google only after the visitor selects them.
36. Where Street View coverage is missing, verify that Google may show nearby imagery or its own unavailable state. Do not present that result as proof of accessible conditions.

### Optional Google Maps Embed viewer

37. With no `GOOGLE_MAPS_EMBED_API_KEY`, confirm Featured views shows a small curated list, the setup explanation and an external Google Maps link. Do not create an iframe.
38. Set a key restricted to Maps Embed API and the local website referrer, restart Uvicorn and open Featured views.
39. Choose the castle-area approximate centre, click Show satellite, and confirm Google's separate embedded satellite map appears within the card.
40. Click Show 360° Street View. Confirm the panorama loads where Google has imagery, or Google shows its own no-imagery state. Do not claim coverage at every point.
41. With mapped OSM locations loaded, confirm the Featured views list contains at most six points, prioritises certain castle/transport/parking/visitor categories and excludes restaurants not on the curated list.
42. Change the selected viewpoint, close the iframe and switch between Bacharach and St. Goar. Confirm the prior iframe disappears and is not retained across regions.
43. Verify no Google embed loads until a person clicks the satellite or Street View button and that the browser key is restricted to the Maps Embed API and allowed referrers.
44. Test the curated card on mobile, at 200% zoom and via keyboard navigation in all seven languages.
45. Select a map place and open Place details. Confirm the main imagery button reads **Google 360° Street View**, with **Google satellite** alongside and **View Mapillary instead** as an alternative.
46. With a Maps Embed API key configured, click Google Street View. Confirm the iframe opens in Place details and targets the selected place coordinates, not the approximate pilot centre.
47. Click Google satellite, then switch back to Street View. Only one iframe should be present and the external Google Maps link should follow the selected view.
48. Click **View Mapillary instead**. Confirm Mapillary is fetched only now, with capture date and distance where available. Switching back to Google removes Mapillary imagery.
49. Switch rapidly between records or pilot regions during Mapillary retrieval. Confirm no old response can overwrite the new selection.
50. With no Google key, confirm the Google button explains setup and provides an external link without silently fetching Mapillary.
51. Select a place near Burg Rheinfels and try Mapillary. Confirm it no longer fails with the Bacharach-only boundary error. With no Mapillary token, show a configuration message instead of a server exception.
52. Test the imagery controls on mobile, at 200% zoom and using a keyboard in all seven languages.

### Google accessibility with Places UI Kit

53. Without a Places UI Kit browser key, choose a named restaurant and click **Check Google accessibility**. Confirm a clear setup message appears without automatically loading Google.
54. Enable Places UI Kit in Google Cloud, add a restricted `GOOGLE_PLACES_UI_KIT_API_KEY` in local `.env`, restart Uvicorn and hard-refresh the page.
55. Choose a named business in Bacharach. Confirm Google displays its own selectable search results. Select the *matching* Google business and inspect the Google-controlled detail and accessibility feature widgets.
56. Confirm Google information does not change the existing OSM wheelchair rating, filtering or any POI marker.
57. Select another business while a Google request is underway. Confirm previous results disappear and never reappear for the new selection.
58. Switch to Burg Rheinfels and repeat. Confirm the search phrase uses St. Goar and the old Google UI is cleared.
59. Select a generic unnamed bench. Confirm Google matching is not offered as if the source had a real business name.
60. Confirm missing Google accessibility facts do not display as negative or positive OSM ratings. Test keyboard and mobile use.

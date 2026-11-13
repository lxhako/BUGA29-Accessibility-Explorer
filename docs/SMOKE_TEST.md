# Manual smoke-test checklist

These checks require an actual browser and a network connection. They are not claimed to have been completed automatically.

1. Start the server with `python -m uvicorn app:app --reload`.
2. Visit `http://localhost:8000`, confirm that the 3D buildings render.
3. Switch to 2D and back to 3D.
4. Search for a place by name and category.
5. Filter by rating and source, then clear filters.
6. Select a place from the keyboard-accessible results list.
7. Switch language to Deutsch, reload and confirm the preference persists.
8. Check mobile width with browser developer tools.
9. Inspect data health when the OSM API is unavailable or a token is absent.
10. Restart the server while the API is unavailable and verify stale cached data remains available.
11. Open a nearby Mapillary image only when one exists.
12. Confirm `/api/health` and `/api/places` never return raw credentials.

Use `python -m unittest discover -s tests -v` for automated baseline tests.

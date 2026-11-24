# Optional Google Maps Embed integration for selected BUGA29 viewpoints

The explorer keeps its OpenStreetMap / MapLibre accessibility map. Google satellite and Street View content is an **optional separate embedded iframe** for a small curated set of locations, not a replacement for the site's mapping and accessibility data.

## Supported viewpoints

The explorer shows at most six points per region:

- Bacharach centre or the approximate Burg Rheinfels area centre.
- A few nearby real OSM / accessibility.cloud locations from specified categories, prioritising castles, rail stations, bus stations, parking, information points, museums, toilets and viewpoints.
- Coordinates for additional viewpoints come from actually loaded provider records, not fabricated positions.
- These are preliminary visual orientation points and **not verified accessible entrances, parking spaces or constructed BUGA facilities**.
- We have not independently confirmed that a Street View panorama exists at each location. A panorama may snap to the closest public road or be unavailable altogether.

## Enable the embedded viewer

1. Open [Google Cloud Console](https://console.cloud.google.com/) and create or select a project.
2. Activate billing for that Google Cloud project. Google requires billing even though the Maps Embed API currently has no usage fee.
3. Enable **Maps Embed API**, not the paid Maps JavaScript API and not the Maps Tiles API.
4. Create an API key in Google Cloud credentials. Apply **API restrictions** so the key can call *only* Maps Embed API.
5. Apply **Website (HTTP referrer) restrictions** for the website origins you use. For local development, add the appropriate localhost and 127.0.0.1 development origins. For deployment, add the real HTTPS domain. Review Google's current referrer syntax if the Cloud Console rejects a pattern.
6. Add the key to your local, ignored `.env` file:

    GOOGLE_MAPS_EMBED_API_KEY=YOUR_RESTRICTED_GOOGLE_BROWSER_KEY

7. Stop and restart Uvicorn after changing `.env`. Open the app and choose **Featured views**. Select a location and click **Show satellite** or **Show 360° Street View**.

The iframe is built with `https://www.google.com/maps/embed/v1/view` or `/streetview` using the browser key, an explicit geographic position and an on-click action. The API key necessarily appears in browser network requests. Treat this as a **public, referrer-restricted browser key**, not a confidential server secret. Never put a sensitive or unrestricted service-account credential in that setting.

## Place details: Google first

When you select a sourced place on the map, the **Street-level imagery** card provides three actions: **Google 360° Street View** (primary), **Google satellite** and **View Mapillary instead** (optional). Selecting Google loads the interactive Maps Embed API iframe inside Place details for the chosen coordinates. This is different from **Featured views**, which keeps its curated list of up to six priority viewpoints per region.

The iframe is created only after a visitor clicks a Google view. Switching providers or places removes the previous iframe and prevents stale Mapillary responses from appearing in another place's details. Google may show its own coverage or billing error inside the iframe, so the application keeps a direct Google Maps link below the viewer. Never assume Street View exists at the precise entrance.

The optional Mapillary endpoint supports both the Bacharach and St. Goar pilot areas. Mapillary is not fetched automatically by a Google button. Source status may still mention Mapillary if its data was previously requested.

## Without a Google API key

The curated points remain listed but embedded imagery is disabled. The user can still open Google Maps in a separate tab using the existing no-key Maps URLs. No special dependency, Google libraries or credentials are required for that fallback.

## Content and privacy

- Google iframe content is loaded only when the visitor explicitly clicks one of the display buttons.
- The iframe is removed when the viewpoint or region changes or when the visitor clicks Close.
- Imagery remains hosted by Google, with Google's branding, copyright attribution and normal terms.
- No Google map tiles or photos are scraped, downloaded or mixed into the OpenFreeMap / MapLibre basemap.
- The optional Mapillary photo workflow is separate and continues to need its Mapillary token.
- Selecting the iframe sends the chosen viewpoint to Google. It does **not** send the user's GPS location unless the location is itself an explicitly selected fixed point in the curated list.
- Google imagery is not proof of wheelchair accessibility. Design-plan entries without coordinates are not selectable Google points.

## Troubleshooting

- The iframe shows an authorization warning: enable billing and Maps Embed API, then check API and website-referrer restrictions.
- The iframe is blank: inspect browser DevTools for blocked Google domains or restrictive extensions, CSP or key errors.
- Street View says unavailable: choose a different curated point or use satellite mode. We cannot guarantee panoramas inside castle grounds.
- The browser shows old code: pull GitHub `main`, restart Uvicorn and hard-refresh with Ctrl+Shift+R.

Documentation: [Maps Embed API quickstart](https://developers.google.com/maps/documentation/embed/quickstart) and [embed modes](https://developers.google.com/maps/documentation/embed/embedding-map).

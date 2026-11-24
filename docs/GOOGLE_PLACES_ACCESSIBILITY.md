# Google accessibility information with Places UI Kit

## Why this implementation uses Places UI Kit

The BUGA29 map is MapLibre/OpenFreeMap and accessibility information comes from OpenStreetMap and accessibility.cloud. Google Places has additional business details, including some wheelchair-accessibility features. Under Google's EEA terms, raw Google Places API content generally must not be displayed visually alongside an independent map. Google's **Places UI Kit** is the documented exception and displays Google information with its own branding and attribution.

This implementation adds a separate **Google accessibility information** card within Place details. It never changes OpenStreetMap source data, accessibility filters, wheelchair ratings or normalized database records.

Google's Places API (New) has raw `accessibilityOptions` for wheelchair-accessible entrance, parking, toilet and seating. Places UI Kit only shows features supported by Google's own widget for the chosen business. The app does **not** promise that all four fields will be displayed or populated for every business, and it does not make those fields accessible to our MapLibre data model.

## Activate the card in local development

1. In Google Cloud Console choose the BUGA29 project with billing enabled.
2. Enable **Places UI Kit API**. This is **separate from Maps Embed API** and from Places API (New). The existing Google Street View key alone is not sufficient if it is restricted to Maps Embed API only.
3. Create an **API key for browser use**, restricted to the **Places UI Kit API**.
4. Restrict the key to approved **Websites (HTTP referrers)**, including the development site, for example `http://127.0.0.1:8000/*` and `http://localhost:8000/*`. Add production HTTPS domains when relevant.
5. Add this to your **ignored local** `.env` file, without committing the key:

   `GOOGLE_PLACES_UI_KIT_API_KEY=YOUR_RESTRICTED_BROWSER_KEY`

6. Restart Uvicorn and hard refresh the app. Select a named restaurant, museum, hotel or other recognized business. In Place details click **Check Google accessibility**.
7. Google Place Search will appear inside the independent card. **Choose the correct Google business yourself** to display its Google-owned details and available accessibility features.

The Places UI Kit invokes Google services **only after you click**. Google Places UI Kit has its own billing SKU and allowance. It is not the unlimited free Maps Embed API. Check your current Google Cloud pricing and set quotas before expanding usage.

## Matching and trust

- A place with no meaningful name, such as an unnamed bench, will not show the Google accessibility card. Google business matching is not reliable for generic labels.
- The Google search is restricted conceptually by a combined name and pilot town phrase, but Google can still return similarly named places. Review the selected Google business name and address before using its information.
- Selecting a Google listing may show accessible-entrance indicators and available features in the Google-controlled UI. Missing information must not be interpreted as inaccessible.
- The Place ID is handled only in the current browser for displaying the Google UI Kit component. Google data is **not stored**, cached, exported, copied to OSM or used for routing.
- Google accessibility information is *reported*, not independently verified. An accessible entrance does not establish a safe approach route.
- The architecture-plan-only features at Burg Rheinfels remain unverified and are not created as Google map records.

## Privacy and licensing

Loading the Places UI Kit sends an explicit Google search with the chosen business name and region to Google. Do not attach a user's live GPS coordinates or private information. The Google interface retains its required attribution.

The app uses a separate API-restricted browser key instead of using a privileged server Places key. Browser keys are visible in DevTools, so website and API restrictions are essential.

## Manual validation

- Without a Places UI Kit key, clicking **Check Google accessibility** shows configuration guidance without a Google Places API request.
- With a valid restricted key, select a known restaurant in Bacharach, click Check Google accessibility and select the correct Google listing. Confirm the Google widget displays its own name, address and available accessibility features.
- Select another place while Google is loading. Results from the old place must not reappear or overwrite OSM ratings.
- Check a generic bench or unnamed place. The Google matching card should be hidden.
- Switch between Bacharach and St. Goar. The Google widget should clear, and the search must target the current town.
- Confirm OSM wheelchair yes/no/limited/unknown filters remain unchanged by anything shown in the Google card.
- Test keyboard navigation, zoom and mobile display. Browser integration with a real key has not been validated in CI.

## Official references

- https://developers.google.com/maps/documentation/javascript/places-ui-kit/get-started
- https://developers.google.com/maps/documentation/javascript/places-ui-kit/place-details
- https://developers.google.com/maps/comms/eea/places

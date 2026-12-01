# Accessibility and reliability requirements

## Primary user journeys

1. Search for a toilet or other visitor facility at Burg Rheinfels.
2. Filter for reported wheelchair access and inspect the source.
3. Open nearby street-level imagery with a clear image date when known.
4. Identify conflicting or missing accessibility information.
5. Switch between the seven supported interface languages and use the application on a mobile device.
6. Explicitly request current location, find nearby places and clear the location without persistent tracking.
7. Enable high-contrast and larger-text display modes independently.

## WCAG 2.2 AA checklist

- [ ] All controls accessible by keyboard with visible focus
- [ ] Text alternatives to essential interactive-map information
- [ ] Contrast checked against AA thresholds
- [ ] Forms have programmatic labels and useful errors
- [ ] Source availability and loading feedback announced to assistive technology
- [ ] Focus order logical on mobile and desktop
- [ ] No essential information conveyed by marker color alone
- [ ] Motion and 3D interaction have 2D alternatives
- [ ] Target size, zoom and responsive reflow verified manually
- [ ] Screen-reader and keyboard test sessions documented

## Privacy and accessibility presentation

- Device geolocation is requested only after the user activates **Find nearby**.
- Location coordinates are used in browser memory only for radius-based filtering. No GPS coordinates are transmitted to the FastAPI backend by the current feature.
- GPS accuracy and unavailable or denied permission states must be explained clearly.
- Development mock-location mode must be explicitly labelled as **simulated**, never presented as actual device GPS or independently verified accessibility.
- Mock position coordinates are held in browser memory and do not modify production source data.
- Mock presets select real currently loaded mapped features when available. A missing preset must fail visibly rather than fabricate a place.
- Demo positions must remain within the selected region's supported demo boundary and must be clearable at any time.
- Geolocation requires HTTPS or a localhost origin in supported browsers.
- The text-based results list remains an accessible alternative to the interactive map. User testing is still required.
- High contrast and larger text are optional presentation aids, not a substitute for WCAG 2.2 AA evaluation.
- Source dates may be absent. Missing dates are labeled **unknown** rather than inferred from fetch or cache times.

## Information trust policy

- `yes`, `limited` and `no` are **reported source statuses**, not a promise or on-site verification.
- A missing tag means **unknown**.
- A disagreement between sources is marked as a **conflict** and displayed as unknown in the aggregate.
- Old cached entries must be labeled stale, including their age.
- Show original provider identifiers, data source and licence information when available. A missing source date must remain unknown.
- Do not present the current cache retrieval date as proof that an accessibility observation was recently verified.
- Camera imagery may be historical, not at the location of the actual entrance and not sufficient to prove accessibility.
- Future routing must identify unknown obstacles and never promise a safe or step-free route.
- Existing Burg Rheinfels features must not be confused with proposed future BUGA29 infrastructure.

## Scope

The proposed research scope is Burg Rheinfels in St. Goar; provider search areas may include surrounding facilities and are not surveyed castle boundaries. Bacharach remains a secondary demonstration. Mapillary queries are limited to a small surrounding distance. It is not a comprehensive assessment of BUGA29, a verified route planner or a replacement for official accessibility guidance.

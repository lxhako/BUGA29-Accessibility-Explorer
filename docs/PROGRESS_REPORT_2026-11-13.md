# BUGA29 Accessibility Explorer
## Development progress report | 13 November 2026

**Project:** BUGA29 Accessibility Explorer, Bacharach pilot, Frankfurt University of Applied Sciences  
**Repository:** https://github.com/lxhako/BUGA29-Accessibility-Explorer  
**Main integration:** [Pull Request #38](https://github.com/lxhako/BUGA29-Accessibility-Explorer/pull/38) (merged 13 November 2026)  
**Development status:** Phase 1 foundation implemented and merged, with follow-up validation and documentation tasks still open.

### 1. Overview

During the working session on 13 November 2026, the team advanced the Bacharach accessibility mapping prototype into a more usable, resilient and multilingual web application. The work focused on reliability of external geographic services, frontend usability, map interaction, accessibility data presentation, automated regression tests and integration of the feature branch into the main development line.

### 2. Implemented work

#### 2.1 External data and reliability
- Introduced alternative public OpenStreetMap Overpass endpoints with automatic fallback if the primary instance times out, rate-limits requests or returns an invalid response.
- Added per-server cooldowns and safe diagnostics. Existing source-level HTTP retry, configurable timeouts, SQLite caching and stale-data fallback remain available.
- Kept API tokens in the backend environment rather than exposing them in the frontend.
- Expanded automated coverage for Overpass timeouts, successful failover, malformed responses, rate limits and safe error messages.

#### 2.2 Map display and visual design
- Redesigned the website with a map-first layout, compact translucent controls, responsive sidebar and clear typography.
- Replaced hundreds of DOM-based marker buttons with native MapLibre GeoJSON layers and clustered markers. Clicking a cluster zooms in to reveal its individual locations.
- Kept 2D/3D switching and optional 3D building extrusion.
- Fixed startup behavior so new page loads begin in 2D and initialize accessibility markers before the optional building layer.
- Added handling for browser back/forward-cache restoration to reset the view to 2D and redraw data.
- Moved the floating informational card away from MapLibre's bottom-left distance scale.

#### 2.3 Search, details and accessibility
- Organized the sidebar into Explore and Place Details tabs.
- Improved name/category search, wheelchair rating and data-source filters, quick categories and progressive results display.
- Kept uncertainty visible: yes, limited, no and unknown are source-reported statuses, not independent verification.
- Preserved a separate place-detail view with data-source information and optional nearby Mapillary imagery.
- Retained visible keyboard focus, reduced-motion support and responsive styling, subject to real-device accessibility validation.

#### 2.4 Language support
- Expanded interface support from English and German to **seven** languages: English, German, Greek, Albanian, Italian, Spanish and French.
- Added a flag-and-language-name picker and preserved the chosen language in local browser storage.
- Added translations for core controls, accessibility statuses, provider status information and common place categories.
- Did not automatically translate user-contributed place names.

#### 2.5 GitHub integration and tests
- Merged Phase 1 Pull Request #38 into `main` as squash commit `978e1ce1125a8f255705b96cedcdcd87429fcda6`.
- Committed subsequent fixes for the language picker, category translations and map scale directly to `main`.
- The Phase 1 automated test matrix previously passed on Windows and Ubuntu with Python 3.12 and 3.14.
- Added regression checks covering clustering, default 2D initialization, language availability and map-control layout.
- Updated `docs/SMOKE_TEST.md` to reflect the actual startup mode, clustering and seven-language workflow. Automated tests are not a substitute for browser testing.

### 3. Integration and architecture

- **Frontend:** HTML, CSS, JavaScript and MapLibre GL JS.
- **Backend:** Python and FastAPI.
- **Geographic data:** OpenStreetMap through Overpass and accessibility.cloud.
- **Street imagery:** Mapillary.
- **Cache:** Local SQLite with separate source records and configurable freshness.
- **Pilot coverage:** Bacharach, with approximately 1.5 km radius for place requests.

The project was also discussed as a potential future PWA/mobile app. Hosting and mapping-provider options were evaluated conceptually, including ALL-INKL shared hosting for static files, a separate Python-compatible backend and MapTiler for alternate base maps. **No hosting, mobile application, new imagery integration, routing engine or map-provider migration was implemented today.**

### 4. Verification and limitations

**Verified in repository and prior CI:** Phase 1 merge; frontend and backend implementation; regression-test additions; successful earlier four-environment Phase 1 workflow.

**Still to validate manually:**
- Visual appearance and map scale on desktop, narrow screens and physical mobile devices.
- Cluster expansion, map marker selection and 2D/3D transitions in several browsers.
- Seven-language picker layout, character rendering and complete translation quality.
- Keyboard and screen-reader navigation, WCAG 2.2 AA contrast and target-size requirements.
- Provider outages, empty result regions and token-error behavior under realistic network conditions.
- Image licensing, place record attribution and on-site correctness of accessibility claims.

The application remains a research prototype. Wheelchair ratings and imagery must not be interpreted as a verified accessible entrance or safe route.

### 5. GitHub issue status

The issue tracker was updated to reflect implemented work and remaining acceptance criteria. In particular:
- **Completed scope:** #1 resilience and cache, #2 search/filters, #5 bilingual translation foundation (expanded to seven languages), #35 baseline automated tests and smoke-test plan, #36 documented future data model.
- **Open for follow-up validation or incomplete criteria:** #3 duplicate-match edge cases, #4 mobile/accessibility testing, #31 participant usability study, #32 reproducible setup verification, #33 source-contract completion, #34 extended diagnostic tests and #37 accessibility requirements validation.
- **Future phases remain open:** accessible routing, terrain/elevation, richer street imagery, GPS, assistive features and deployment planning.

### 6. Recommended next steps

1. Perform and record the updated browser smoke-test checklist on desktop and mobile.
2. Complete accessibility evaluation with keyboard and screen-reader testing, then log specific defects.
3. Review incomplete source identifiers, timestamps and deduplication edge-case tests.
4. Complete fresh-clone setup and error-response regression coverage.
5. Begin Phase 2 with realistic terrain/elevation or wheelchair route research only after the basic visitor experience is verified.

**Summary:** Significant Phase 1 development was completed and integrated into `main`. The core interactive explorer is operational as a prototype, while formal accessibility validation and the later feature phases remain pending.

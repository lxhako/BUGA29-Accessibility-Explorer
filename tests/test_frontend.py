"""Static checks for the embedded frontend module.

This is not a browser test. It catches broken JavaScript syntax in CI and
checks that basic accessibility controls exist in the document.
"""
import re
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

HTML = (Path(__file__).resolve().parents[1] / "static" / "index.html").read_text(encoding="utf-8")


class FrontendTests(unittest.TestCase):
    def test_required_controls_present(self):
        for marker in (
            'id="mode-2d"', 'id="mode-3d"', 'id="search"',
            'id="results"', 'id="language"', 'id="health"',
            'id="show-osm"', 'id="show-cloud"', 'id="rating"',
            'id="category"'
        ):
            self.assertIn(marker, HTML)

    def test_liquid_ui_structure(self):
        for marker in (
            'class="map-toolbar glass"',
            'class="map-legend glass"',
            'id="explore-panel"',
            'id="visible-count"',
            'id="health"',
            'class="diagnostics"',
            'id="street-button"',
            'id="rating"',
            'id="category"',
        ):
            self.assertIn(marker, HTML)

    def test_accessibility_and_motion_preferences(self):
        self.assertIn('href="#explore-panel"', HTML)
        self.assertIn('prefers-reduced-motion', HTML)
        self.assertIn('prefers-reduced-transparency', HTML)
        self.assertIn('aria-current', HTML)
        self.assertIn('legend-yes', HTML)
        self.assertIn('legend-unknown', HTML)

    def test_clustered_map_and_details_tabs(self):
        for marker in (
            "cluster:true", "clusterMaxZoom:16", "'clusters'",
            "'cluster-count'", "'place-points'", "getClusterExpansionZoom",
            'id="tab-explore"', 'id="tab-details"', 'id="panel-explore"',
            'id="panel-details"', 'id="more-results"', "aria-selected",
        ):
            self.assertIn(marker, HTML)

    def test_default_2d_map_initialization(self):
        self.assertIn('ready = false, threeD = false', HTML)
        self.assertIn('center: CENTER, zoom: REGIONS[activeRegion].zoom, pitch: 0, bearing: 0', HTML)
        self.assertIn('id="mode-2d" type="button" class="active" aria-pressed="true"', HTML)
        self.assertIn('id="mode-3d" type="button" aria-pressed="false"', HTML)
        self.assertIn("map.on('load', initializeMapLayers)", HTML)
        self.assertLess(
            HTML.index('        addPlaceLayers();\n        ready = true;'),
            HTML.index('        addBuildings();\n        if (map.getLayer'),
        )
        self.assertIn("map.setLayoutProperty('buga-3d-buildings','visibility','none')", HTML)

    def test_no_unbounded_dom_marker_loop(self):
        self.assertNotIn("new maplibregl.Marker(", HTML)
        self.assertIn("getSource('places').setData", HTML)

    def test_language_definitions_present(self):
        self.assertIn("en:{", HTML)
        self.assertIn("de:{", HTML)
        self.assertIn("aria-live=\"polite\"", HTML)

    def test_all_seven_languages_and_flag_picker(self):
        for language in ("en", "de", "el", "sq", "it", "es", "fr"):
            self.assertIn(f'data-language="{language}"', HTML)
            self.assertIn(f'{language}:', HTML)
        self.assertIn('id="language-dropdown"', HTML)
        self.assertIn('id="selected-language-flag"', HTML)
        self.assertIn('updateLanguagePicker()', HTML)
        self.assertIn("let lang = 'en';", HTML)
        self.assertNotIn("localStorage.setItem('buga-language',lang)", HTML)
        self.assertNotIn("localStorage.getItem('buga-language')", HTML)

    def test_scale_is_not_covered_by_info_card(self):
        self.assertIn("new maplibregl.ScaleControl({maxWidth:95})", HTML)
        self.assertIn("'bottom-left'", HTML)
        self.assertIn("left: 20px; top: 134px; bottom: auto", HTML)
        self.assertIn("top: 118px; bottom: auto", HTML)

    def test_opt_in_nearby_location_and_privacy(self):
        for marker in (
            'id="locate"', 'id="nearby-radius"', 'id="clear-location"',
            'id="nearby-status"', 'role="status" aria-live="polite"',
            'navigator.geolocation.getCurrentPosition',
            'window.isSecureContext', 'maximumAge:0',
            "visitorLocation=null", "'visitor-location'",
            "map.on('zoom',updateVisitorLocation)",
            "Math.atan2(Math.sqrt(h)",
        ):
            self.assertIn(marker, HTML)

    def test_accessibility_modes_and_translated_controls(self):
        for marker in (
            'id="high-contrast"', 'id="large-text"',
            'body.high-contrast', 'body.large-text',
            "localStorage.setItem('buga-'+cls,String(enabled))",
        ):
            self.assertIn(marker, HTML)
        for key in (
            'nearbyTitle', 'findNearby', 'refreshLocation', 'clearLocation',
            'nearbySecure', 'nearbyDenied', 'nearbyOutside',
            'highContrast', 'largeText',
        ):
            self.assertGreaterEqual(HTML.count(key + ':'), 7)

    def test_mock_location_controls_and_separation(self):
        for marker in (
            'id="demo-location"', 'id="demo-preset"', 'id="demo-lat"',
            'id="demo-lon"', 'id="demo-apply"', 'id="demo-pick"',
            'id="demo-stop"', 'id="map-demo-label"',
            "let locationMode = 'none', demoPickMode = false, gpsRequestVersion = 0",
            'function validPilotPosition(lat,lon)',
            'function findDemoPlace(kind)',
            'function setDemoPosition(lat,lon,label)',
            'function exitDemoPick()',
            "locationMode='demo'",
            "locationMode='gps'",
            "const thisRequest=++gpsRequestVersion",
            "if(thisRequest!==gpsRequestVersion)return",
            "map.on('click',event=>",
            "event.key==='Escape'&&demoPickMode",
        ):
            self.assertIn(marker, HTML)
        self.assertNotIn("new maplibregl.Marker(", HTML)

    def test_mock_location_translated_to_all_languages(self):
        for key in (
            "demoHeading", "demoPreset", "demoCenter", "demoStation",
            "demoBench", "demoCastle", "demoApply", "demoPick",
            "demoStop", "demoWarning", "demoInvalid", "demoBadge",
            "demoNearby", "demoPickHint",
        ):
            self.assertGreaterEqual(HTML.count(key + ':'), 7)

    def test_mock_location_has_no_server_api(self):
        self.assertIn("visitorLocation={lat,lon}", HTML)
        self.assertIn("locationAccuracy=null;", HTML)
        self.assertIn("nearbyEnabled=true;", HTML)
        self.assertIn("distanceMeters(visitorLocation,p)", HTML)

    def test_fast_cached_loading_and_favicon(self):
        self.assertIn('href="/favicon.ico"', HTML)
        self.assertIn("fetch('/api/places?fast=true&region='+encodeURIComponent(region)", HTML)
        self.assertIn("source.status==='loading'||source.status==='refreshing'", HTML)
        self.assertIn("refreshing:", HTML)
        self.assertIn("placeRefreshTimer=setTimeout(getLatest,1500)", HTML)

    def test_precise_quick_filter_and_base_poi_visibility(self):
        self.assertIn("allowed.includes(normalizedCategory(place.category))", HTML)
        self.assertNotIn("allowed.some(token=>String(place.category||'').toLowerCase().includes(token))", HTML)
        for category in ("'restaurant'","'bakery'","'fast_food'","'station'","'bus_stop'"):
            self.assertIn(category, HTML)
        self.assertIn("function updateBasemapPoiVisibility()", HTML)
        self.assertIn("const isPoi=sourceLayer==='poi'||sourceLayer==='pois'", HTML)
        self.assertIn("map.setLayoutProperty(layer.id,'visibility','none')", HTML)
        self.assertIn("updateBasemapPoiVisibility();", HTML)

    def test_search_and_detail_use_optional_metadata(self):
        for value in (
            "place.address", "place.opening_hours", "place.cuisine",
            "place.phone", "place.website", "place.wheelchair_description",
            "p.address,p.cuisine,p.opening_hours",
        ):
            self.assertIn(value, HTML)
        for key in ("placeAddress", "placeHours", "placeCuisine", "placeWebsite"):
            self.assertGreaterEqual(HTML.count(key+":"),7)

    def test_regional_explorer_and_rheinfels_preview(self):
        for marker in (
            'id="pilot-region"', 'value="st-goar-rheinfels"',
            'id="rheinfels-plan"', 'id="rheinfels-plan-notice"',
            'id="rheinfels-plan-entries"',
            "activeRegion='st-goar-rheinfels'",
            "function renderDesignPreview(data)",
            "function refreshDesignPreview(region=activeRegion)",
            "loadGeneration=0", "generation!==loadGeneration",
            "/api/places?fast=true&region=",
            "/api/design-preview?region=",
            "if(activeRegion!==region)return",
            "feature.kind.replaceAll('_',' ')",
        ):
            self.assertIn(marker, HTML)
        self.assertIn("if(activeRegion!=='st-goar-rheinfels')", HTML)
        self.assertIn("source=data?.source", HTML)

    def test_audit_controls_and_boundary(self):
        for marker in ('id="audit-panel"', 'id="audit-area"', 'id="audit-kind"',
                       'id="audit-boundary"', 'id="audit-stats"',
                       "/api/rheinfels-audit", "function updateAuditBoundary()",
                       "research-boundary-line", "Not field verified"):
            self.assertIn(marker, HTML)

    def test_unified_map_layers_and_detail_scope(self):
        for marker in ('id="unified-layers"', 'id="unified-area"', 'id="unified-gradients"',
                       'id="unified-poi"', 'id="unified-image"', 'id="unified-evidence"',
                       "/api/local-plan/unified", "manual_overview_raster_trace",
                       "extracted_pdf_highlight_outline", "function draftHit(point)",
                       "function focusDraft()", "function draftFilter(",
                       "unverified_draft_alignment", "DRAFT_AREA_WORDS"):
            self.assertIn(marker, HTML)

    def test_research_scope_labels(self):
        self.assertIn('Bacharach (exploratory preview)', HTML)
        self.assertIn('St. Goar · Burg Rheinfels (research pilot)', HTML)
        self.assertIn("const regionLabels=researchRegions[lang]||researchRegions.en;", HTML)
        for language in ("en", "de", "el", "sq", "it", "es", "fr"):
            self.assertIn(language + ":[", HTML.split("const researchRegions = {", 1)[1].split("};", 1)[0])

    def test_rheinfels_warning_translated_in_seven_languages(self):
        for key in (
            'pilotRegion', 'designTitle', 'designNotice',
            'designSlopes', 'designStatus', 'designUnpinned',
        ):
            self.assertGreaterEqual(HTML.count(key+":"), 7)

    @unittest.skipUnless(shutil.which("node"), "Node.js not installed")
    def test_javascript_module_syntax(self):
        match = re.search(r'<script type="module">(.*?)</script>', HTML, flags=re.S)
        self.assertIsNotNone(match, "Frontend module script must exist")
        with tempfile.TemporaryDirectory() as folder:
            target = Path(folder) / "frontend.mjs"
            target.write_text(match.group(1), encoding="utf-8")
            result = subprocess.run(["node", "--check", str(target)],
                                    capture_output=True, text=True, check=False)
            self.assertEqual(result.returncode, 0, result.stderr)

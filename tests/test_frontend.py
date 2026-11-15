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
        self.assertIn('center: CENTER, zoom: 15.1, pitch: 0, bearing: 0', HTML)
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
        self.assertIn("localStorage.setItem('buga-language',lang)", HTML)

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

"""Tests for opt-in curated Google Maps Embed integration."""
import shutil
import subprocess
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient
import app

ROOT=Path(__file__).resolve().parents[1]
HTML=(ROOT/"static"/"index.html").read_text(encoding="utf-8")


class CuratedGoogleEmbedTests(unittest.TestCase):
    def test_public_browser_embed_config_disabled_without_key(self):
        with patch.object(app,"GOOGLE_MAPS_EMBED_API_KEY",""):
            response=TestClient(app.app).get("/api/google-embed/config")
        self.assertEqual(response.status_code,200)
        self.assertEqual(response.json(),{"enabled":False,"browser_key":None})
        self.assertEqual(response.headers["cache-control"],"no-store")

    def test_embed_browser_key_only_and_no_secret_tokens(self):
        with patch.object(app,"GOOGLE_MAPS_EMBED_API_KEY","TEST_BROWSER_KEY"):
            response=TestClient(app.app).get("/api/google-embed/config")
        self.assertEqual(response.status_code,200)
        self.assertEqual(response.json()["browser_key"],"TEST_BROWSER_KEY")
        self.assertNotIn("access_token",response.text)
        self.assertNotIn("MAPILLARY",response.text)

    def test_curated_module_is_available(self):
        response=TestClient(app.app).get("/assets/curated-google-embed.mjs")
        self.assertEqual(response.status_code,200)
        self.assertIn("javascript",response.headers["content-type"])
        self.assertIn("curatedLocations",response.text)

    def test_browser_integration_is_opt_in_and_capped(self):
        for marker in (
            'id="curated-imagery"',
            'id="curated-place-select"',
            'id="curated-show-satellite"',
            'id="curated-show-streetview"',
            'id="curated-close"',
            'id="curated-frame"',
            "fetch('/api/google-embed/config',{cache:'no-store'})",
            "openFeaturedView('streetview')",
            "openFeaturedView('satellite')",
            "map_action=pano",  # Existing external link remains in module.
        ):
            if marker=="map_action=pano":
                self.assertIn(marker,(ROOT/"static"/"google-links.mjs").read_text())
            else:
                self.assertIn(marker,HTML)
        self.assertIn("const iframe=elem('iframe'",HTML)
        self.assertIn("iframe.referrerPolicy='strict-origin-when-cross-origin'",HTML)
        self.assertIn("refreshFeaturedPlaces();",HTML)
        self.assertNotIn("new maplibregl.Marker(",HTML)

    def test_new_ui_labels_in_all_languages(self):
        for key in (
            "curatedTitle","curatedPlace","curatedSatellite","curatedStreet",
            "curatedClose","curatedSetup","curatedReady","curatedWarning",
        ):
            self.assertGreaterEqual(HTML.count(key+":"),7)

    def test_google_is_primary_in_place_details_with_explicit_mapillary_option(self):
        for marker in (
            'id="street-button"',
            'id="street-satellite-button"',
            'id="street-mapillary-button"',
            'id="street-close-button"',
            'id="street-external"',
            "function showGooglePlace(mode)",
            "function mapillaryPhoto()",
            "openFeaturedView('streetview')",
            "showGooglePlace('streetview')",
            "showGooglePlace('satellite')",
            "googlePanoramaUrl(place.lat,place.lon)",
            "googleMapsUrl(place.lat,place.lon,18)",
            "if(!googleEmbedConfig)await fetchGoogleEmbedConfig()",
            "const url=embedUrl({",
            "frame.referrerPolicy='strict-origin-when-cross-origin'",
            "frame.loading='eager'",
            "if(id!==imagesRequest||selected!==place)return",
        ):
            self.assertIn(marker,HTML)
        self.assertIn("addEventListener('click',mapillaryPhoto)",HTML)
        self.assertNotIn("async function photo()",HTML)
        self.assertNotIn("$('street-button').onclick=photo",HTML)
        self.assertNotIn("View Mapillary instead</button>\n            <div",HTML)

    def test_google_imagery_details_translated_to_seven_languages(self):
        for key in (
            'streetGoogleButton','streetSatellite','streetMapillary',
            'streetClose','streetExternalGoogle','streetExternalSatellite',
            'streetGoogleLoading','streetGoogleSetup','streetGoogleNotice',
            'streetGoogleError','streetGoogleAlternative','streetInvalid'
        ):
            self.assertGreaterEqual(HTML.count(key+":"),7)

    @unittest.skipUnless(shutil.which("node"),"Node.js not available")
    def test_curated_node_suite(self):
        result=subprocess.run(
            ["node","--test",str(ROOT/"tests"/"curated_google_embed.test.mjs")],
            capture_output=True,text=True,check=False)
        self.assertEqual(result.returncode,0,result.stdout+"\n"+result.stderr)


if __name__=="__main__":
    unittest.main()

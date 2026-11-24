"""Checks for the independent, user-initiated Google Places UI Kit panel."""
import shutil
import subprocess
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

import app

ROOT=Path(__file__).resolve().parents[1]
HTML=(ROOT/"static"/"index.html").read_text(encoding="utf-8")

class GooglePlacesUiKitTests(unittest.TestCase):
    def test_no_browser_key_by_default(self):
        with patch.object(app,"GOOGLE_PLACES_UI_KIT_API_KEY",""):
            result=TestClient(app.app).get('/api/google-places/config')
        self.assertEqual(result.status_code,200)
        self.assertEqual(result.json(),{"enabled":False,"browser_key":None})
        self.assertEqual(result.headers['cache-control'],'no-store')

    def test_separate_api_key_only_for_ui_kit(self):
        with patch.object(app,"GOOGLE_PLACES_UI_KIT_API_KEY","TEST_PUBLIC_RESTRICTED_KEY"):
            response=TestClient(app.app).get('/api/google-places/config')
        self.assertEqual(response.status_code,200)
        self.assertEqual(response.json()['browser_key'],'TEST_PUBLIC_RESTRICTED_KEY')
        self.assertNotIn('MAPILLARY',response.text)
        self.assertNotIn('ACCESSIBILITY_CLOUD',response.text)

    def test_module_endpoint(self):
        client=TestClient(app.app)
        response=client.get('/assets/google-places-uikit.mjs')
        self.assertEqual(response.status_code,200)
        self.assertIn('javascript',response.headers['content-type'])
        self.assertIn('loadPlacesUiKit',response.text)

    def test_independent_google_place_selection_and_attribution(self):
        for fragment in (
            'id="google-accessibility"',
            'id="google-places-check"',
            'id="google-places-close"',
            'id="google-places-results"',
            "async function showGooglePlaces()",
            "function clearGooglePlaces()",
            "fetch('/api/google-places/config',{cache:'no-store'})",
            "await loadPlacesUiKit(config.browser_key,lang)",
            "googlePlacesElement('gmp-place-search',container)",
            "googlePlacesElement('gmp-place-text-search-request',search)",
            "googlePlacesElement('gmp-place-details',container)",
            "googlePlacesElement('gmp-place-details-place-request',details)",
            "googlePlacesElement('gmp-place-accessible-entrance-icon',contents)",
            "googlePlacesElement('gmp-place-feature-list',contents)",
            "googlePlacesElement('gmp-place-attribution',contents)",
            "search.addEventListener('gmp-select',async event=>",
            "validGoogleSelection(event.place)",
            "target.place=matchedId",
            "request.textQuery=query",
        ):
            self.assertIn(fragment,HTML)
        self.assertIn('clearGooglePlaces();\n      selected=place;',HTML)
        self.assertIn("if(id!==googlePlacesRequest||place!==selected||region!==activeRegion)return;",HTML)
        self.assertNotIn('accessibilityOptions',HTML)

    def test_translations_seven_languages(self):
        for key in (
            'placesTitle','placesDescription','placesCheck','placesClose',
            'placesLoading','placesSetup','placesChoose','placesReview',
            'placesError','placesMismatch','placesCaution'
        ):
            self.assertGreaterEqual(HTML.count(key+':'),7)

    @unittest.skipUnless(shutil.which('node'),'Node not installed')
    def test_javascript_ui_kit_matching(self):
        for script in ['static/google-places-uikit.mjs']:
            result=subprocess.run(
                ['node','--check',str(ROOT/script)],
                capture_output=True,text=True,check=False)
            self.assertEqual(result.returncode,0,result.stderr)
        result=subprocess.run(
            ['node','--test',str(ROOT/'tests'/'google_places_uikit.test.mjs')],
            capture_output=True,text=True,check=False)
        self.assertEqual(result.returncode,0,result.stdout+'\n'+result.stderr)


if __name__=='__main__':
    unittest.main()

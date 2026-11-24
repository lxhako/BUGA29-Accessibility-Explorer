"""Checks for the optional, user-initiated Google Maps imagery links."""
import shutil
import subprocess
import unittest
from pathlib import Path

from fastapi.testclient import TestClient
import app

ROOT=Path(__file__).resolve().parents[1]
HTML=(ROOT/"static"/"index.html").read_text(encoding="utf-8")

class GoogleImageryLinksTests(unittest.TestCase):
    def test_street_and_satellite_link_controls_exist(self):
        for marker in (
            'id="google-imagery-menu"',
            'id="google-satellite"',
            'id="google-panorama"',
            'id="google-details-notice"',
            "googleMapsUrl(place.lat,place.lon,18)",
            "googlePanoramaUrl(place.lat,place.lon)",
            "map.on('moveend',updateGoogleLinks)",
            "googleMapsUrl(p.lat,p.lng,zoom)",
            "googlePanoramaUrl(p.lat,p.lng)",
            "import {googleMapsUrl,googlePanoramaUrl} from '/assets/google-links.mjs'",
        ):
            self.assertIn(marker,HTML)

    def test_no_pdf_upload_or_unused_studio_present(self):
        for removed in ('id="plan-workbench-file"',
                        'id="rheinfels-workbench"',
                        "initPlanWorkbench",
                        "planWorkbench?.",
                        "pdfjs-dist@"):
            self.assertNotIn(removed,HTML)
        self.assertIn('id="rheinfels-plan"',HTML)

    def test_google_link_labels_in_seven_languages(self):
        for key in ('googleSatellite','googleStreet','googleImagery',
                    'googleExternal','googleAvailability'):
            self.assertGreaterEqual(HTML.count(key+':'),7)

    def test_asset_is_served_without_exposing_old_pdf_modules(self):
        client=TestClient(app.app)
        response=client.get('/assets/google-links.mjs')
        self.assertEqual(response.status_code,200)
        self.assertIn('javascript',response.headers['content-type'])
        self.assertIn('googlePanoramaUrl',response.text)
        for path in ('/assets/plan-workbench.mjs','/assets/geo-calibration.mjs'):
            self.assertEqual(client.get(path).status_code,404)

    @unittest.skipUnless(shutil.which("node"),"Node.js is not installed")
    def test_node_deep_links(self):
        result=subprocess.run(['node','--test',str(ROOT/'tests'/'google_links.test.mjs')],
                              capture_output=True,text=True,check=False)
        self.assertEqual(result.returncode,0,result.stdout+'\n'+result.stderr)


if __name__=='__main__':
    unittest.main()

import unittest
import shutil
import subprocess
from pathlib import Path
from fastapi.testclient import TestClient
import app

class GoogleFirstTests(unittest.TestCase):
    def test_new_home_and_legacy(self):
        client=TestClient(app.app)
        self.assertIn('/assets/google-first.mjs',client.get('/').text)
        self.assertEqual(client.get('/legacy').status_code,200)
        code=client.get('/assets/google-first.mjs').text
        for value in ('widget.places','request.place=id','gmp-place-nearby-search-request','/api/google-usage/reserve','gmp-requesterror'):
            self.assertIn(value,code)
        self.assertNotIn('/api/places?',code)
        self.assertNotIn('uniqueNearbyMatch',code)

    @unittest.skipUnless(shutil.which("node"), "Node.js is not installed")
    def test_new_module_syntax(self):
        target=Path(__file__).resolve().parents[1]/"static"/"google-first.mjs"
        result=subprocess.run(["node","--check",str(target)],capture_output=True,text=True)
        self.assertEqual(result.returncode,0,result.stderr)

    def test_clusters_and_single_place_view(self):
        code=TestClient(app.app).get('/assets/google-first.mjs').text
        for value in ("function refreshClusters()", "items.length", "map.on('moveend',refreshClusters)", "className='map-marker single-marker'", "$('results').hidden=true", "$('results').hidden=false", "zoom:Math.max(18,map.getZoom())"):
            self.assertIn(value,code)

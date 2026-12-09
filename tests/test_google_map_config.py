import unittest
from unittest.mock import patch
from fastapi.testclient import TestClient
import app

class GoogleMapConfigTests(unittest.TestCase):
    def test_optional_browser_key(self):
        client = TestClient(app.app)
        with patch.object(app, "GOOGLE_MAPS_JS_API_KEY", ""):
            self.assertEqual(client.get("/api/google-map/config").json(), {"enabled": False, "browser_key": None})
        with patch.object(app, "GOOGLE_MAPS_JS_API_KEY", "browser-test-key"):
            response = client.get("/api/google-map/config")
            self.assertEqual(response.json(), {"enabled": True, "browser_key": "browser-test-key"})
            self.assertEqual(response.headers["cache-control"], "no-store")

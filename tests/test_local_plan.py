"""The retired architectural preview must not remain reachable."""
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient
import app

ROOT = Path(__file__).resolve().parents[1]


class CadOnlyMapTests(unittest.TestCase):
    def test_previous_preview_routes_removed(self):
        client = TestClient(app.app, base_url="http://localhost", client=("127.0.0.1", 50000))
        for url in ("/castle-plan", "/api/local-plan/manifest", "/api/local-plan/unified",
                    "/api/local-plan/image/audit-00.png", "/api/design-preview",
                    "/api/rheinfels-audit", "/assets/plan-alignment.mjs"):
            self.assertEqual(client.get(url).status_code, 404, url)
        self.assertEqual(client.get("/legacy", follow_redirects=False).headers["location"], "/map")
        with patch.object(app, "REACT_DIST", ROOT / "nonexistent-test-build"):
            self.assertIn("Build the React frontend", client.get("/").text)

    def test_current_react_map_only_uses_cad_and_community(self):
        ui = (ROOT / "frontend/src/App.tsx").read_text(encoding="utf-8")
        mapping = (ROOT / "frontend/src/CastleMap.tsx").read_text(encoding="utf-8")
        self.assertIn("/api/local-cad/rheinfels", ui)
        self.assertIn("cad-survey", mapping)
        for marker in ("/api/local-plan/", "/castle-plan", "plan-routes",
                       "plan-barriers", "plan-image", "Audit sheet", "Source annotations"):
            self.assertNotIn(marker, ui + mapping)

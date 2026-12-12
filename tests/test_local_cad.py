"""Regression checks for the fixed, loopback-only automatic CAD endpoint."""
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient
import app


class LocalCadTests(unittest.TestCase):
    def test_local_file_only_and_cache_controls(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "rheinfels.geojson"
            local = TestClient(app.app, base_url="http://localhost", client=("127.0.0.1", 50000))
            remote = TestClient(app.app, base_url="http://localhost", client=("192.0.2.1", 50000))
            external = TestClient(app.app, base_url="http://example.test", client=("127.0.0.1", 50000))
            endpoint = "/api/local-cad/rheinfels"
            with patch.object(app, "LOCAL_CAD_FILE", path):
                self.assertEqual(local.get(endpoint).status_code, 404)
                data = {"type": "FeatureCollection", "metadata": {"status": "unverified_geometry"}, "features": []}
                path.write_text(json.dumps(data), encoding="utf-8")
                result = local.get(endpoint)
                self.assertEqual(result.status_code, 200)
                self.assertEqual(result.json(), data)
                self.assertEqual(result.headers["cache-control"], "no-store")
                self.assertEqual(result.headers["cross-origin-resource-policy"], "same-origin")
                self.assertEqual(remote.get(endpoint).status_code, 403)
                self.assertEqual(external.get(endpoint).status_code, 403)
                self.assertEqual(local.get("/api/local-cad/other").status_code, 404)
                with patch.object(app, "LOCAL_CAD_MAX_BYTES", 1):
                    self.assertEqual(local.get(endpoint).status_code, 413)

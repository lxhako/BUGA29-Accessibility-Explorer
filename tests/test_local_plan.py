"""Local plan viewer and private asset access regression checks."""
import json
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient
import app

ROOT = Path(__file__).resolve().parents[1]


class LocalPlanTests(unittest.TestCase):
    def test_local_viewer_and_map_routes(self):
        client = TestClient(app.app)
        self.assertIn("Architectural accessibility", client.get("/castle-plan").text)
        self.assertIn("unified-layers", client.get("/map").text)
        self.assertEqual(client.get("/assets/plan-alignment.mjs").status_code, 200)

    def test_local_assets_guard_and_default_route(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            (root / "manifest.json").write_text(json.dumps({"version": 1}), encoding="utf-8")
            (root / "audit-00.png").write_bytes(b"test")
            with patch.object(app, "LOCAL_PLAN_DIR", root):
                remote = TestClient(app.app, base_url="http://localhost", client=("192.0.2.1", 50000))
                self.assertEqual(remote.get("/api/local-plan/manifest").status_code, 403)
                self.assertEqual(remote.get("/api/local-plan/unified").status_code, 403)
                local = TestClient(app.app, base_url="http://localhost", client=("127.0.0.1", 50000))
                self.assertEqual(local.get("/api/local-plan/manifest").status_code, 200)
                self.assertEqual(local.get("/api/local-plan/unified").status_code, 422)
                self.assertEqual(local.get("/api/local-plan/manifest").headers["cache-control"], "no-store")
                self.assertEqual(local.get("/api/local-plan/image/audit-00.png").status_code, 200)
                self.assertEqual(local.get("/api/local-plan/image/manifest.json").status_code, 404)
                self.assertEqual(local.get("/", follow_redirects=False).status_code, 200)
                self.assertIn("unified-layers", local.get("/").text)
                self.assertIn("unified-layers", local.get("/map").text)

    @unittest.skipUnless(shutil.which("node"), "Node.js not installed")
    def test_javascript_alignment_and_viewer_syntax(self):
        subprocess.run(["node", "--test", str(ROOT / "tests" / "plan_alignment.test.mjs")], check=True)
        page = (ROOT / "static" / "castle-plan.html").read_text(encoding="utf-8")
        script = page.split('<script type="module">', 1)[1].split("</script>", 1)[0]
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "viewer.mjs"
            path.write_text(script, encoding="utf-8")
            subprocess.run(["node", "--check", str(path)], check=True)


if __name__ == "__main__":
    unittest.main()

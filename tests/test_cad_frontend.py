import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class CadFrontendTests(unittest.TestCase):
    def test_overlay_is_local_and_regional(self):
        html = (ROOT / "static/index.html").read_text(encoding="utf-8")
        module = (ROOT / "static/rheinfels-cad.mjs").read_text(encoding="utf-8")
        for marker in ('id="cad-panel"', 'id="cad-file"', 'cadOverlay.updateLanguage()', 'cadOverlay.updateRegion()'):
            self.assertIn(marker, html)
        self.assertIn("file.text()", module)
        self.assertNotIn("fetch(", module)
        self.assertIn("region()===REGION", module)

    @unittest.skipUnless(shutil.which("node"), "Node.js not installed")
    def test_cad_module(self):
        result = subprocess.run(["node", "--test", str(ROOT / "tests/rheinfels_cad.test.mjs")],
                                capture_output=True, text=True, check=False)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

"""Contract and JS checks for the local Rheinfels GIS-plan studio."""
import shutil
import subprocess
import unittest
from pathlib import Path

from fastapi.testclient import TestClient

import app

ROOT=Path(__file__).resolve().parents[1]
HTML=(ROOT/"static"/"index.html").read_text(encoding="utf-8")


class PlanWorkbenchTests(unittest.TestCase):
    def test_script_endpoints_are_explicitly_allowlisted(self):
        client=TestClient(app.app)
        for name in ("geo-calibration.mjs","plan-workbench.mjs"):
            response=client.get("/assets/"+name)
            self.assertEqual(response.status_code,200)
            self.assertIn("javascript",response.headers["content-type"])
        for name in ("../.env","app.py","favicon.svg","unknown.js"):
            self.assertEqual(client.get("/assets/"+name).status_code,404)

    def test_sidebar_studio_and_separate_draft_markers(self):
        for marker in (
            'id="rheinfels-workbench"',
            'id="plan-workbench-file"',
            'id="plan-workbench-canvas"',
            'id="plan-preview-scale"',
            'id="plan-anchor-list"',
            'id="plan-add-anchor"',
            'id="plan-entry-select"',
            'id="plan-add-point"',
            'id="plan-start-path"',
            'id="plan-finish-path"',
            'id="plan-export-geojson"',
            'id="plan-export-project"',
            'id="plan-import-project"',
            "planWorkbench?.setVisible(target==='st-goar-rheinfels')",
        ):
            self.assertIn(marker,HTML)
        script=(ROOT/"static"/"plan-workbench.mjs").read_text(encoding="utf-8")
        self.assertIn("type:'image'",script)
        self.assertIn("raster-opacity",script)
        self.assertIn("unverified_plan_digitization",script)
        self.assertIn("pdfjs-dist@",script)
        self.assertIn("localStorage.setItem",script)
        self.assertNotIn("fetch('/api/",script)

    @unittest.skipUnless(shutil.which("node"), "Node.js is not installed")
    def test_javascript_validation_and_module_tests(self):
        for path in ("static/geo-calibration.mjs","static/plan-workbench.mjs"):
            result=subprocess.run(["node","--check",str(ROOT/path)],
                                  capture_output=True,text=True,check=False)
            self.assertEqual(result.returncode,0,result.stderr)
        result=subprocess.run(["node","--test",str(ROOT/"tests"/"plan_calibration.test.mjs")],
                              capture_output=True,text=True,check=False)
        self.assertEqual(result.returncode,0,result.stdout+"\n"+result.stderr)


if __name__=="__main__":
    unittest.main()

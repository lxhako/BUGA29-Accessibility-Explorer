"""Regression tests for the source-specific local unified plan registration."""
import collections
import json
import math
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

import app
from unified_plan import DETAIL_REGISTRATIONS, build_unified_draft, gradient_label, visual_check_error


def sample_manifest():
    def markers(ids):
        return [
            {"id": ident, "kind": "route" if ident.startswith("B") else "barrier",
             "note": "Check 7.1 % slope and 6–19 % section", "x": 200, "y": 250}
            for ident in ids
        ]

    def shapes(count):
        return [{"kind": "route" if i % 2 else "barrier",
                 "d": "M 100 100 L 120 110 L 130 100 Z"} for i in range(count)]

    overview = {
        "id": "audit-00", "page": 1, "title": "Overview",
        "width": 888.0597, "height": 978.3709,
        "markers": markers([f"B{i}" for i in range(1, 6)] + [f"R{i}" for i in range(1, 8)]),
        "shapes": shapes(28),
    }
    sheets = [overview]
    for index, (area, width, height, count, shape_count, _, _) in enumerate(DETAIL_REGISTRATIONS, 1):
        ids = [f"{i:02}" for i in range(1, count+1)]
        if index == 2:
            ids[-1] = "B1"
        sheets.append({"id": area, "page": index+1, "title": f"Area {index}",
                       "width": width, "height": height,
                       "markers": markers(ids), "shapes": shapes(shape_count)})
    sheets.append({"id": "ref-05-00", "title": "Rheinfels_Wegemarierung", "image": "ref-05-00.png",
                   "width": 3370, "height": 2384})
    return {"version": 1, "audit_source": "Rheinfels_Barrier-Free_Audit_Full-Map_00-07 (1).pdf",
            "sheets": sheets}


class UnifiedPlanTests(unittest.TestCase):
    def test_source_registration_and_all_detail_sheets(self):
        value = build_unified_draft(sample_manifest())
        self.assertEqual(value["verification"], "unverified_draft_alignment")
        self.assertAlmostEqual(visual_check_error(), 1.97, places=2)
        self.assertEqual(len(value["areas"]), 8)
        self.assertFalse(value["omitted_areas"])
        self.assertEqual(value["reference_overlay"]["image"], "ref-05-00.png")
        self.assertEqual(value["reference_overlay"]["holdout_inliers"], 458)
        features = value["features"]["features"]
        self.assertEqual(len(features), 120)
        self.assertEqual(len({f["id"] for f in features}), 120)
        self.assertEqual(collections.Counter(f["properties"]["method"] for f in features),
                         {"manual_overview_raster_trace": 9, "extracted_pdf_label": 40,
                          "extracted_pdf_highlight_outline": 71})
        self.assertEqual(collections.Counter(f["properties"]["page"] for f in features
                                            if f["geometry"]["type"] == "Point"),
                         {1: 12, 2: 3, 3: 5, 4: 4, 5: 4, 6: 4, 7: 4, 8: 4})
        for f in features:
            self.assertEqual(f["properties"]["verification"], "unverified_draft_alignment")
            coords = [f["geometry"]["coordinates"]] if f["geometry"]["type"] == "Point" else f["geometry"]["coordinates"]
            for lon, lat in coords:
                self.assertTrue(math.isfinite(lon) and math.isfinite(lat))
                self.assertLess(abs(lon-7.7046), .004)
                self.assertLess(abs(lat-50.1543), .004)
        for area in value["areas"][1:]:
            q = area["match_quality"]
            self.assertGreater(q["holdout_inliers"]/q["holdout_matches"], .85)
            self.assertLess(q["holdout_median_overview_pixels"], .35)

    def test_unknown_provider_category_is_not_guessed(self):
        from phase1 import normalize_category
        self.assertEqual(normalize_category("undefined"), "other")
        self.assertEqual(normalize_category(None), "other")
        self.assertEqual(normalize_category("bus-stop"), "bus_stop")

    def test_gradients_are_source_values_not_inferred(self):
        self.assertEqual(gradient_label("6–19 % and 8.6 % strip"), "6–19% / 8.6%")
        self.assertEqual(gradient_label("Stairs, about 3 m rise"), "")

    def test_mismatched_detail_is_omitted_but_overview_remains(self):
        manifest = sample_manifest()
        manifest["sheets"][3]["width"] = 1
        value = build_unified_draft(manifest)
        self.assertEqual(value["omitted_areas"], ["audit-03"])
        self.assertEqual(len(value["areas"]), 7)
        self.assertFalse(any(f["properties"]["area"] == "audit-03" for f in value["features"]["features"]))
        manifest["sheets"][0]["width"] = 1
        with self.assertRaises(ValueError):
            build_unified_draft(manifest)

    def test_unified_api_local_only_and_missing_assets(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            with patch.object(app, "LOCAL_PLAN_DIR", root):
                local = TestClient(app.app, base_url="http://localhost", client=("127.0.0.1", 50000))
                remote = TestClient(app.app, base_url="http://localhost", client=("192.0.2.1", 50000))
                self.assertEqual(local.get("/api/local-plan/unified").status_code, 404)
                self.assertEqual(remote.get("/api/local-plan/unified").status_code, 403)
                (root/"manifest.json").write_text(json.dumps(sample_manifest()), encoding="utf-8")
                response = local.get("/api/local-plan/unified")
                self.assertEqual(response.status_code, 200)
                self.assertEqual(response.headers["cache-control"], "no-store")
                self.assertEqual(len(response.json()["features"]["features"]), 120)


if __name__ == "__main__":
    unittest.main()

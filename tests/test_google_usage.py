import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from concurrent.futures import ThreadPoolExecutor
import app

class GoogleUsageTests(unittest.TestCase):
    def test_persistent_atomic_limit(self):
        with tempfile.TemporaryDirectory() as folder, patch.dict("os.environ", {"BUGA_GOOGLE_USAGE_DB": str(Path(folder)/"usage.sqlite3")}), patch.object(app, "GOOGLE_QUERY_LIMIT", 3):
            self.assertEqual(app.google_usage()["used"], 0)
            with ThreadPoolExecutor(max_workers=5) as pool:
                results=list(pool.map(lambda _: app.google_usage(True), range(10)))
            self.assertEqual(sum(r["allowed"] for r in results), 3)
            self.assertEqual(app.google_usage()["used"], 3)
            self.assertFalse(app.google_usage(True)["allowed"])

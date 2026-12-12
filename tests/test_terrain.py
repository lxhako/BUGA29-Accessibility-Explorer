import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from terrain import segment_estimate,enrich_network,local_terrain

class TerrainTests(unittest.TestCase):
    def test_slope_and_missing(self):
        a=(7.7046,50.1543);b=(7.705,50.1543)
        result=segment_estimate(a,b,lambda pts:[140+i*.3 for i in range(len(pts))])
        self.assertGreater(result["max_grade"],0)
        self.assertGreater(result["ascent"],0)
        self.assertEqual(result["descent"],0)
        self.assertIsNone(segment_estimate(a,b,lambda pts:[None]*len(pts)))
    def test_bridge_and_topology(self):
        network={"nodes":[{"id":1,"point":[7.7046,50.1543]},{"id":2,"point":[7.705,50.1543]},{"id":3,"point":[7.7054,50.1543]}],"ways":[{"id":9,"nodes":[1,2,3],"tags":{"highway":"footway","bridge":"yes"}}]}
        out=enrich_network(network,lambda pts:[140]*len(pts))
        self.assertEqual([w["nodes"] for w in out["ways"]],[[1,2],[2,3]])
        self.assertEqual(out["terrain"]["segments"],0)
        network["ways"][0]["tags"].pop("bridge")
        self.assertEqual(enrich_network(network,lambda pts:[140]*len(pts))["terrain"]["segments"],2)
    def test_missing_tiles(self):
        with TemporaryDirectory() as folder:
            self.assertEqual(local_terrain({"nodes":[],"ways":[]},Path(folder))["terrain"]["status"],"missing")

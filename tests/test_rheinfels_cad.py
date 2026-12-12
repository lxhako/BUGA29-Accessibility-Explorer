import importlib.util
import unittest

HAS_CAD = all(importlib.util.find_spec(name) for name in ("ezdxf", "pyproj"))


@unittest.skipUnless(HAS_CAD, "Install optional requirements-cad.txt for CAD tests")
class CadTests(unittest.TestCase):
    def test_projected_geometry_and_unknown_accessibility(self):
        import ezdxf
        from pyproj import Transformer
        from tools.rheinfels_cad import convert, inspect

        transform = Transformer.from_crs("EPSG:4326", "EPSG:25832", always_xy=True)
        x, y = transform.transform(7.7046, 50.1543)
        doc = ezdxf.new()
        doc.layers.new("survey")
        model = doc.modelspace()
        model.add_line((x, y), (x + 10, y), dxfattribs={"layer": "survey"})
        model.add_point((x, y), dxfattribs={"layer": "survey"})
        model.add_text("Unverified annotation")
        self.assertIn("survey", inspect(doc)["declared_layers"])
        data = convert(doc, "EPSG:25832", ["survey"])
        self.assertEqual(len(data["features"]), 2)
        point = data["features"][0]["geometry"]["coordinates"][0]
        self.assertAlmostEqual(point[0], 7.7046, places=6)
        self.assertAlmostEqual(point[1], 50.1543, places=6)
        self.assertTrue(all(f["properties"]["accessibility"] == "unknown" for f in data["features"]))

    def test_rejects_wrong_coordinates_and_geographic_crs(self):
        import ezdxf
        from tools.rheinfels_cad import convert
        doc = ezdxf.new()
        doc.modelspace().add_line((0, 0), (1, 1))
        with self.assertRaises(ValueError):
            convert(doc, "EPSG:25832")
        with self.assertRaises(ValueError):
            convert(doc, "EPSG:4326")


    def test_expanded_profile_keeps_raw_z_and_annotation(self):
        import ezdxf
        from pyproj import Transformer
        from tools.rheinfels_cad import convert
        x, y = Transformer.from_crs("EPSG:4326", "EPSG:25832", always_xy=True).transform(7.7046, 50.1543)
        doc = ezdxf.new()
        model = doc.modelspace()
        model.add_line((x,y,100),(x+3,y+4,101),dxfattribs={"layer":"3D________________$Tor-Tuer"})
        model.add_mtext("123.45",dxfattribs={"insert":(x,y,0),"layer":"016_25_Höhenpunkte"})
        model.add_line((x,y),(x+1,y),dxfattribs={"layer":"unrelated"})
        result = convert(doc,"EPSG:25832",profile="accessibility",annotations=True)
        self.assertEqual(len(result["features"]),2)
        line, annotation = [f["properties"] for f in result["features"]]
        self.assertEqual(line["z_values_m"],[100,101])
        self.assertEqual(line["horizontal_length_m"],5)
        self.assertEqual(annotation["annotation"],"123.45")
        self.assertNotIn("z_values_m",annotation)
        self.assertEqual(result["metadata"]["vertical_datum"],"unverified")
        self.assertEqual(result["metadata"]["skipped"]["outside_profile"],1)

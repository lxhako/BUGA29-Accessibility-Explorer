"""Convert an authorized Rheinfels survey DWG/DXF to a local map overlay.

DWG requires ODA File Converter installed locally. No network or upload.
The source CRS must be supplied by the surveyor; no accessibility inference.
"""
from __future__ import annotations

import argparse
from collections import Counter
import json
import math
import os
import tempfile
from pathlib import Path
import sys

import ezdxf
from ezdxf.addons import odafc
from ezdxf.disassemble import recursive_decompose
from ezdxf.path import make_path
from pyproj import CRS, Transformer

# Generous pilot sanity bounds, not a survey control-point validation.
BOUNDS = (7.65, 50.11, 7.76, 50.20)
LINE_TYPES = {"LINE", "LWPOLYLINE", "POLYLINE", "ARC", "CIRCLE", "ELLIPSE", "SPLINE"}
MAX_FEATURES = 100_000
MAX_VERTICES = 500_000
MAX_BYTES = 50 * 1024 * 1024

# Include the reported survey's 3D geometry and accessibility-relevant annotations.
# Full 2D wall/hidden-edge duplication is opt-in in the all profile.
PROFILE_TERMS = ('trepp', 'durchgangsh', 'höhenpunkt', 'hoehenpunkt', 'abstur',
                 'bordst', 'boardstein', 'belag', 'versie', 'schott', 'schot',
                 'tor-tuer', 'tore', 'öffnungen', 'oeffnungen', 'böschung',
                 'boeschung', 'rail', 'zaun', 'beschilderung', 'picto',
                 'ausstattung', 'gebäud', 'gebaeud', 'nebeng', 'aussen',
                 'entwäs', 'entwaess', 'schach', 'gruenf', 'pflanz', 'tga')


def in_profile(layer, profile):
    name = layer.casefold()
    return profile == 'all' or name.startswith('3d_') or any(t in name for t in PROFILE_TERMS)



def load_drawing(path: Path):
    if path.suffix.lower() == ".dxf":
        return ezdxf.readfile(path)
    if path.suffix.lower() == ".dwg":
        if not odafc.is_installed() and sys.platform == 'win32':
            for root in filter(None, (os.environ.get('ProgramFiles'), os.environ.get('ProgramFiles(x86)'))):
                candidates = sorted((Path(root) / 'ODA').glob('ODAFileConverter*/ODAFileConverter.exe'), reverse=True)
                if candidates:
                    ezdxf.options.set('odafc-addon', 'win_exec_path', str(candidates[0]))
                    if odafc.is_installed():
                        break
        if not odafc.is_installed():
            raise RuntimeError("Install ODA File Converter locally, or export the DWG as DXF.")
        return odafc.readfile(path)
    raise ValueError("Expected a DWG or DXF file.")


def inspect(doc):
    entities = list(doc.modelspace())
    return {
        "dxf_version": doc.dxfversion,
        "insunits": doc.header.get("$INSUNITS", 0),
        "modelspace_entities": dict(Counter(e.dxftype() for e in entities)),
        "modelspace_layers": dict(Counter(e.dxf.get("layer", "0") for e in entities)),
        "declared_layers": [layer.dxf.name for layer in doc.layers],
        "note": "INSUNITS and layer names are not evidence of a CRS or accessibility.",
    }


def convert(doc, source_crs: str, selected_layers=(), *, profile='all', tolerance=0.1, annotations=False, progress=False):
    if not math.isfinite(tolerance) or not 0.01 <= tolerance <= 5:
        raise ValueError('Curve tolerance must be between 0.01 and 5 metres.')
    crs = CRS.from_user_input(source_crs)
    if not crs.is_projected or not crs.axis_info or any(
        abs(axis.unit_conversion_factor - 1) > 1e-9 for axis in crs.axis_info[:2]
    ):
        raise ValueError("Source CRS must be a projected coordinate system using metres.")
    transformer = Transformer.from_crs(crs, "EPSG:4326", always_xy=True)
    features, skipped = [], Counter()
    layer_counts = Counter()
    vertex_count = 0

    def project(point):
        lon, lat = transformer.transform(point[0], point[1], errcheck=True)
        if not (math.isfinite(lon) and math.isfinite(lat)):
            raise ValueError("Non-finite coordinate")
        if not (BOUNDS[0] <= lon <= BOUNDS[2] and BOUNDS[1] <= lat <= BOUNDS[3]):
            raise ValueError("Outside Rheinfels sanity bounds")
        return [round(lon, 8), round(lat, 8)]

    # Recursively expand supported block inserts. Layer 0 in expanded blocks
    # may remain layer 0; CAD layer names are not accessibility classifications.
    for index, entity in enumerate(recursive_decompose(doc.modelspace()), 1):
        if progress and index % 5000 == 0:
            print(f'Processed {index:,} CAD entities; {len(features):,} exported', file=sys.stderr)
        kind = entity.dxftype()
        layer = str(entity.dxf.get("layer", "0"))
        if selected_layers and layer not in selected_layers:
            skipped["not_selected"] += 1
            continue
        if not selected_layers and not in_profile(layer, profile):
            skipped['outside_profile'] += 1
            continue
        is_annotation = kind in {'TEXT', 'MTEXT', 'ATTRIB'}
        if kind not in LINE_TYPES and kind != 'POINT' and not (annotations and is_annotation):
            skipped["unsupported:" + kind] += 1
            continue
        if kind == "POLYLINE" and (entity.is_polygon_mesh or entity.is_poly_face_mesh):
            skipped["unsupported:mesh"] += 1
            continue
        try:
            props = {'layer': layer, 'entity': kind, 'accessibility': 'unknown'}
            if kind == 'POINT' or is_annotation:
                if is_annotation:
                    # TEXT/ATTRIB insertion is in OCS, MTEXT insertion in WCS.
                    anchor = entity.dxf.insert
                    if kind != 'MTEXT':
                        anchor = entity.ocs().to_wcs(anchor)
                    text = entity.plain_text() if kind == 'MTEXT' else entity.dxf.text
                    props['annotation'] = str(text)[:1000]
                    props['annotation_status'] = 'raw_text_not_validated'
                else:
                    anchor = entity.dxf.location
                points = [anchor]
                coordinates = project(anchor)
                geometry = {'type': 'Point', 'coordinates': coordinates}
                count = 1
            else:
                points = list(make_path(entity).flattening(distance=tolerance, segments=4))
                coordinates = [project(p) for p in points]
                if len(coordinates) < 2:
                    skipped["degenerate"] += 1
                    continue
                geometry = {"type": "LineString", "coordinates": coordinates}
                count = len(coordinates)
                props['horizontal_length_m'] = round(sum(math.hypot(b[0]-a[0], b[1]-a[1]) for a,b in zip(points, points[1:])), 3)
            # Keep raw CAD Z separate from geographic coordinates and never infer slope.
            zs = [float(p[2]) for p in points]
            if all(math.isfinite(z) for z in zs) and (layer.casefold().startswith('3d_') or any(abs(z)>1e-8 for z in zs)):
                props['z_min_m'], props['z_max_m'] = round(min(zs), 4), round(max(zs), 4)
                props['z_values_m'] = [round(z, 4) for z in zs]
                props['z_basis'] = 'raw_cad_z_datum_unverified'
        except Exception as exc:
            skipped["geometry_error:" + kind + ":" + type(exc).__name__] += 1
            continue
        if len(features) >= MAX_FEATURES or vertex_count + count > MAX_VERTICES:
            raise ValueError("Overlay too large. Select fewer CAD layers with --layer.")
        features.append({
            "type": "Feature",
            "geometry": geometry,
            "properties": props,
        })
        layer_counts[layer] += 1
        vertex_count += count
    if not features:
        raise ValueError("No map geometry in the Rheinfels bounds. Check CRS, units and selected layers.")
    return {
        "type": "FeatureCollection",
        "metadata": {
            "source": "local CAD survey",
            "source_crs": crs.to_string(),
            "status": "unverified_geometry",
            "accessibility": "unknown",
            "layer_counts": dict(layer_counts),
            "skipped": dict(skipped),
            "vertices": vertex_count,
            "profile": profile,
            "curve_tolerance_m": tolerance,
            "annotations": sum('annotation' in f['properties'] for f in features),
            "features_with_raw_z": sum('z_values_m' in f['properties'] for f in features),
            "vertical_datum": "unverified",
        },
        "features": features,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("drawing", type=Path)
    parser.add_argument("--inspect", action="store_true", help="List layers and units without exporting.")
    parser.add_argument("--source-crs", help="Confirmed projected CRS, e.g. EPSG:25832.")
    parser.add_argument("--layer", action="append", default=[], help="Export only this layer; repeatable.")
    parser.add_argument('--profile', choices=('all','accessibility'), default='all', help='Accessibility profile prioritizes 3D and infrastructure layers; all includes dense 2D walls.')
    parser.add_argument('--tolerance', type=float, default=0.1, help='Curve flattening tolerance in metres (0.01–5).')
    parser.add_argument('--annotations', action='store_true', help='Include raw TEXT/MTEXT/ATTRIB anchor points and text.')
    parser.add_argument("--output", type=Path, default=Path("data/cad/rheinfels.geojson"))
    args = parser.parse_args()
    if not args.inspect and not args.source_crs:
        parser.error("--source-crs is required for conversion; confirm with the surveyor.")
    if not args.inspect and args.output.suffix.lower() != ".geojson":
        parser.error("--output must end with .geojson")
    try:
        doc = load_drawing(args.drawing)
        if args.inspect:
            print(json.dumps(inspect(doc), ensure_ascii=False, indent=2))
            return 0
        data = convert(doc, args.source_crs, args.layer, profile=args.profile, tolerance=args.tolerance, annotations=args.annotations, progress=True)
        payload = json.dumps(data, ensure_ascii=False, allow_nan=False, separators=(",", ":"))
        if len(payload.encode("utf-8")) > MAX_BYTES:
            raise ValueError("Overlay exceeds 50 MiB; select fewer layers.")
        args.output.parent.mkdir(parents=True, exist_ok=True)
        # Atomic replacement: keep the previous working export if conversion fails.
        with tempfile.NamedTemporaryFile(mode='w', encoding='utf-8', dir=args.output.parent, suffix='.tmp', delete=False) as handle:
            temporary = Path(handle.name)
            handle.write(payload)
        try:
            temporary.replace(args.output)
        finally:
            temporary.unlink(missing_ok=True)
        print(json.dumps(data["metadata"], ensure_ascii=False, indent=2))
        print(f"Exported {len(data['features'])} features to {args.output}")
        print("Check alignment against surveyed control points before use. Accessibility remains unknown.")
        return 0
    except Exception as exc:
        print(f"CAD import failed: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())

"""Provisional Rheinfels overview registration and manual route digitization.

The control points are visually matched to the user's earlier map screenshot,
not surveyed coordinates. The local PDF-derived manifest supplies the actual
numbered labels and extracted vector outlines. No wheelchair routing is inferred.
"""
from __future__ import annotations

import math
import re

SOURCE_PREFIX = "Rheinfels_Barrier-Free_Audit_Full-Map_00-07"
PREVIEW_SIZE = (817, 900)
# Map crop: screenshot image(20261201-171653).webp resized to 1781 x 864,
# cropped at (0,160) and enlarged 2x. Its selected Am Tusculum marker provides
# the geographical anchor; the 30 m scale bar gives an approximate scale.
ANCHOR = (701.5, 479.5, 50.153779, 7.706976)
METRES_PER_PIXEL = 30 / 82
LANDMARKS = (
    ("Western outer wall corner", (49, 388), (42, 385)),
    ("Round keep foundation (Bergfried)", (414, 378), (482, 346)),
    ("Southwestern wall termination", (118, 760), (127, 815)),
    ("Small tower at southern inner wall (visual check)", (423, 549), (492, 556)),
)

# Manual centreline traces from the visible painted routes on overview page 1.
# IDs identify traces, not source barrier IDs or certified route segments.
TRACES = (
    ("barrier", "western perimeter", [(338,35),(330,45),(316,77),(311,103),(303,117),(288,132),(276,152),(260,187),(246,227),(226,268),(206,295),(176,326),(142,354),(112,383),(112,391),(138,414),(143,432),(166,450),(200,478),(233,494),(269,509),(295,520),(306,516)]),
    ("barrier", "northern and eastern perimeter", [(338,35),(351,43),(394,90),(437,136),(464,165),(470,181),(465,195),(478,213),(504,236),(541,270),(569,294),(597,317),(596,331)]),
    ("barrier", "northern branch toward inner courtyard", [(504,236),(487,249),(479,264),(482,281),(499,299),(518,322),(518,337)]),
    ("barrier", "inner courtyard loop", [(518,343),(496,325),(471,300),(444,264),(410,231),(389,211),(378,204),(368,210),(359,227),(342,259),(324,296),(308,328),(300,353),(299,381),(300,413),(306,432),(316,443),(343,445),(372,469),(398,481),(420,478),(444,473),(468,473),(495,454),(513,452),(548,457),(580,462),(595,468),(605,481),(606,496),(598,505),(571,512),(546,519),(530,528),(527,540),(537,546),(552,545),(585,535),(618,525),(655,504),(699,475)]),
    ("barrier", "central crossing", [(518,343),(498,372),(475,403),(458,433),(440,459),(426,474)]),
    ("route", "northern candidate branch", [(580,344),(595,335),(607,348),(620,367),(638,381),(669,402),(705,428),(732,455),(754,478),(759,485),(750,498),(731,516),(707,534),(676,548),(650,559),(624,573),(602,592),(583,613),(571,625),(535,625),(491,621),(460,610),(427,594),(396,578),(364,560),(333,541),(318,521)]),
    ("route", "main candidate approach", [(534,348),(555,360),(582,374),(615,391),(644,411),(666,434),(696,466),(722,491),(745,518),(769,548),(773,557),(768,568),(748,583),(712,611),(680,636),(648,656),(621,674),(595,687),(558,710),(527,737),(495,765),(464,793),(435,822),(399,850)]),
    ("route", "southern candidate branch", [(491,621),(481,649),(501,674),(525,698),(547,722),(570,746),(590,773)]),
    ("route", "northern candidate junction", [(620,367),(607,385)]),
)



# SIFT mutual feature matching + RANSAC affine fit on the actual local audit
# images. 25% of mutual matches were held out before fitting. The matrices
# map normalized detail-image coordinates to the 817 x 900 overview preview.
# The sub-pixel residuals measure ONLY relative image registration, not
# geographical accuracy. Do not treat these as surveyed positions.
DETAIL_REGISTRATIONS = (
    ("audit-01", 888.0597, 855.5130, 3, 4,
     ((211.597983, -0.013642, 258.453960), (-0.004720, 203.849704, 292.191049)),
     (489, 528, 161, 175, .238)),
    ("audit-02", 888.0597, 888.0597, 5, 10,
     ((192.374023, .009632, 277.660921), (-.007665, 192.399693, 215.391296)),
     (505, 544, 170, 181, .276)),
    ("audit-03", 888.0597, 729.0517, 4, 4,
     ((257.784348, .021354, 431.572890), (-.028920, 211.688504, 346.126836)),
     (478, 519, 150, 173, .310)),
    ("audit-04", 888.0597, 852.5373, 4, 5,
     ((230.826982, -.030963, 420.034378), (-.048595, 221.548422, 191.523479)),
     (392, 425, 127, 141, .284)),
    ("audit-05", 759.5745, 1190.0, 4, 7,
     ((216.022779, -.004922, 92.225161), (.001715, 338.404441, 180.550573)),
     (467, 471, 153, 157, .006)),
    ("audit-06", 888.0597, 715.7774, 4, 5,
     ((496.097129, .020963, 335.455960), (-.023306, 399.828874, 515.460492)),
     (1421, 1491, 472, 496, .327)),
    ("audit-07", 888.0597, 718.9055, 4, 8,
     ((465.266376, -.017431, 189.404209), (-.063216, 376.648054, 19.414919)),
     (788, 833, 260, 277, .252)),
)


def gradient_label(note):
    """Only copy explicitly documented percentages; do not infer slope grades."""
    values = re.findall(r"(\d+(?:[.,]\d+)?(?:[–-]\d+(?:[.,]\d+)?)?)\s*%", str(note))
    return " / ".join(value + "%" for value in values)


def relative_geo(x, y, width, height, matrix):
    u, v = x / width, y / height
    return geo(*(row[0] * u + row[1] * v + row[2] for row in matrix))


def crop_geo(x, y):
    """Approximate north-up screenshot pixels to longitude and latitude."""
    px, py = x / 2, y / 2 + 160
    ax, ay, lat, lon = ANCHOR
    metres_per_degree = 6371000 * math.pi / 180
    return [
        lon + (px - ax) * METRES_PER_PIXEL / (metres_per_degree * math.cos(math.radians(lat))),
        lat - (py - ay) * METRES_PER_PIXEL / metres_per_degree,
    ]


def transform(x, y):
    """Three visual controls; the fourth is held out from the fit."""
    _, p, q = LANDMARKS[0]
    _, p2, q2 = LANDMARKS[1]
    _, p3, q3 = LANDMARKS[2]
    u = (p2[0] - p[0], p2[1] - p[1])
    v = (p3[0] - p[0], p3[1] - p[1])
    det = u[0] * v[1] - u[1] * v[0]
    a = ((x - p[0]) * v[1] - (y - p[1]) * v[0]) / det
    b = (u[0] * (y - p[1]) - u[1] * (x - p[0])) / det
    return [q[i] + a * (q2[i] - q[i]) + b * (q3[i] - q[i]) for i in range(2)]


def geo(x, y):
    return crop_geo(*transform(x, y))


def visual_check_error():
    _, p, q = LANDMARKS[3]
    projected = transform(*p)
    return math.hypot(projected[0] - q[0], projected[1] - q[1]) * METRES_PER_PIXEL / 2


def build_unified_draft(manifest):
    if not isinstance(manifest, dict):
        raise ValueError("Invalid local plan manifest")
    source = manifest.get("audit_source", "")
    if manifest.get("version") != 1 or not source.startswith(SOURCE_PREFIX):
        raise ValueError("This registration is specific to the supplied Rheinfels audit")
    sheet = next((s for s in manifest.get("sheets", []) if s.get("id") == "audit-00"), None)
    if not sheet or sheet.get("page") != 1:
        raise ValueError("Audit overview is missing")
    width, height = float(sheet["width"]), float(sheet["height"])
    if abs(width - 888.0597) > .2 or abs(height - 978.3709) > .2:
        raise ValueError("Audit overview has different drawing dimensions")
    expected = {f"B{i}" for i in range(1, 6)} | {f"R{i}" for i in range(1, 8)}
    markers = sheet.get("markers", [])
    if len(markers) != len(expected) or {m.get("id") for m in markers} != expected:
        raise ValueError("Audit overview labels do not match the registration")
    if len(sheet.get("shapes", [])) != 28:
        raise ValueError("Audit overview highlights do not match the registration")

    def feature(ident, kind, geometry_type, coordinates, note, method, area="overview",
                page=1, title="Overview", label=None):
        if kind not in {"barrier", "route"}:
            raise ValueError("Unknown source annotation kind")
        return {
            "type": "Feature", "id": ident,
            "properties": {"id": ident, "label": label or ident, "kind": kind, "note": str(note),
                           "source": source, "page": page, "method": method,
                           "area": area, "area_title": title,
                           "gradient_label": gradient_label(note) if geometry_type == "Point" else "",
                           "registration": "visual_screenshot" if area == "overview" else "relative_image_affine",
                           "verification": "unverified_draft_alignment"},
            "geometry": {"type": geometry_type, "coordinates": coordinates},
        }

    features = []
    areas = [{"id": "overview", "title": "Overview", "page": 1,
              "corners": [geo(*p) for p in [(0,0),(817,0),(817,900),(0,900)]]}]
    omitted_areas = []

    for i, (kind, label, points) in enumerate(TRACES, 1):
        features.append(feature(f"T{i:02}", kind, "LineString", [geo(*p) for p in points],
                                f"Visually traced {label}; consult numbered source annotations for individual conditions.",
                                "manual_overview_raster_trace"))

    def extract_sheet(current, area, matrix, prefix):
        w, h = float(current["width"]), float(current["height"])
        page, title = current["page"], current["title"]
        result = []

        def pdf_geo(x, y, clip=False):
            x, y = float(x), float(y)
            tolerance = 10 if clip else .1
            if (not math.isfinite(x) or not math.isfinite(y) or
                    not (-tolerance <= x <= w+tolerance and -tolerance <= y <= h+tolerance)):
                raise ValueError("Invalid source drawing position")
            # A few PDF highlights extend slightly beyond the visible crop.
            # Clip those boundary vertices to the actual page; never extend a path.
            if clip:
                x, y = max(0, min(w, x)), max(0, min(h, y))
            return relative_geo(x, y, w, h, matrix)

        for m in current["markers"]:
            result.append(feature(prefix + m["id"], m["kind"], "Point", pdf_geo(m["x"], m["y"]),
                                  m["note"], "extracted_pdf_label", area, page, title, m["id"]))
        # Preserve source outlines rather than infer polygon topology or access ratings.
        for i, shape in enumerate(current["shapes"], 1):
            for j, part in enumerate(re.split(r"(?=M\s)", shape["d"])):
                if not part.strip():
                    continue
                if re.search(r"[CQ]", part):
                    raise ValueError("Unexpected curved source highlight")
                points = [(float(x), float(y)) for x, y in re.findall(
                    r"[ML]\s+(-?[\d.]+)\s+(-?[\d.]+)", part)]
                if len(points) < 2:
                    continue
                if points[0] != points[-1]:
                    points.append(points[0])
                result.append(feature(f"{prefix}H{i:02}-{j}", shape["kind"], "LineString",
                                      [pdf_geo(*p, clip=True) for p in points],
                                      "Source highlighted area outline; no individual accessibility rating assigned.",
                                      "extracted_pdf_highlight_outline", area, page, title))
        return result

    features.extend(extract_sheet(sheet, "overview", ((817,0,0),(0,900,0)), ""))
    for index, (area, w, h, n_markers, n_shapes, matrix, metrics) in enumerate(DETAIL_REGISTRATIONS, 1):
        current = next((s for s in manifest["sheets"] if s.get("id") == area), None)
        try:
            if (not current or current.get("page") != index+1 or
                    abs(float(current["width"])-w)>.2 or abs(float(current["height"])-h)>.2 or
                    len(current.get("markers", []))!=n_markers or len(current.get("shapes", []))!=n_shapes):
                raise ValueError("Detail sheet does not match the original registration")
            extracted = extract_sheet(current, area, matrix, f"A{index:02}-")
        except (ValueError, KeyError, TypeError):
            omitted_areas.append(area)
            continue
        features.extend(extracted)
        areas.append({"id": area, "title": current["title"], "page": index+1,
                      "corners": [relative_geo(x,y,w,h,matrix) for x,y in [(0,0),(w,0),(w,h),(0,h)]],
                      "match_quality": {
                          "method": "SIFT mutual matches, RANSAC affine, 25% holdout",
                          "training_inliers": metrics[0], "training_matches": metrics[1],
                          "holdout_inliers": metrics[2], "holdout_matches": metrics[3],
                          "holdout_median_overview_pixels": metrics[4],
                      }})

    # The student reference plan matches the audit overview much more reliably
    # than the differently rotated professional masterplan. Crop the local
    # reference raster to its common overview extent, leaving the legend out.
    reference_overlay = None
    ref = next((s for s in manifest["sheets"] if s.get("id") == "ref-05-00"), None)
    if (ref and ref.get("title") == "Rheinfels_Wegemarierung" and
            ref.get("image") == "ref-05-00.png" and
            abs(float(ref.get("width", 0))-3370)<.2 and abs(float(ref.get("height", 0))-2384)<.2):
        reference_overlay = {
            "image": "ref-05-00.png", "title": ref["title"],
            "raster_size": [2200, 1557], "crop": [70.3, 0, 1386.7, 1527.6],
            "holdout_inliers": 458, "holdout_matches": 482,
            "holdout_median_overview_pixels": .571,
            "note": "Original student path markings remain embedded in this reference drawing.",
        }
    error = visual_check_error()
    if error > 10:
        raise ValueError("Visual check exceeds provisional display threshold")
    return {
        "version": 1, "verification": "unverified_draft_alignment",
        "method": "visual_affine_registration_from_user_supplied_map_screenshot",
        "check_error_m": round(error, 2), "preview_allowed": True,
        "source": source, "source_page": 1,
        "reference": "User screenshot image(20261201-171653).webp; OpenFreeMap/OpenStreetMap map; Am Tusculum marker coordinates and 30 m scale bar.",
        "reference_landmarks": [
            {"name": name, "drawing_preview_xy": p, "map_crop_xy": q,
             "geographic_lon_lat": crop_geo(*q),
             "role": "independent_visual_check" if i == 3 else "control"}
            for i, (name, p, q) in enumerate(LANDMARKS)
        ],
        "screenshot_scale_m_per_px": METRES_PER_PIXEL,
        "limitations": "Visual correspondences and scale bar, not surveyed or field verified. The visual holdout residual is not absolute accuracy. Lines are manual digitizations of painted overview routes; no automatic routing or wheelchair access guarantee.",
        "corners": [geo(*p) for p in [(0,0),(817,0),(817,900),(0,900)]],
        "areas": areas, "omitted_areas": omitted_areas,
        "reference_overlay": reference_overlay,
        "features": {"type": "FeatureCollection", "features": features},
    }

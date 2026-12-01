"""Pilot areas and a conservative, non-georeferenced architecture-plan catalog.

The Rheinfels records are manually transcribed *labels*, not surveyed geometry.
Do not use them for routing, geolocation, accessibility guarantees or OSM edits.
Source document: "LP_251212_GOA_3_00_Entwurf Burg Rheinfels_DLA.pdf"
Plan title: Entwurf Burg M200, LPH 3, 04.12.2025, drawing DLA_GOA_3_LP_01.
Project client: BUGA Oberes Mittelrheintal 2029 gGmbH.
No copyrighted drawing is bundled with the public app.
"""

PILOTS = {
    "bacharach": {
        "name": "Bacharach",
        "lat": 50.057556, "lon": 7.7705002, "radius": 1500,
        "description": "Bacharach pilot area",
    },
    "st-goar-rheinfels": {
        "name": "St. Goar / Burg Rheinfels",
        # Approximate castle-area centre, NOT derived from the architectural plan
        # and NOT a georeferencing control point.
        "lat": 50.1543, "lon": 7.7046, "radius": 300,
        "description": "Burg Rheinfels research pilot, approximate 300 m search radius",
    },
}

PLAN_SOURCE = {
    "title": "Entwurf Burg M200",
    "project": "Sanierung der Wege- und Platzflächen in Burg Rheinfels",
    "drawing_number": "DLA_GOA_3_LP_01",
    "date": "2025-12-04",
    "stage": "LPH 3 – Entwurfsplanung",
    "scale": "1:200",
    "owner": "BUGA Oberes Mittelrheintal 2029 gGmbH",
    "author": "DieLandschaftsarchitekten",
    "georeferenced": False,
    "construction_verified": False,
    "public_reuse_permission_verified": False,
}

# Site names and facility descriptions explicitly printed in the supplied
# drawing. There are no point coordinates: a text label in a design plan is
# not a georeferenced position or proof that construction was completed.
RHEINFELS_DESIGN_ENTRIES = [
    {"id": "entree", "name": "Entree / Lustgarten", "kind": "arrival"},
    {"id": "burg-vorplatz", "name": "Vorplatz Burg / Empfangsfläche", "kind": "arrival"},
    {"id": "parkplaetze", "name": "Behinderten Parkplätze", "kind": "parking"},
    {"id": "haltestelle", "name": "Haltestelle / Überdachung", "kind": "transport"},
    {"id": "kasse", "name": "Kasse", "kind": "visitor_service"},
    {"id": "wc", "name": "WC", "kind": "toilets"},
    {"id": "info", "name": "Info-Point / INFO", "kind": "visitor_service"},
    {"id": "museumsladen", "name": "Museumsladen", "kind": "visitor_service"},
    {"id": "cafe", "name": "Info / Saisonales Café", "kind": "food"},
    {"id": "innenhof", "name": "Innerer Burghof", "kind": "historic"},
    {"id": "goertz", "name": "Görtz-Platz", "kind": "historic"},
    {"id": "aussichtsplateau", "name": "Aussichtsplateau / Blick ins Rheintal", "kind": "viewpoint"},
    {"id": "gruendelbach", "name": "Aussicht Gründelbachtal / Rheintal", "kind": "viewpoint"},
    {"id": "bank", "name": "Sitzbank / Landschaftsbänke", "kind": "seating"},
    {"id": "rasenstufen", "name": "Rasenstellstufen", "kind": "barrier_candidate"},
    {"id": "handlauf", "name": "Handlauf H 0,9 m", "kind": "access_feature"},
    {"id": "pflaster", "name": "Historisches Pflaster / Natursteinpflaster Grauwacke", "kind": "surface"},
    {"id": "wegedecke", "name": "Wassergebundene Wegedecke", "kind": "surface"},
    {"id": "betonpflaster", "name": "Versickerungsfähiges Betonpflaster", "kind": "surface"},
    {"id": "farbasphalt", "name": "Farbasphalt", "kind": "surface"},
    {"id": "garten-renaissance", "name": "Renaissancegarten", "kind": "garden"},
    {"id": "garten-pomeranzen", "name": "Pomeranzengarten", "kind": "garden"},
    {"id": "garten-kraeuter", "name": "Arznei-/Kräutergarten", "kind": "garden"},
    {"id": "sakristeiturm", "name": "Sakristeiturm", "kind": "historic"},
    {"id": "bergfried", "name": "Bergfried", "kind": "historic"},
    {"id": "uhrturm", "name": "Uhrturm", "kind": "historic"},
    {"id": "buechsenmacherturm", "name": "Büchsenmacherturm", "kind": "historic"},
    {"id": "halsgraben", "name": "Halsgraben", "kind": "historic"},
    {"id": "wallgraben", "name": "Wallgraben", "kind": "historic"},
    {"id": "grosses-gewoelbe", "name": "Großer Gewölbekeller", "kind": "historic"},
    {"id": "zisterne", "name": "Ehem. Zisterne", "kind": "historic"},
    {"id": "hist-brunnen", "name": "Historischer Brunnen", "kind": "historic"},
    {"id": "wehraenge", "name": "Wehrgänge", "kind": "historic"},
    {"id": "hansenweg", "name": "Hansenweg / Weg ins Gründelbachtal", "kind": "path_candidate"},
    {"id": "holzbruecke", "name": "Holzbrücke", "kind": "path_candidate"},
    {"id": "stufen", "name": "Stufen", "kind": "barrier_candidate"},
    {"id": "kammrost", "name": "Kammrost Rohstahl", "kind": "surface"},
    {"id": "treffpunkt", "name": "Treffpunkt", "kind": "visitor_service"},
    {"id": "garten-parterre", "name": "Garten-Parterre", "kind": "garden"},
]

# Gradient labels are printed on the sheet, but route-segment geometry and
# position of each label have NOT been georeferenced. Values are examples
# observed on the plan, not a claim about any specific route or facility.
GRADIENTS_OBSERVED_PCT = [2.0, 5.0, 7.1, 12.0, 19.0, 20.5]


def design_preview(region: str):
    """Return planning metadata separate from verified, geolocated POIs."""
    if region != "st-goar-rheinfels":
        return {
            "region": region, "source": None, "entries": [],
            "gradient_examples_pct": [], "notice": "No design preview for this region.",
        }
    return {
        "region": region,
        "source": PLAN_SOURCE,
        "entries": [
            {**entry, "status": "documented_in_design",
             "lat": None, "lon": None, "accessibility": "unknown",
             "geometry_verified": False}
            for entry in RHEINFELS_DESIGN_ENTRIES
        ],
        "gradient_examples_pct": GRADIENTS_OBSERVED_PCT,
        "notice": (
            "Architectural design preview only. Features may be proposed, existing "
            "or revised. Completion, public access, precise coordinates and "
            "wheelchair usability have not been verified. Gradient examples are "
            "not assigned to paths. Not suitable for accessible route planning."
        ),
    }

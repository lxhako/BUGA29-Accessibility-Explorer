"""Research pilot locations and provider search boundaries."""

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


# BUGA29 Accessibility Explorer

An interactive 3D accessibility web application developed as part of an interdisciplinary university project at Frankfurt University of Applied Sciences.

## About the Project

The application helps visitors explore wheelchair accessibility in the BUGA 2029 region.

The initial pilot area is Bacharach, Germany.

## Features

- Interactive 2D and 3D map
- OpenStreetMap integration
- accessibility.cloud (Wheelmap ecosystem) integration
- Mapillary street-level imagery
- Wheelchair accessibility filters
- Location information and accessibility ratings

## Technologies

- Python
- FastAPI
- MapLibre GL JS
- OpenStreetMap Overpass API
- accessibility.cloud API
- Mapillary API

## Installation

1. Clone the repository.
2. Create a Python virtual environment.
3. Install dependencies using `pip install -r requirements.txt`.
4. Create a `.env` file with the API tokens:

```dotenv
ACCESSIBILITY_CLOUD_TOKEN=your_token
MAPILLARY_ACCESS_TOKEN=your_token
```

5. Start the server:

```powershell
python -m uvicorn app:app --reload
```

6. Open http://localhost:8000.

## Development Status

This project is currently under development.

## Data Attribution

OpenStreetMap data is subject to the Open Database License (ODbL). Accessibility data and street-level imagery are subject to their respective providers' licensing terms.

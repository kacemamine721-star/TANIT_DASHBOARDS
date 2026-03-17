"""
TANIT — Zones Router
======================
GET /api/zones      — Campus zone GeoJSON
GET /api/scenarios  — Demo scenario presets
"""

from fastapi import APIRouter
from fastapi.responses import JSONResponse
import json
import os

router = APIRouter()

PROCESSED_DIR = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),
    'data', 'processed'
)


@router.get("/zones")
async def get_zones():
    """Return campus zones as GeoJSON for map rendering."""
    geojson_path = os.path.join(PROCESSED_DIR, 'campus_zones.geojson')
    if os.path.exists(geojson_path):
        with open(geojson_path, 'r') as f:
            return JSONResponse(json.load(f))

    # Fallback: generate simple polygons from zone definitions
    from backend.routers.predict import ZONES
    geojson = {
        "type": "FeatureCollection",
        "features": [{
            "type": "Feature",
            "properties": {
                "zone_id": z['id'],
                "zone_name": z['name'],
                "catchment_ha": z['catchment_ha'],
                "flow_acc": z['flow_acc'],
                "drain_threshold": z['drain_threshold'],
                "buildings": z['buildings'],
            },
            "geometry": {
                "type": "Polygon",
                "coordinates": [_zone_polygon(z['center'][0], z['center'][1])]
            }
        } for z in ZONES]
    }
    return JSONResponse(geojson)


@router.get("/scenarios")
async def get_scenarios():
    """Return demo scenario presets."""
    scenarios_path = os.path.join(PROCESSED_DIR, 'demo_scenarios.json')
    if os.path.exists(scenarios_path):
        with open(scenarios_path, 'r') as f:
            return JSONResponse(json.load(f))

    return JSONResponse({
        "scenario_1": {
            "label": "January 14, 2026 -- 6:47 AM (Historic Flood)",
            "rainfall_mmh": 35, "cumulative_6h": 82,
            "antecedent": 0.71, "month": 1,
            "description": "The January 2026 event. Worst flooding in 70 years."
        },
        "scenario_2": {
            "label": "Moderate Autumn Event",
            "rainfall_mmh": 22, "cumulative_6h": 45,
            "antecedent": 0.4, "month": 10,
            "description": "Standard autumn rainfall."
        },
        "scenario_3": {
            "label": "Light Rain -- All Clear",
            "rainfall_mmh": 5, "cumulative_6h": 12,
            "antecedent": 0.15, "month": 3,
            "description": "Light spring rain. All zones green."
        },
        "scenario_4": {
            "label": "Saturated Ground + Heavy Rain",
            "rainfall_mmh": 28, "cumulative_6h": 65,
            "antecedent": 0.85, "month": 12,
            "description": "48h prior rainfall saturated soil. New storm arriving."
        }
    })


@router.get("/buildings")
async def get_buildings():
    """Return campus building footprints for map overlay."""
    raw_dir = os.path.join(
        os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),
        'data', 'raw'
    )
    buildings_path = os.path.join(raw_dir, 'UMA_FACULTIES_BUILDINGS.geojson')
    if os.path.exists(buildings_path):
        with open(buildings_path, 'r') as f:
            return JSONResponse(json.load(f))
    return JSONResponse({"type": "FeatureCollection", "features": []})


def _zone_polygon(lat: float, lon: float, size: float = 0.002):
    return [
        [lon - size, lat - size],
        [lon + size, lat - size],
        [lon + size, lat + size],
        [lon - size, lat + size],
        [lon - size, lat - size],
    ]

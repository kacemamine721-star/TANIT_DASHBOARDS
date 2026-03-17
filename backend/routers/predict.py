"""
TANIT — Prediction Router
===========================
POST /api/predict — Run flood prediction for all campus zones
POST /api/route   — Get AI-generated safe route avoiding flood zones
"""

from fastapi import APIRouter, HTTPException
from backend.models.schemas import PredictionRequest, PredictionResponse
from datetime import datetime
import os
import math
from typing import TypedDict, List, Tuple

router = APIRouter()

# ─── Model loading ─────────────────────────────────
_predictor = None

def get_predictor():
    global _predictor
    if _predictor is None:
        try:
            from backend.models.predictor import FloodPredictor
            _predictor = FloodPredictor()
        except FileNotFoundError:
            raise HTTPException(503, "Model not loaded. Run model/train.py first.")
    return _predictor


import json

ZONES = []
try:
    # Resolve relative to backend/routers/predict.py
    base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    campus_geojson_path = os.path.join(base_dir, "data", "processed", "campus_zones.geojson")
    with open(campus_geojson_path, 'r') as f:
        cg = json.load(f)
    for feat in cg['features']:
        p = feat['properties']
        ZONES.append({
            "id": p.get('zone_id', 'Unknown'),
            "name": p.get('zone_name', 'Unknown Zone'),
            "catchment_ha": p.get('catchment_area_ha', 1.0),
            "flow_acc": p.get('flow_accumulation_index', 0.5),
            "drain_threshold": p.get('drainage_threshold_mmh', 25.0),
            "impermeability": p.get('surface_impermeability', 0.7),
            "gradient": p.get('elevation_gradient', 2.0),
            "blockage": p.get('avg_blockage_risk', 0.5),
            "buildings": p.get('buildings', []),
            "drainage_points": p.get('drainage_points', [])
        })
except Exception as e:
    print(f"Warning: Failed to load zones: {e}")


@router.post("/predict", response_model=PredictionResponse)
async def predict(req: PredictionRequest):
    """Run flood prediction for all campus zones."""
    predictor = get_predictor()
    
    weather = {
        'rainfall_mmh': req.rainfall_mmh,
        'cumulative_6h': req.cumulative_6h,
        'antecedent': req.antecedent,
        'month': req.month,
        'hour': req.hour,
    }
    
    results = predictor.predict_all_zones(weather, ZONES)
    
    max_prob = max(r['flood_probability'] for r in results)
    if max_prob > 0.8:
        campus_alert = "CRITICAL"
    elif max_prob > 0.6:
        campus_alert = "HIGH"
    elif max_prob > 0.3:
        campus_alert = "MODERATE"
    else:
        campus_alert = "LOW"
    
    return PredictionResponse(
        campus_alert_level=campus_alert,
        zones=results,
        weather_input=weather,
        timestamp=datetime.now().isoformat(),
        model_version=predictor.version,
    )


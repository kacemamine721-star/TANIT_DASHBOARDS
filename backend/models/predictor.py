"""
TANIT — LightGBM Flood Predictor
==================================
Loads the trained LightGBM model and runs zone-level flood inference.
"""

import pickle
import numpy as np
import os
from typing import Optional


# Feature display names for the reasoning panel
FEATURE_DISPLAY_NAMES = {
    'rainfall_intensity_mmh': 'Rainfall Intensity (mm/h)',
    'cumulative_6h_mm': 'Cumulative 6h Precipitation',
    'antecedent_rain_index': 'Soil Saturation Index',
    'catchment_area_ha': 'Catchment Area (ha)',
    'flow_accumulation_index': 'Flow Accumulation',
    'drainage_threshold_mmh': 'Drainage Capacity (mm/h)',
    'elevation_gradient': 'Terrain Slope',
    'surface_impermeability': 'Surface Impermeability',
    'avg_blockage_risk': 'Drainage Blockage Risk',
    'month_sin': 'Seasonal Pattern (sin)',
    'month_cos': 'Seasonal Pattern (cos)',
    'hour_sin': 'Diurnal Pattern (sin)',
    'hour_cos': 'Diurnal Pattern (cos)',
}


class FloodPredictor:
    """Loads LightGBM model to predict flood probability per zone."""

    def __init__(self, model_path: str | None = None):
        if model_path is None:
            # Resolve relative to this file to prevent CWD issues
            base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
            model_path = os.path.join(base_dir, 'model', 'tanit_model.pkl')
            
        if not os.path.exists(model_path):
            raise FileNotFoundError(f"Missing {model_path}. Run model/train.py first.")

        with open(model_path, 'rb') as f:
            saved = pickle.load(f)

        self.model = saved['model']
        self.features = saved['features']
        self.version = saved.get('version', 'unknown')
        self.trained_at = saved.get('trained_at', 'unknown')

    def predict_zone(self, weather: dict, zone: dict) -> dict:
        """
        Predict flood probability for a single campus zone.
        
        Uses cyclical encoding for month/hour to capture seasonal
        and diurnal rainfall patterns.
        """
        month = weather.get('month', 1)
        hour = weather.get('hour', 12)

        # Build raw mapped values matching self.features perfectly
        raw_values = {
            'rainfall_intensity_mmh': float(weather.get('rainfall_mmh', 0)),
            'cumulative_6h_mm': float(weather.get('cumulative_6h', 0)),
            'antecedent_rain_index': float(weather.get('antecedent', 0.3)),
            'catchment_area_ha': float(zone.get('catchment_ha', 0)),
            'flow_accumulation_index': float(zone.get('flow_acc', 0)),
            'drainage_threshold_mmh': float(zone.get('drain_threshold', 15)),
            'elevation_gradient': float(zone.get('gradient', 0)),
            'surface_impermeability': float(zone.get('impermeability', 0.5)),
            'avg_blockage_risk': float(zone.get('blockage', 0)),
            'month_sin': np.sin(2 * np.pi * month / 12),
            'month_cos': np.cos(2 * np.pi * month / 12),
            'hour_sin': np.sin(2 * np.pi * hour / 24),
            'hour_cos': np.cos(2 * np.pi * hour / 24),
        }

        # Vectorize strictly in the order the model expects
        import pandas as pd
        vector = []
        for feature in self.features:
            vector.append(raw_values.get(feature, 0.0))
            
        feature_vector = pd.DataFrame([vector], columns=self.features)

        prob = float(self.model.predict_proba(feature_vector)[0][1])
        confidence = float(max(self.model.predict_proba(feature_vector)[0]))

        # Feature importance ranking
        importances = dict(zip(self.features, self.model.feature_importances_))
        top_features = sorted(importances.items(), key=lambda x: x[1], reverse=True)[:5]

        # Onset estimation
        rainfall = max(weather.get('rainfall_mmh', 1), 0.1)
        onset_minutes = max(10, int(
            60 * (1 - prob) * (zone.get('drain_threshold', 15) / rainfall)
        ))

        # Risk level
        if prob > 0.8:
            risk_level = "critical"
        elif prob > 0.6:
            risk_level = "high"
        elif prob > 0.3:
            risk_level = "moderate"
        else:
            risk_level = "low"

        # Convert importances to normalized percentages for the top 5
        total_importance = sum(v for k, v in top_features) if top_features else 1.0
        normalized_features = [
            {
                "feature": k,
                "importance": round((v / total_importance) * 100) if total_importance > 0 else 0,
                "display_name": FEATURE_DISPLAY_NAMES.get(k, k.replace('_', ' ').title())
            }
            for k, v in top_features
        ]

        # Dynamically classify drainage risk based on weather severity and blockage
        dps = zone.get('drainage_points', [])
        dynamic_dps = []
        for dp in dps:
            dp_copy = dict(dp)
            # Adapt to rainfall: if prob > 0.5, lower the blockage threshold for maintenance
            if prob > 0.5 and dp_copy.get('blockage_risk', 0) > 0.4:
                dp_copy['needs_maintenance'] = True
            elif prob > 0.8 and dp_copy.get('blockage_risk', 0) > 0.2:
                dp_copy['needs_maintenance'] = True
            elif dp_copy.get('blockage_risk', 0) <= 0.7:
                dp_copy['needs_maintenance'] = False
            dynamic_dps.append(dp_copy)

        return {
            "zone_id": zone.get('id', 'Unknown'),
            "zone_name": zone.get('name', 'Unknown Zone'),
            "flood_probability": round(prob, 3),
            "confidence": round(confidence, 3),
            "onset_minutes": onset_minutes,
            "risk_level": risk_level,
            "top_features": normalized_features,
            "recommended_action": self._get_action(prob, zone.get('name', 'Unknown'), onset_minutes),
            "catchment_area_ha": zone.get('catchment_ha', 0),
            "flow_accumulation": zone.get('flow_acc', 0),
            "drainage_capacity_status": f"{min(99, int(prob * 100))}% capacity",
            "drainage_points": dynamic_dps,
        }

    def predict_all_zones(self, weather: dict, zones: list) -> list:
        """Run prediction for all campus zones."""
        results = [self.predict_zone(weather, z) for z in zones]
        results.sort(key=lambda x: x['flood_probability'], reverse=True)
        return results

    @staticmethod
    def _get_action(prob: float, zone_name: str, onset: int) -> str:
        if prob > 0.8:
            return (
                f"CRITICAL: Close {zone_name} immediately. "
                f"Open bypass drain. Alert security."
            )
        elif prob > 0.6:
            return (
                f"HIGH: Inspect drainage at {zone_name}. "
                f"Pre-position barriers. "
                f"{onset} min to act."
            )
        elif prob > 0.3:
            return (
                f"MODERATE: Monitor {zone_name}. "
                f"No immediate action. Reassess in 30 minutes."
            )
        return "LOW: Normal operations. Continue monitoring."

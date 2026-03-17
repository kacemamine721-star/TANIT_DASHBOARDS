"""
TANIT — Pydantic Schemas
=========================
Request/Response models for type-safe API.
"""

from pydantic import BaseModel, Field
from typing import Optional
from enum import Enum


class RiskLevel(str, Enum):
    LOW = "low"
    MODERATE = "moderate"
    HIGH = "high"
    CRITICAL = "critical"



# ─── Requests ─────────────────────────────────────

class PredictionRequest(BaseModel):
    rainfall_mmh: float = Field(..., ge=0, le=100, description="Rainfall intensity in mm/h")
    cumulative_6h: float = Field(..., ge=0, le=300, description="Cumulative 6h precipitation in mm")
    antecedent: float = Field(0.3, ge=0, le=1, description="Soil saturation index (0-1)")
    month: int = Field(1, ge=1, le=12, description="Month of year")
    hour: int = Field(12, ge=0, le=23, description="Hour of day")


class AlertRequest(BaseModel):
    zone_name: str
    probability: float = Field(..., ge=0, le=1)
    onset_minutes: int = Field(..., ge=0)


class ThresholdConfig(BaseModel):
    facilities_threshold: float = Field(0.45, ge=0, le=1)
    student_threshold: float = Field(0.65, ge=0, le=1)  # Kept for admin.py compat
    critical_threshold: float = Field(0.80, ge=0, le=1)


# ─── Responses ────────────────────────────────────

class FeatureImportance(BaseModel):
    feature: str
    importance: float
    display_name: str


class ZonePrediction(BaseModel):
    zone_id: str
    zone_name: str
    flood_probability: float
    confidence: float
    onset_minutes: int
    risk_level: RiskLevel
    top_features: list[FeatureImportance]
    recommended_action: str
    catchment_area_ha: float
    flow_accumulation: float
    drainage_capacity_status: str
    drainage_points: list[dict] = []


class PredictionResponse(BaseModel):
    campus_alert_level: str
    zones: list[ZonePrediction]
    weather_input: dict
    timestamp: str
    model_version: str

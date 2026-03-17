export type RiskLevel = 'low' | 'moderate' | 'high' | 'critical';

export interface FeatureImportance {
  feature: string;
  importance: number;
  display_name: string;
}

export interface DrainagePoint {
  id: string;
  lon: number;
  lat: number;
  blockage_risk: number;
  needs_maintenance: boolean;
}

export interface ZonePrediction {
  zone_id: string;
  zone_name: string;
  flood_probability: number;
  confidence: number;
  onset_minutes: number;
  risk_level: RiskLevel;
  top_features: FeatureImportance[];
  recommended_action: string;
  catchment_area_ha: number;
  flow_accumulation: number;
  drainage_capacity_status: string;
  drainage_points: DrainagePoint[];
}

export interface PredictionResponse {
  campus_alert_level: string;
  zones: ZonePrediction[];
  weather_input: {
    rainfall_mmh: number;
    cumulative_6h: number;
    antecedent: number;
    month: number;
    hour: number;
  };
  timestamp: string;
  model_version: string;
}


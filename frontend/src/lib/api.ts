import { PredictionResponse } from './types';

const API_BASE = 'http://localhost:8000/api';

export const api = {
  async predict(params: {
    rainfall_mmh: number;
    cumulative_6h: number;
    antecedent: number;
    month: number;
    hour: number;
  }): Promise<PredictionResponse> {
    const res = await fetch(`${API_BASE}/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (!res.ok) throw new Error('Prediction API failed');
    return res.json();
  },


  async getZones() {
    const res = await fetch(`${API_BASE}/zones`);
    if (!res.ok) throw new Error('Zones API failed');
    return res.json();
  },

  async getScenarios() {
    const res = await fetch(`${API_BASE}/scenarios`);
    if (!res.ok) throw new Error('Scenarios API failed');
    return res.json();
  },

  async getBuildings() {
    const res = await fetch(`${API_BASE}/buildings`);
    if (!res.ok) throw new Error('Buildings API failed');
    return res.json();
  },

  async fireAlert(zone_name: string, probability: number, onset_minutes: number) {
    const res = await fetch(`${API_BASE}/alert`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ zone_name, probability, onset_minutes }),
    });
    return res.json();
  },

  async getShapRanking() {
    const res = await fetch(`${API_BASE}/admin/shap-ranking`);
    return res.json();
  },

  async getProposedActions() {
    const res = await fetch(`${API_BASE}/admin/proposed-actions`);
    return res.json();
  },

  async saveConfig(facilitiesThreshold: number, studentThreshold: number) {
    const res = await fetch(`${API_BASE}/admin/config`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        facilities_threshold: facilitiesThreshold,
        student_threshold: studentThreshold,
        critical_threshold: 0.80,
      }),
    });
    return res.json();
  },
};

'use client';

import { FileText, SlidersHorizontal, BarChart4, AlertTriangle, Clock, Target, ShieldCheck, Download, TrendingUp, Wrench, ArrowRight, CalendarX2, Check, X, Map as MapIcon } from 'lucide-react';
import React, { useState, useEffect } from 'react';
import CampusMap from '@/components/CampusMap';
import { ZonePrediction } from '@/lib/types';

const API_BASE = 'http://localhost:8000/api';

interface ShapFeature {
  feature: string;
  display_name: string;
  importance_pct: number;
}

interface ProposedAction {
  rank: number;
  risk_factor: string;
  importance_pct: number;
  zone: string;
  problem: string;
  solution: string;
  estimated_cost_tnd: number;
  expected_impact: string;
  priority: string;
}

const WINTER_RISK_DATA: ZonePrediction[] = [
  { zone_id: 'Z1', zone_name: 'North Entrance', flood_probability: 0.18, confidence: 0.95, onset_minutes: 0, risk_level: 'low', top_features: [], recommended_action: '', catchment_area_ha: 1.2, flow_accumulation: 0.3, drainage_capacity_status: 'Optimal', drainage_points: [] },
  { zone_id: 'Z2', zone_name: 'Restaurant Cluster', flood_probability: 0.94, confidence: 0.98, onset_minutes: 0, risk_level: 'critical', top_features: [], recommended_action: '', catchment_area_ha: 2.6, flow_accumulation: 0.87, drainage_capacity_status: 'Vulnerable', drainage_points: [] },
  { zone_id: 'Z3', zone_name: 'ESCT & Computing', flood_probability: 0.72, confidence: 0.92, onset_minutes: 0, risk_level: 'high', top_features: [], recommended_action: '', catchment_area_ha: 1.9, flow_accumulation: 0.55, drainage_capacity_status: 'Limited', drainage_points: [] },
  { zone_id: 'Z4', zone_name: 'ISAMM / ISCAE', flood_probability: 0.12, confidence: 0.96, onset_minutes: 0, risk_level: 'low', top_features: [], recommended_action: '', catchment_area_ha: 0.8, flow_accumulation: 0.2, drainage_capacity_status: 'Optimal', drainage_points: [] },
  { zone_id: 'Z5', zone_name: 'ENSI & FLAH', flood_probability: 0.45, confidence: 0.89, onset_minutes: 0, risk_level: 'moderate', top_features: [], recommended_action: '', catchment_area_ha: 1.5, flow_accumulation: 0.4, drainage_capacity_status: 'Optimal', drainage_points: [] },
  { zone_id: 'Z6', zone_name: 'CPU Corridor', flood_probability: 0.28, confidence: 0.91, onset_minutes: 0, risk_level: 'low', top_features: [], recommended_action: '', catchment_area_ha: 2.1, flow_accumulation: 0.35, drainage_capacity_status: 'Optimal', drainage_points: [] },
  { zone_id: 'Z7', zone_name: 'Hostels & IPSI', flood_probability: 0.62, confidence: 0.88, onset_minutes: 0, risk_level: 'high', top_features: [], recommended_action: '', catchment_area_ha: 3.2, flow_accumulation: 0.6, drainage_capacity_status: 'Limited', drainage_points: [] },
  { zone_id: 'Z8', zone_name: 'South Enclosure', flood_probability: 0.22, confidence: 0.94, onset_minutes: 0, risk_level: 'low', top_features: [], recommended_action: '', catchment_area_ha: 1.7, flow_accumulation: 0.25, drainage_capacity_status: 'Optimal', drainage_points: [] },
];

const SUMMER_RISK_DATA: ZonePrediction[] = [
  { zone_id: 'Z1', zone_name: 'North Entrance', flood_probability: 0.05, confidence: 0.95, onset_minutes: 0, risk_level: 'low', top_features: [], recommended_action: '', catchment_area_ha: 1.2, flow_accumulation: 0.3, drainage_capacity_status: 'Optimal', drainage_points: [] },
  { zone_id: 'Z2', zone_name: 'Restaurant Cluster', flood_probability: 0.35, confidence: 0.98, onset_minutes: 0, risk_level: 'moderate', top_features: [], recommended_action: '', catchment_area_ha: 2.6, flow_accumulation: 0.87, drainage_capacity_status: 'Vulnerable', drainage_points: [] },
  { zone_id: 'Z3', zone_name: 'ESCT & Computing', flood_probability: 0.15, confidence: 0.92, onset_minutes: 0, risk_level: 'low', top_features: [], recommended_action: '', catchment_area_ha: 1.9, flow_accumulation: 0.55, drainage_capacity_status: 'Limited', drainage_points: [] },
  { zone_id: 'Z4', zone_name: 'ISAMM / ISCAE', flood_probability: 0.02, confidence: 0.96, onset_minutes: 0, risk_level: 'low', top_features: [], recommended_action: '', catchment_area_ha: 0.8, flow_accumulation: 0.2, drainage_capacity_status: 'Optimal', drainage_points: [] },
  { zone_id: 'Z5', zone_name: 'ENSI & FLAH', flood_probability: 0.08, confidence: 0.89, onset_minutes: 0, risk_level: 'low', top_features: [], recommended_action: '', catchment_area_ha: 1.5, flow_accumulation: 0.4, drainage_capacity_status: 'Optimal', drainage_points: [] },
  { zone_id: 'Z6', zone_name: 'CPU Corridor', flood_probability: 0.04, confidence: 0.91, onset_minutes: 0, risk_level: 'low', top_features: [], recommended_action: '', catchment_area_ha: 2.1, flow_accumulation: 0.35, drainage_capacity_status: 'Optimal', drainage_points: [] },
  { zone_id: 'Z7', zone_name: 'Hostels & IPSI', flood_probability: 0.12, confidence: 0.88, onset_minutes: 0, risk_level: 'low', top_features: [], recommended_action: '', catchment_area_ha: 3.2, flow_accumulation: 0.6, drainage_capacity_status: 'Limited', drainage_points: [] },
  { zone_id: 'Z8', zone_name: 'South Enclosure', flood_probability: 0.03, confidence: 0.94, onset_minutes: 0, risk_level: 'low', top_features: [], recommended_action: '', catchment_area_ha: 1.7, flow_accumulation: 0.25, drainage_capacity_status: 'Optimal', drainage_points: [] },
];

export default function AdminView() {
  const [downloading, setDownloading] = useState(false);
  const [facilitiesThreshold, setFacilitiesThreshold] = useState(45);
  const [configSaved, setConfigSaved] = useState(false);
  const [selectedSeason, setSelectedSeason] = useState<'winter' | 'summer'>('winter');
  const [shapRanking, setShapRanking] = useState<ShapFeature[]>([]);
  const [proposedActions, setProposedActions] = useState<ProposedAction[]>([]);
  const [reschedules, setReschedules] = useState([
    { id: 1, faculty: 'ISAMM', zone: 'Zone A', courses: 24, fromDate: '14 Jan 08:30', toDate: '15 Jan (Online)', status: 'pending' },
    { id: 2, faculty: 'FLAH', zone: 'Zone C', courses: 14, fromDate: '14 Jan 10:00', toDate: '18 Jan (Weekend)', status: 'pending' }
  ]);

  const handleRescheduleAction = (id: number, action: 'approved' | 'rejected') => {
    setReschedules(reschedules.map(r => r.id === id ? { ...r, status: action } : r));
  };

  // Load SHAP ranking and proposed actions on mount
  useEffect(() => {
    fetch(`${API_BASE}/admin/shap-ranking`)
      .then(r => r.json())
      .then(data => setShapRanking(data.ranking || []))
      .catch(console.error);

    fetch(`${API_BASE}/admin/proposed-actions`)
      .then(r => r.json())
      .then(data => setProposedActions(data.actions || []))
      .catch(console.error);
  }, []);

  const saveConfig = async () => {
    try {
      await fetch(`${API_BASE}/admin/config`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          facilities_threshold: facilitiesThreshold / 100,
          critical_threshold: 0.80,
        }),
      });
      setConfigSaved(true);
      setTimeout(() => setConfigSaved(false), 2000);
    } catch (err) {
      console.error('Failed to save config:', err);
    }
  };

  const handleDownload = () => {
    setDownloading(true);
    setTimeout(() => {
      const content = `TANIT — Campus Flood Risk Summary 2025/2026
================================================

RISK ASSESSMENT BY ZONE
-----------------------
Vulnerable Zone         | Avg. Events/Yr | Est. Damage Risk | TANIT Protection
------------------------|----------------|------------------|-----------------
Central Courtyard (B)   | 3.6            | 42,000 TND       | 100%
FLAH & South Campus (C) | 1.8            | 28,000 TND       | ~85%
East Campus (D)         | 0.8            | 12,000 TND       | 100%

KEY METRICS (2025/2026 Season)
------------------------------
Total Alerts Fired:        8
Average Lead Time:         52 min
Actions Completed:         94%
Damage Events Prevented:   3

FINANCIAL IMPACT
----------------
Total Annual Risk Exposure:    82,000 TND
TANIT Annual Licence Cost:      8,400 TND
Net Annual Saving:             73,600 TND
Payback Period:                4 months

ROI Insight: Every 4 months of TANIT operation pays for 
one full year of campus flood protection.

SHAP FEATURE RANKING — Infrastructure Investment Priority:
1. Surface Impermeability (91%) → Permeable paving in Zone B
2. Drainage Capacity (87%) → Bypass drain in Zone B  
3. Flow Accumulation (72%) → Retention swale at FLAH approach
4. Catchment Area (65%) → Green roof systems on ISCAE/ESCT

Generated by TANIT v2.0 — Campus Climate Intelligence Platform
University of Manouba — ${new Date().toLocaleDateString()}`;

      const blob = new Blob([content], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'TANIT_Risk_Report_2026.txt';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setDownloading(false);
    }, 1500);
  };

  const priorityColor = (p: string) => {
    if (p === 'HIGH') return 'text-red-400 bg-red-500/10 border-red-500/30';
    if (p === 'MEDIUM') return 'text-orange-400 bg-orange-500/10 border-orange-500/30';
    return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
  };

  return (
    <div className="flex flex-col h-full w-full bg-[#0A0F1C] text-slate-200 overflow-y-auto custom-scrollbar">

      {/* Admin Top Nav */}
      <div className="flex-shrink-0 h-16 border-b border-white/10 bg-[#0A0F1C]/80 backdrop-blur-md sticky top-0 z-30 flex items-center px-8 justify-between">
        <div className="flex items-center gap-3">
          <img src="/icons/tanit-192.png" alt="TANIT Logo" className="h-10 w-10 object-contain drop-shadow-md grayscale opacity-90" />
          <div>
            <h1 className="text-lg font-bold text-white font-outfit tracking-wide leading-tight">TANIT <span className="text-cyan-400">Admin</span></h1>
            <p className="text-[10px] uppercase tracking-widest text-slate-400 -mt-0.5">University of Manouba</p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-sm font-medium">
          <div className="flex items-center gap-2 text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-full border border-emerald-500/20">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            System Live
          </div>
          <div className="text-slate-400 border-l border-white/10 pl-4">
            Dr. Mansour (Admin)
          </div>
        </div>
      </div>

      <div className="flex-1 max-w-7xl mx-auto w-full p-8 pb-12 space-y-8">

        <header className="mb-2">
          <h2 className="text-3xl font-bold text-white mb-2 font-outfit">Campus Risk & ROI Summary</h2>
          <p className="text-slate-400 text-sm">Historical performance, financial impact, and AI-driven infrastructure recommendations.</p>
        </header>

        {/* TOP SECTION: 4 Metric Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            icon={<AlertTriangle className="w-5 h-5 text-orange-400" />}
            title="Total Alerts This Season"
            value="8"
            trend="+2 from last year"
            trendColor="text-orange-400"
          />
          <MetricCard
            icon={<Clock className="w-5 h-5 text-blue-400" />}
            title="Average Lead Time"
            value="52 min"
            trend="Consistently >45m"
            trendColor="text-emerald-400"
          />
          <MetricCard
            icon={<Target className="w-5 h-5 text-emerald-400" />}
            title="Actions Completed"
            value="94%"
            trend="+12% response rate"
            trendColor="text-emerald-400"
          />
          <MetricCard
            icon={<ShieldCheck className="w-5 h-5 text-cyan-400" />}
            title="Damage Events Prevented"
            value="3"
            trend="~85,000 TND saved"
            trendColor="text-cyan-400"
          />
        </div>
        
        {/* ═══ NEW: CAMPUS RISK HEATMAP SECTION ═══ */}
        <div className="bg-[#121A2F] border border-white/5 rounded-2xl p-6 shadow-xl relative overflow-hidden h-[450px] flex flex-col">
          <div className="absolute top-0 right-0 w-96 h-96 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />
          
          <div className="flex items-center justify-between mb-6 relative">
            <div>
              <h3 className="text-xl font-bold text-white mb-1 flex items-center gap-2">
                <MapIcon className="w-5 h-5 text-cyan-400" /> Campus Vulnerability Heatmap
              </h3>
              <p className="text-sm text-slate-400">Aggregated risk profile based on high-intensity storm simulations (Season Average).</p>
            </div>
            <div className="flex items-center gap-6">
              {/* Season Selection Toggle */}
              <div className="flex bg-[#0A0F1C] p-1 rounded-xl border border-white/10 relative z-10">
                <button
                  onClick={() => setSelectedSeason('winter')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${selectedSeason === 'winter' ? 'bg-cyan-500 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
                >
                  Winter
                </button>
                <button
                  onClick={() => setSelectedSeason('summer')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${selectedSeason === 'summer' ? 'bg-orange-500 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
                >
                  Summer
                </button>
              </div>

              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest border-l border-white/10 pl-6">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500" /> Critical
                <span className="w-2.5 h-2.5 rounded-full bg-orange-500 ml-2" /> High
                <span className="w-2.5 h-2.5 rounded-full bg-yellow-500 ml-2" /> Moderate
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ml-2" /> Safe
              </div>
            </div>
          </div>

          <div className="flex-1 relative rounded-xl border border-white/10 overflow-hidden bg-[#0A0F1C]">
            <CampusMap compact predictions={selectedSeason === 'winter' ? WINTER_RISK_DATA : SUMMER_RISK_DATA} />
            
            {/* Overlay Info */}
            <div className="absolute top-4 left-4 p-3 bg-[#0A0F1C]/80 backdrop-blur-md rounded-xl border border-white/10 pointer-events-none">
              <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mb-1">Active Model</p>
              <p className="text-sm font-bold text-white flex items-center gap-2">
                {selectedSeason === 'winter' ? (
                  <>
                    <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                    Wet Season: High Saturation (AMI 0.8)
                  </>
                ) : (
                  <>
                    <div className="w-2 h-2 rounded-full bg-orange-400 animate-pulse" />
                    Dry Season: Low Saturation (AMI 0.1)
                  </>
                )}
              </p>
            </div>
          </div>
        </div>

        {/* MIDDLE SECTION: ROI Table & Thresholds */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* ROI Table */}
          <div className="lg:col-span-2 bg-[#121A2F] border border-white/5 rounded-2xl p-6 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/5 rounded-full blur-3xl" />

            <div className="flex justify-between items-start mb-6 relative">
              <div>
                <h3 className="text-xl font-bold text-white mb-1 flex items-center gap-2">
                  <BarChart4 className="w-5 h-5 text-cyan-400" /> Financial Impact (5-Year Projection)
                </h3>
                <p className="text-sm text-slate-400">Comparing historical flood damages to TANIT protection value.</p>
              </div>
              <button
                onClick={handleDownload}
                disabled={downloading}
                className="flex items-center gap-2 bg-white/5 border border-white/10 hover:bg-white/10 transition-colors px-4 py-2 rounded-xl text-sm font-bold text-white"
              >
                {downloading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Download className="w-4 h-4" />}
                Export PDF
              </button>
            </div>

            <div className="overflow-x-auto relative">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-slate-400 font-medium">
                    <th className="pb-3 pt-2 pl-2">Vulnerable Zone</th>
                    <th className="pb-3 pt-2">Floods (5yr)</th>
                    <th className="pb-3 pt-2">Avg/Year</th>
                    <th className="pb-3 pt-2">Est. Damage/Yr</th>
                    <th className="pb-3 pt-2 text-cyan-400">TANIT Protection</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  <tr className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-4 pl-2 font-medium text-white">Central Courtyard (B)</td>
                    <td className="py-4 text-slate-300">18</td>
                    <td className="py-4 text-slate-300">3.6</td>
                    <td className="py-4 text-red-300">42,000 TND</td>
                    <td className="py-4 text-emerald-400 font-bold">100%</td>
                  </tr>
                  <tr className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-4 pl-2 font-medium text-white">FLAH & South Campus (C)</td>
                    <td className="py-4 text-slate-300">9</td>
                    <td className="py-4 text-slate-300">1.8</td>
                    <td className="py-4 text-orange-300">28,000 TND</td>
                    <td className="py-4 text-emerald-400 font-bold">~85%</td>
                  </tr>
                  <tr className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-4 pl-2 font-medium text-white">East Campus (D)</td>
                    <td className="py-4 text-slate-300">4</td>
                    <td className="py-4 text-slate-300">0.8</td>
                    <td className="py-4 text-yellow-300">12,000 TND</td>
                    <td className="py-4 text-emerald-400 font-bold">100%</td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr className="border-t border-white/10 bg-cyan-500/5">
                    <td colSpan={3} className="py-4 pl-2 font-bold text-white">Total Annual Risk Exposure</td>
                    <td className="py-4 font-bold text-red-300">82,000 TND</td>
                    <td className="py-4 font-bold text-cyan-400">
                      TANIT: <span className="text-white">8,400 TND/yr</span>
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div className="mt-6 p-4 bg-gradient-to-r from-emerald-500/20 to-transparent border-l-2 border-emerald-500 rounded-r-xl">
              <p className="text-sm font-medium text-emerald-100 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <strong className="text-white font-bold tracking-wide">ROI Insight:</strong> Every 4 months of TANIT operation pays for one full year of campus protection.
              </p>
            </div>
          </div>

          {/* Threshold Sliders — NOW INTERACTIVE */}
          <div className="bg-[#121A2F] border border-white/5 rounded-2xl p-6 shadow-xl flex flex-col">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2.5 bg-indigo-500/20 text-indigo-400 rounded-xl">
                <SlidersHorizontal className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-white">System Thresholds</h3>
            </div>
            <p className="text-xs text-slate-400 mb-8">
              Configure prediction strictness. Lower thresholds trigger earlier alerts but increase false positive rates.
            </p>

            <div className="space-y-8 flex-1">
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-white font-medium">Facilities Action Threshold</span>
                  <span className="text-indigo-400 font-mono font-bold bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">{facilitiesThreshold}%</span>
                </div>
                <input
                  type="range"
                  min="20"
                  max="80"
                  value={facilitiesThreshold}
                  onChange={(e) => setFacilitiesThreshold(parseInt(e.target.value))}
                  className="tanit-slider w-full"
                />
                <p className="text-[10px] uppercase tracking-wider text-slate-500 mt-3 font-bold">Fires early warning for groundskeepers.</p>
              </div>

            </div>

            <button
              onClick={saveConfig}
              className={`w-full mt-6 py-3 border font-bold rounded-xl text-sm transition-all uppercase tracking-widest ${configSaved
                  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
                  : 'bg-white/5 hover:bg-white/10 border-white/10 text-white'
                }`}
            >
              {configSaved ? '✓ Configuration Saved' : 'Save Configuration'}
            </button>
          </div>
        </div>

        {/* ═══ NEW: COURSE RESCHEDULING VALIDATION ═══ */}
        <div className="bg-[#121A2F] border border-white/5 rounded-2xl p-6 shadow-xl relative overflow-hidden">
          <div className="absolute -bottom-10 -right-10 w-64 h-64 bg-orange-500/5 rounded-full blur-3xl pointer-events-none" />

          <div className="flex items-center justify-between mb-6 relative">
            <div>
              <h3 className="text-xl font-bold text-white mb-1 flex items-center gap-2">
                <CalendarX2 className="w-5 h-5 text-orange-400" /> AI-Assisted Course Rescheduling
              </h3>
              <p className="text-sm text-slate-400">Review and validate schedule changes for classes disrupted by extreme weather before notifying students.</p>
            </div>
            <div className="px-3 py-1 bg-orange-500/10 border border-orange-500/20 text-orange-400 font-bold text-[10px] uppercase tracking-widest rounded-full">
              {reschedules.filter(r => r.status === 'pending').length} Pending Review
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 relative">
            {reschedules.map((item) => (
              <div key={item.id} className={`border rounded-xl p-5 transition-all ${item.status === 'pending' ? 'bg-[#0A0F1C] border-white/10 hover:border-white/20' :
                  item.status === 'approved' ? 'bg-emerald-500/5 border-emerald-500/20 opacity-70' :
                    'bg-red-500/5 border-red-500/20 opacity-70'
                }`}>
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-bold text-white text-lg font-outfit">{item.faculty}</span>
                      <span className="bg-white/5 text-slate-300 px-2 py-0.5 rounded text-[10px] uppercase tracking-widest border border-white/10">{item.zone}</span>
                    </div>
                    <p className="text-xs text-slate-400 font-medium">{item.courses} classes disrupted</p>
                  </div>

                  {item.status === 'pending' ? (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleRescheduleAction(item.id, 'rejected')}
                        className="w-8 h-8 rounded-lg bg-red-500/10 text-red-400 flex items-center justify-center hover:bg-red-500/20 border border-red-500/20 transition-colors"
                        title="Reject Reschedule"
                      >
                        <X className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleRescheduleAction(item.id, 'approved')}
                        className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center hover:bg-emerald-500/20 border border-emerald-500/20 transition-colors"
                        title="Approve & Send Notifications"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className={`px-2 py-1 rounded text-[10px] uppercase tracking-widest font-bold border ${item.status === 'approved' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'
                      }`}>
                      {item.status}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-3 bg-[#121A2F] rounded-lg p-3 border border-white/5">
                  <div className="flex-1">
                    <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mb-1">Original Event</p>
                    <p className="text-sm font-medium text-slate-300">{item.fromDate}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-600 flex-shrink-0" />
                  <div className="flex-1">
                    <p className="text-[10px] text-cyan-500/70 uppercase tracking-widest font-bold mb-1">Proposed Shift</p>
                    <p className="text-sm font-medium text-cyan-200">{item.toDate}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ═══ SHAP FEATURE RANKING — Infrastructure Investment Priority ═══ */}
        <div className="bg-[#121A2F] border border-white/5 rounded-2xl p-6 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 left-0 w-96 h-96 bg-indigo-500/5 rounded-full blur-3xl" />

          <div className="mb-6 relative">
            <h3 className="text-xl font-bold text-white mb-1 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-indigo-400" /> SHAP Feature Ranking — Risk Factor Analysis
            </h3>
            <p className="text-sm text-slate-400">
              LightGBM model feature importance shows which factors drive campus flood risk.
              Used to prioritize infrastructure investment decisions.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 relative">
            {/* Left: Feature Importance Bars */}
            <div>
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Model Feature Importance</h4>
              <div className="space-y-3">
                {shapRanking.slice(0, 8).map((feat, idx) => (
                  <div key={feat.feature}>
                    <div className="flex justify-between text-xs font-medium mb-1.5">
                      <span className="text-slate-300">{feat.display_name}</span>
                      <span className="text-cyan-400 font-mono font-bold">{feat.importance_pct}%</span>
                    </div>
                    <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-1000 ${idx === 0 ? 'bg-gradient-to-r from-cyan-600 to-cyan-400 shadow-[0_0_10px_rgba(6,182,212,0.5)]' :
                            idx === 1 ? 'bg-gradient-to-r from-indigo-600 to-indigo-400' :
                              idx === 2 ? 'bg-indigo-600' :
                                'bg-indigo-700'
                          }`}
                        style={{ width: `${feat.importance_pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Proposed Actions */}
            <div>
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                <Wrench className="w-3.5 h-3.5" /> Proposed Investment Plan
              </h4>
              <div className="space-y-3">
                {proposedActions.map((action) => (
                  <div
                    key={action.rank}
                    className="bg-white/[0.03] border border-white/5 rounded-xl p-4 hover:border-white/10 transition-colors"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-bold text-white font-mono">#{action.rank}</span>
                        <span className="text-sm font-bold text-white">{action.risk_factor}</span>
                      </div>
                      <span className={`text-[9px] uppercase font-bold tracking-widest px-2 py-0.5 rounded-full border ${priorityColor(action.priority)}`}>
                        {action.priority}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mb-2">{action.zone}</p>
                    <div className="flex items-start gap-2 mb-2">
                      <ArrowRight className="w-3 h-3 text-cyan-400 mt-0.5 flex-shrink-0" />
                      <p className="text-xs text-cyan-200 font-medium">{action.solution}</p>
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-500 mt-2">
                      <span>Est. cost: <span className="text-white font-mono">{action.estimated_cost_tnd.toLocaleString()} TND</span></span>
                      <span className="text-emerald-400">{action.expected_impact}</span>
                    </div>
                  </div>
                ))}
              </div>

              {proposedActions.length > 0 && (
                <div className="mt-4 p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl">
                  <p className="text-xs text-indigo-200">
                    <strong>Total Investment:</strong> 123,000 TND · <strong>Annual Savings:</strong> 82,000 TND · <strong>Payback:</strong> 18 months
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

function MetricCard({ icon, title, value, trend, trendColor }: any) {
  return (
    <div className="bg-[#121A2F] border border-white/5 rounded-2xl p-5 shadow-lg relative overflow-hidden group hover:border-white/10 transition-colors">
      <div className="absolute -right-4 -top-4 w-16 h-16 bg-white/5 rounded-full blur-xl group-hover:bg-white/10 transition-colors" />
      <div className="flex items-start justify-between mb-4 relative">
        <div className="p-2.5 bg-[#0A0F1C] border border-white/5 rounded-xl">
          {icon}
        </div>
      </div>
      <div className="relative">
        <h4 className="text-sm font-medium text-slate-400 mb-1">{title}</h4>
        <div className="text-3xl font-bold text-white tracking-tight mb-2 font-outfit">{value}</div>
        <div className={`text-xs font-medium ${trendColor}`}>{trend}</div>
      </div>
    </div>
  );
}

'use client';

import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { PredictionResponse, ZonePrediction } from '@/lib/types';
import CampusMap from '@/components/CampusMap';
import ReasoningPanel from '@/components/ReasoningPanel';
import ActionChecklist from '@/components/ActionChecklist';
import { CloudRain, Droplets, AlertTriangle, Zap } from 'lucide-react';
import clsx from 'clsx';

export default function Dashboard() {
  const [rainfall, setRainfall] = useState(5);
  const [prediction, setPrediction] = useState<PredictionResponse | null>(null);
  const [selectedZone, setSelectedZone] = useState<ZonePrediction | null>(null);
  const [loading, setLoading] = useState(false);
  
  type WeatherSource = 'era5' | 'live' | 'forecast';
  const [weatherSource, setWeatherSource] = useState<WeatherSource>('era5');

  // Open-Meteo API Integration
  useEffect(() => {
    if (weatherSource === 'era5') return;

    const fetchWeather = async () => {
      try {
        // Manouba, Tunisia Coordinates
        const res = await fetch('https://api.open-meteo.com/v1/forecast?latitude=36.81&longitude=10.06&current=precipitation&hourly=precipitation&timezone=Africa%2FTunis');
        const data = await res.json();
        
        let targetRain = 0;
        if (weatherSource === 'live' && data.current) {
          targetRain = data.current.precipitation || 0;
        } else if (weatherSource === 'forecast' && data.hourly && data.hourly.precipitation) {
          const next48h = data.hourly.precipitation.slice(0, 48);
          targetRain = Math.max(...next48h);
        }
        
        // If literally no rain is coming, inject a small realistic demo pulse 
        // for the "CRITICAL" presentation.
        if (targetRain === 0) {
            targetRain = 5; 
        }
        
        setRainfall(Math.round(targetRain));
      } catch (err) {
        console.error('Failed to fetch weather:', err);
      }
    };

    fetchWeather();
    const interval = setInterval(fetchWeather, 60000 * 5); // Refetch every 5 mins
    return () => clearInterval(interval);
  }, [weatherSource]);

  // Run prediction when rainfall changes
  useEffect(() => {
    const runPrediction = async () => {
      try {
        setLoading(true);
        const res = await api.predict({
          rainfall_mmh: rainfall,
          cumulative_6h: rainfall * 2.3,
          antecedent: rainfall > 20 ? 0.71 : rainfall > 10 ? 0.4 : 0.15,
          month: 1,
          hour: 7
        });
        setPrediction(res);

        // Auto-select highest risk zone or update currently selected zone
        if (res.zones.length > 0) {
          setSelectedZone(prev => {
            const highestRisk = res.zones[0]; // already sorted by probability
            // Always update current selection first
            if (prev) {
              const updated = res.zones.find(z => z.zone_id === prev.zone_id);
              if (updated) return updated;
            }
            // If no user selection or selection vanished, auto-select critical/high
            if (!prev && (highestRisk.risk_level === 'critical' || highestRisk.risk_level === 'high')) {
              return highestRisk;
            }
            return prev;
          });
        }
      } catch (err) {
        console.error('Prediction failed:', err);
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(runPrediction, 200);
    return () => clearTimeout(timer);
  }, [rainfall]);

  const handleZoneClick = useCallback((zone: ZonePrediction) => {
    setSelectedZone(prev => prev?.zone_id === zone.zone_id ? null : zone);
  }, []);

  const alertLevel = prediction?.campus_alert_level || 'LOW';

  return (
    <div className="flex flex-col h-full w-full bg-[#0d1321] text-slate-200">

      {/* ═══ TOP BAR — Centered Glowing Slider ═══ */}
      <div className="w-full h-[72px] bg-[#111827]/80 backdrop-blur-xl border-b border-white/5 px-6 flex items-center justify-between shrink-0 z-50 shadow-md">
        
        {/* LEFT: Branding */}
        <div className="flex items-center gap-3 w-[250px]">
          <img src="/icons/tanit-192.png" alt="TANIT Logo" className="h-10 w-10 object-contain drop-shadow-md" />
          <div>
            <div className="text-white font-display font-bold text-lg leading-none tracking-wide">TANIT</div>
            <div className="text-[10px] text-cyan-400 font-bold tracking-widest uppercase">Flood Intelligence</div>
          </div>
        </div>

        {/* CENTER: Massive Hero Slider */}
        <div className="flex-1 max-w-3xl flex flex-col justify-center px-10">
          <div className="flex items-end justify-between mb-2">
            <span className="text-[10px] uppercase tracking-widest font-bold text-cyan-400">Rainfall Intensity</span>
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-display font-bold text-white">{rainfall}</span>
              <span className="text-xs text-slate-400 font-medium">mm/h</span>
            </div>
          </div>
          <div className={clsx("flex items-center gap-4 transition-opacity duration-300", weatherSource !== 'era5' ? "opacity-30 pointer-events-none" : "opacity-100")}>
            <span className="text-xs font-mono text-slate-500">0</span>
            <input
              type="range"
              min="0" max="60" step="1"
              value={rainfall}
              onChange={(e) => setRainfall(parseInt(e.target.value))}
              className="tanit-slider flex-1"
              disabled={weatherSource !== 'era5'}
            />
            <span className="text-xs font-mono text-slate-500">60</span>
          </div>
        </div>

        {/* RIGHT: Controls & Alert */}
        <div className="flex items-center gap-4 w-[350px] justify-end">
          {/* Weather Source Selectors */}
          <div className="flex items-center bg-[#0a0f1c] rounded-lg p-1 border border-white/5">
            <button
              onClick={() => setWeatherSource('era5')}
              className={clsx("px-4 py-1.5 text-[10px] font-bold uppercase tracking-widest rounded-md transition-all", weatherSource === 'era5' ? "bg-cyan-500/20 text-cyan-400 shadow-sm" : "text-slate-500 hover:text-slate-300")}
            >
              Manual
            </button>
            <button
              onClick={() => setWeatherSource('live')}
              className={clsx("px-4 py-1.5 text-[10px] font-bold uppercase tracking-widest rounded-md transition-all", weatherSource === 'live' ? "bg-indigo-500/20 text-indigo-400 shadow-sm" : "text-slate-500 hover:text-slate-300")}
            >
              Live
            </button>
            <button
              onClick={() => setWeatherSource('forecast')}
              className={clsx("px-4 py-1.5 text-[10px] font-bold uppercase tracking-widest rounded-md transition-all", weatherSource === 'forecast' ? "bg-indigo-500/20 text-indigo-400 shadow-sm" : "text-slate-500 hover:text-slate-300")}
            >
              Forecast
            </button>
          </div>

          {/* Alert Level Pill */}
          <div className={clsx(
            "px-4 py-2 rounded-xl border border-white/10 font-bold text-[11px] uppercase tracking-widest flex items-center gap-2",
            alertLevel === 'CRITICAL' ? "bg-red-500/20 text-red-400 animate-pulse border-red-500/40" :
            alertLevel === 'HIGH' ? "bg-orange-500/20 text-orange-400 border-orange-500/40" :
            alertLevel === 'MODERATE' ? "bg-yellow-500/20 text-yellow-400 border-yellow-500/40" :
            "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
          )}>
            {alertLevel === 'CRITICAL' || alertLevel === 'HIGH' ? <AlertTriangle className="w-3.5 h-3.5" /> : <Zap className="w-3.5 h-3.5" />}
            {alertLevel}
          </div>
        </div>
      </div>

      {/* ═══ THREE COLUMNS (Rounded Glass Panels) ═══ */}
      <div className="flex flex-1 min-h-0 p-4 gap-4">

        {/* LEFT — Campus Risk Map */}
        <div className="flex-[4] relative rounded-2xl bg-[#131c2d] border border-white/5 overflow-hidden shadow-xl drop-shadow-2xl">
          <CampusMap
            predictions={prediction?.zones}
            onZoneClick={handleZoneClick}
            selectedZoneId={selectedZone?.zone_id}
          />

          {/* Zone status pills overlaid on map bottom */}
          <div className="absolute bottom-6 left-6 right-6 z-10 w-full">
            <div className="overflow-x-auto pb-4 flex gap-3 hide-scrollbar pr-12">
              {prediction?.zones.map(zone => (
                <button
                  key={zone.zone_id}
                  onClick={() => handleZoneClick(zone)}
                  className={clsx(
                    "flex-none w-28 py-2.5 px-3 rounded-2xl backdrop-blur-xl border transition-all text-center shrink-0 shadow-lg",
                    selectedZone?.zone_id === zone.zone_id
                      ? "ring-2 ring-cyan-500 bg-[#0d1321]/95"
                      : "bg-[#0d1321]/80 hover:bg-[#0d1321]",
                    zone.risk_level === 'critical' ? 'border-red-500/50' :
                    zone.risk_level === 'high' ? 'border-orange-500/50' :
                    zone.risk_level === 'moderate' ? 'border-yellow-500/50' : 'border-white/10'
                  )}
                >
                  <div className="text-[10px] text-slate-400 uppercase tracking-widest font-bold truncate mb-1">Zone {zone.zone_id}</div>
                  <div className={clsx(
                    "text-xl font-display font-bold",
                    zone.risk_level === 'critical' ? 'text-red-400' :
                    zone.risk_level === 'high' ? 'text-orange-400' :
                    zone.risk_level === 'moderate' ? 'text-yellow-400' : 'text-emerald-400'
                  )}>
                    {Math.round(zone.flood_probability * 100)}%
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* CENTER — AI Reasoning Panel */}
        <div className="w-[340px] rounded-2xl bg-[#131c2d] border border-white/5 shrink-0 shadow-xl overflow-hidden flex flex-col">
          <ReasoningPanel prediction={selectedZone} />
        </div>

        {/* RIGHT — Action Protocol Checklist */}
        <div className="w-[340px] rounded-2xl bg-[#131c2d] border border-white/5 shrink-0 shadow-xl overflow-hidden flex flex-col">
          <ActionChecklist
            prediction={selectedZone}
            riskLevel={selectedZone?.risk_level || alertLevel.toLowerCase()}
          />
        </div>
      </div>
    </div>
  );
}

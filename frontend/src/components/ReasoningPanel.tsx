'use client';

import { useState, useEffect, useRef } from 'react';
import { ZonePrediction } from '@/lib/types';
import { BrainCircuit, AlertTriangle, Clock, Activity, TrendingUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import clsx from 'clsx';

interface ReasoningPanelProps {
  prediction: ZonePrediction | null;
}

export default function ReasoningPanel({ prediction }: ReasoningPanelProps) {
  const [countdown, setCountdown] = useState(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Start countdown timer when prediction changes
  useEffect(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);

    if (prediction && prediction.onset_minutes > 0) {
      setCountdown(prediction.onset_minutes * 60); // convert to seconds
      intervalRef.current = setInterval(() => {
        setCountdown(prev => {
          if (prev <= 0) {
            if (intervalRef.current) clearInterval(intervalRef.current);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      setCountdown(0);
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [prediction?.zone_id, prediction?.onset_minutes]);

  const formatCountdown = (totalSeconds: number) => {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  // Normalize feature importances to percentages for SHAP-like display
  const getFeaturePercentages = () => {
    if (!prediction?.top_features?.length) return [];
    const maxImportance = prediction.top_features[0].importance;
    if (maxImportance === 0) return [];
    return prediction.top_features.slice(0, 3).map(f => ({
      ...f,
      percentage: Math.round((f.importance / maxImportance) * 100 * (prediction.flood_probability > 0.5 ? 1 : 0.6)),
    }));
  };

  if (!prediction) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center px-6">
        <div className="bg-white/5 p-4 rounded-2xl mb-4 flex items-center justify-center">
          <img src="/icons/tanit-192.png" alt="TANIT Model" className="w-12 h-12 object-contain opacity-40 drop-shadow-[0_0_15px_rgba(6,182,212,0.4)] grayscale" />
        </div>
        <p className="text-slate-400 text-sm font-medium">
          Select a zone or increase rainfall to see AI reasoning
        </p>
      </div>
    );
  }

  const features = getFeaturePercentages();
  const probPercent = Math.round(prediction.flood_probability * 100);
  const confidencePercent = Math.round(prediction.confidence * 100);

  return (
    <div className="h-full flex flex-col overflow-y-auto">
      {/* Header */}
      <div className="px-6 pt-6 pb-5 border-b border-white/5 bg-[#111827]/40">
        <div className="flex items-center gap-2 text-cyan-400 mb-1.5 opacity-90">
          <BrainCircuit className="w-4 h-4" />
          <span className="text-[10px] uppercase tracking-widest font-extrabold">LightGBM Reasoning</span>
        </div>
        <h2 className="text-xl font-display font-bold text-white tracking-wide">{prediction.zone_name}</h2>
      </div>

      <div className="flex-1 p-6 space-y-6">
        {/* Big Probability + Confidence + Countdown */}
        <div className="grid grid-cols-3 gap-3">
          {/* Probability */}
          <div className="bg-[#0a0f1c]/80 rounded-2xl p-4 border border-white/5 shadow-inner">
            <div className="text-slate-500 text-[9px] font-bold mb-1.5 uppercase tracking-widest flex items-center justify-center gap-1.5">
              <AlertTriangle className="w-3 h-3" /> Risk
            </div>
            <div className={clsx(
              "text-3xl font-bold font-mono text-center tracking-tight",
              probPercent > 60 ? "text-red-400 drop-shadow-[0_0_8px_rgba(248,113,113,0.5)]" :
              probPercent > 30 ? "text-orange-400 drop-shadow-[0_0_8px_rgba(251,146,60,0.5)]" : "text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.5)]"
            )}>
              {probPercent}%
            </div>
          </div>

          {/* Confidence */}
          <div className="bg-[#0a0f1c]/80 rounded-2xl p-4 border border-white/5 shadow-inner">
            <div className="text-slate-500 text-[9px] font-bold mb-1.5 uppercase tracking-widest flex items-center justify-center gap-1.5">
              <Activity className="w-3 h-3" /> Conf.
            </div>
            <div className="text-3xl font-bold font-mono text-center text-white/90 tracking-tight">
              {confidencePercent}%
            </div>
          </div>

          {/* Countdown Timer */}
          <div className={clsx(
            "rounded-2xl p-4 border shadow-inner transition-colors",
            prediction.risk_level === 'critical' || prediction.risk_level === 'high'
              ? "bg-red-950/30 border-red-500/20"
              : "bg-[#0a0f1c]/80 border-white/5"
          )}>
            <div className="text-slate-500 text-[9px] font-bold mb-1.5 uppercase tracking-widest flex items-center justify-center gap-1.5">
              <Clock className="w-3 h-3" /> Onset
            </div>
            <div className={clsx(
              "text-2xl pt-1 font-bold font-mono text-center tracking-tight",
              prediction.risk_level === 'critical' ? "text-red-400 drop-shadow-[0_0_8px_rgba(248,113,113,0.5)] animate-pulse" :
              prediction.risk_level === 'high' ? "text-orange-400" : "text-white/80"
            )}>
              {formatCountdown(countdown)}
            </div>
          </div>
        </div>

        {/* SHAP Feature Bars */}
        <div className="bg-[#0a0f1c]/40 rounded-2xl p-5 border border-white/5">
          <h3 className="text-[10px] font-bold text-slate-500 mb-4 uppercase tracking-widest flex items-center gap-2">
            <TrendingUp className="w-3.5 h-3.5" /> Top Influencing Factors
          </h3>
          <div className="space-y-4">
            {features.map((feat, idx) => (
              <div key={feat.feature}>
                <div className="flex justify-between text-xs font-medium mb-2">
                  <span className="text-slate-300">{feat.display_name}</span>
                  <span className="text-cyan-400 font-mono font-bold tracking-tight">{feat.percentage}%</span>
                </div>
                <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${feat.percentage}%` }}
                    transition={{ delay: 0.1 * idx, duration: 0.8, ease: "easeOut" }}
                    className={clsx(
                      "h-full rounded-full",
                      idx === 0 ? "bg-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.5)]" :
                      idx === 1 ? "bg-cyan-600" : "bg-cyan-700"
                    )}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recommended Action */}
        <div className={clsx(
          "rounded-2xl p-5 border shadow-lg backdrop-blur-md",
          prediction.risk_level === 'critical'
            ? "bg-red-950/40 border-red-500/20"
            : prediction.risk_level === 'high'
              ? "bg-orange-950/40 border-orange-500/20"
              : "bg-cyan-950/20 border-cyan-500/10"
        )}>
          <h3 className={clsx(
            "text-[9px] uppercase tracking-widest font-extrabold mb-2.5",
            prediction.risk_level === 'critical' ? "text-red-400" :
            prediction.risk_level === 'high' ? "text-orange-400" : "text-cyan-400"
          )}>
            Recommended Action
          </h3>
          <p className={clsx(
            "text-[13px] leading-relaxed font-medium",
            prediction.risk_level === 'critical' ? "text-red-200" :
            prediction.risk_level === 'high' ? "text-orange-200" : "text-cyan-100/90"
          )}>
            {prediction.risk_level === 'critical' || prediction.risk_level === 'high'
              ? `"Open bypass drain at south entrance before ${new Date(Date.now() + countdown * 1000).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}."`
              : prediction.recommended_action
            }
          </p>
        </div>
      </div>
    </div>
  );
}

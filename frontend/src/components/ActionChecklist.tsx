'use client';

import { useState, useEffect, useCallback } from 'react';
import { ZonePrediction } from '@/lib/types';
import { CheckCircle2, Circle, Shield, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import clsx from 'clsx';

interface ChecklistItem {
  id: string;
  label: string;
  checked: boolean;
  timestamp: string | null;
  isUrgent?: boolean;
}

interface ActionChecklistProps {
  prediction: ZonePrediction | null;
  riskLevel: string;
}

export default function ActionChecklist({ prediction, riskLevel }: ActionChecklistProps) {
  const [items, setItems] = useState<ChecklistItem[]>([]);

  // Reset checklist when zone/risk changes
  useEffect(() => {
    let baseItems: Omit<ChecklistItem, 'checked' | 'timestamp' | 'isUrgent'>[] = [];
    const zoneName = prediction?.zone_name || 'this zone';

    // Generate dynamic checklist based on the severity of the risk
    switch (riskLevel) {
      case 'low':
        baseItems = [
          { id: 'monitor', label: 'Monitor local weather updates periodically' },
          { id: 'standard_check', label: 'Ensure standard drainage clearways are free of debris' }
        ];
        break;
      case 'moderate':
        baseItems = [
          { id: 'inspect_bypass', label: `Inspect primary drainage bypass for ${zoneName}` },
          { id: 'alert_staff', label: 'Alert area supervisors and groundskeepers' },
          { id: 'equipment', label: 'Verify availability of water extraction equipment' }
        ];
        break;
      case 'high':
        baseItems = [
          { id: 'barrier', label: 'Pre-position water barriers at key building entrances' },
          { id: 'alert_sec', label: `Alert security coordinator for immediate ${zoneName} patrol` },
          { id: 'class_reroute', label: `Prepare temporary rerouting of ground-floor classes in ${zoneName}` },
          { id: 'comm', label: 'Draft warning notification for students and faculty' }
        ];
        break;
      case 'critical':
        baseItems = [
          { id: 'evac_labs', label: `IMMEDIATE EVACUATION of ground-floor labs and classes in ${zoneName}` },
          { id: 'deploy_barriers', label: 'Deploy all sandbags and structural water barriers' },
          { id: 'electrical', label: 'Cut off sub-surface electrical panels in vulnerable buildings' },
          { id: 'sms_alert', label: `Send emergency SMS evacuation alert to all students in ${zoneName}` }
        ];
        break;
      default:
        baseItems = [{ id: 'monitor', label: 'Monitor systemic conditions' }];
    }
    
    let generatedItems: Omit<ChecklistItem, 'checked' | 'timestamp'>[] = [...baseItems];

    // Prepend urgent drainage maintenance tasks if any exist in the zone (only if risk is not low)
    if (prediction?.drainage_points && riskLevel !== 'low') {
      const urgentDrains = prediction.drainage_points.filter(dp => dp.needs_maintenance);
      if (urgentDrains.length > 0) {
        const drainItems = urgentDrains.map(dp => ({
          id: `drain-${dp.id}`,
          label: `MAINTENANCE: Clear blocked drain ${dp.id} (Blockage Risk: ${Math.round(dp.blockage_risk * 100)}%)`,
          isUrgent: true
        }));
        generatedItems = [...drainItems, ...generatedItems];
      }
    }
    
    setItems(generatedItems.map(i => ({ ...i, checked: false, timestamp: null })));
  }, [prediction, riskLevel]);

  const toggleItem = useCallback((id: string) => {
    setItems(prev => prev.map(item => {
      if (item.id !== id) return item;
      if (item.checked) {
        return { ...item, checked: false, timestamp: null };
      }
      return {
        ...item,
        checked: true,
        timestamp: new Date().toLocaleTimeString('en-GB', {
          hour: '2-digit', minute: '2-digit', second: '2-digit'
        }),
      };
    }));
  }, []);

  const completedCount = items.filter(i => i.checked).length;
  const isHighRisk = riskLevel === 'critical' || riskLevel === 'high';

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="px-6 pt-6 pb-5 border-b border-white/5 bg-[#111827]/40">
        <div className="flex items-center gap-2 text-emerald-400 mb-1.5 opacity-90">
          <Shield className="w-4 h-4" />
          <span className="text-[10px] uppercase tracking-widest font-extrabold">Action Protocol</span>
        </div>
        <div className="flex items-center justify-between mt-1">
          <h2 className="text-xl font-display font-bold text-white tracking-wide">
            {isHighRisk ? 'High Risk Response' : 'Standard Monitoring'}
          </h2>
          <span className={clsx(
            "text-[10px] font-bold px-3 py-1 rounded-full border",
            completedCount === items.length
              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
              : "bg-white/5 text-slate-400 border-white/5"
          )}>
            {completedCount}/{items.length}
          </span>
        </div>
      </div>

      {/* Checklist Items */}
      <div className="flex-1 p-6 space-y-3.5 overflow-y-auto">
        <AnimatePresence mode="popLayout">
          {items.map((item, idx) => (
            <motion.button
              key={item.id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05, ease: "easeOut" }}
              onClick={() => toggleItem(item.id)}
              className={clsx(
                "w-full flex items-start gap-4 p-4 rounded-2xl border transition-all duration-200 text-left group shadow-sm",
                item.checked
                  ? "bg-emerald-950/30 border-emerald-500/20"
                  : item.isUrgent 
                    ? "bg-rose-950/20 border-rose-500/20 hover:bg-rose-900/40 shadow-[0_0_15px_rgba(244,63,94,0.05)]"
                    : isHighRisk
                      ? "bg-[#0a0f1c]/80 border-red-500/10 hover:border-red-500/30 hover:bg-[#111827]"
                      : "bg-[#0a0f1c]/80 border-white/5 hover:bg-white/5"
              )}
            >
              {/* Checkbox */}
              <div className="mt-0.5 flex-shrink-0">
                {item.checked ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                ) : (
                  <Circle className={clsx(
                    "w-5 h-5 transition-colors",
                    isHighRisk
                      ? "text-red-400/50 group-hover:text-red-400"
                      : "text-slate-500 group-hover:text-slate-300"
                  )} />
                )}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0 pt-0.5">
                <span className={clsx(
                  "text-[13px] font-medium block leading-snug transition-colors",
                  item.checked ? "text-emerald-400/80 line-through" : "text-slate-200"
                )}>
                  {item.label}
                </span>
                {item.timestamp && (
                  <span className="text-[10px] text-emerald-500/70 font-mono flex items-center gap-1.5 mt-2 uppercase tracking-widest font-bold">
                    <Clock className="w-3 h-3" />
                    Completed {item.timestamp}
                  </span>
                )}
              </div>
            </motion.button>
          ))}
        </AnimatePresence>
      </div>

      {/* Progress Bar */}
      <div className="px-6 pb-6 pt-2">
        <div className="h-2 w-full bg-[#0a0f1c] border border-white/5 rounded-full overflow-hidden shadow-inner">
          <motion.div
            className="h-full bg-emerald-500 rounded-full shadow-[0_0_10px_rgba(16,185,129,0.5)]"
            initial={{ width: 0 }}
            animate={{ width: `${(completedCount / items.length) * 100}%` }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          />
        </div>
        {completedCount === items.length && items.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-[10px] text-emerald-400 font-bold mt-3 text-center uppercase tracking-widest bg-emerald-500/10 py-2 rounded-lg border border-emerald-500/20"
          >
            ✓ Audit Trail Logged
          </motion.div>
        )}
      </div>
    </div>
  );
}

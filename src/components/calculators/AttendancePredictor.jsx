import React, { useState } from 'react';
import { Sliders, CheckCircle2, AlertOctagon, AlertTriangle, ShieldCheck, HelpCircle, RotateCcw } from 'lucide-react';

export const AttendancePredictor = ({ initialAttended = 0, initialTotal = 0, initialTarget = 75 }) => {
  const [attended, setAttended] = useState(initialAttended);
  const [total, setTotal] = useState(initialTotal);
  const [target, setTarget] = useState(initialTarget);

  const currentPercentage = total > 0 ? Number(((attended / total) * 100).toFixed(1)) : 0;

  // Recovery formula: (attended + x) / (total + x) >= target/100
  // x >= ( (target/100)*total - attended ) / ( 1 - target/100 )
  let consecutiveNeeded = 0;
  if (currentPercentage < target) {
    const numerator = (target / 100) * total - attended;
    const denominator = 1 - (target / 100);
    consecutiveNeeded = denominator > 0 ? Math.max(0, Math.ceil(numerator / denominator)) : 0;
  }

  // Safe bunk margin formula: attended / (total + y) >= target/100
  // y <= (attended / (target/100)) - total
  let safeBunks = 0;
  if (currentPercentage >= target && target > 0) {
    const maxTotal = Math.floor(attended / (target / 100));
    safeBunks = Math.max(0, maxTotal - total);
  }

  const isZero = total === 0;
  const isCritical = !isZero && currentPercentage < 75;
  const isWarning = !isZero && currentPercentage >= 75 && currentPercentage < 85;

  return (
    <div className="p-6 rounded-3xl bg-[#0B1026] border border-[#1A234A] space-y-6">
      
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1A234A] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#00FF9D]/15 text-[#00FF9D] border border-[#00FF9D]/30">
              VTU Statutory Math Engine
            </span>
          </div>
          <h3 className="text-lg font-bold text-white mt-1">Intelligent Attendance & Recovery Predictor</h3>
          <p className="text-xs text-slate-400">Calculate exact safe bunks or required consecutive sessions.</p>
        </div>

        <div className="text-right">
          <div className="text-xs text-slate-400 font-mono">Current Attendance</div>
          <div className={`text-3xl font-black font-mono ${
            isCritical ? 'text-[#FF0055]' : isWarning ? 'text-[#FFB800]' : 'text-[#00FF9D]'
          }`}>
            {currentPercentage}%
          </div>
        </div>
      </div>

      {/* Target Selector */}
      <div className="flex items-center gap-3">
        <span className="text-xs font-semibold text-slate-300">Target Benchmark:</span>
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#050814] border border-[#1A234A]">
          <button
            type="button"
            onClick={() => setTarget(75)}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
              target === 75
                ? 'bg-[#00F0FF] text-[#050814] shadow-neon-cyan'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            75% (VTU Statutory Minimum)
          </button>
          <button
            type="button"
            onClick={() => setTarget(85)}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
              target === 85
                ? 'bg-[#00FF9D] text-[#050814] shadow-neon-emerald'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            85% (Distinction Safe Zone)
          </button>
        </div>
      </div>

      {/* Sliders & Numeric Inputs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        
        {/* Total Scheduled Classes */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs font-semibold">
            <span className="text-slate-300">Total Scheduled Lectures</span>
            <span className="font-mono text-[#00F0FF]">{total} Classes</span>
          </div>
          <input
            type="range"
            min="0"
            max="120"
            value={total}
            onChange={(e) => {
              const val = Number(e.target.value);
              setTotal(val);
              if (attended > val) setAttended(val);
            }}
            className="w-full accent-[#00F0FF] cursor-pointer"
          />
          <div className="flex justify-between text-[10px] text-slate-500 font-mono">
            <span>0 min</span>
            <span>120 max</span>
          </div>
        </div>

        {/* Classes Attended */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs font-semibold">
            <span className="text-slate-300">Lectures Attended</span>
            <span className="font-mono text-[#00FF9D]">{attended} Classes</span>
          </div>
          <input
            type="range"
            min="0"
            max={total}
            value={attended}
            onChange={(e) => setAttended(Number(e.target.value))}
            className="w-full accent-[#00FF9D] cursor-pointer"
          />
          <div className="flex justify-between text-[10px] text-slate-500 font-mono">
            <span>0 min</span>
            <span>{total} max</span>
          </div>
        </div>

      </div>

      {/* Prediction Output Card */}
      <div className={`p-5 rounded-2xl border transition-all ${
        isZero
          ? 'bg-[#111836] border-[#1A234A]'
          : isCritical
          ? 'bg-[#FF0055]/10 border-[#FF0055] shadow-neon-crimson'
          : isWarning
          ? 'bg-[#FFB800]/10 border-[#FFB800]/50'
          : 'bg-[#00FF9D]/10 border-[#00FF9D]/50 shadow-neon-emerald'
      }`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              {isZero ? (
                <HelpCircle className="w-5 h-5 text-[#00F0FF]" />
              ) : isCritical ? (
                <AlertOctagon className="w-5 h-5 text-[#FF0055]" />
              ) : isWarning ? (
                <AlertTriangle className="w-5 h-5 text-[#FFB800]" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-[#00FF9D]" />
              )}
              <span className="font-bold text-sm text-white">
                {isZero
                  ? 'No Sessions Logged Yet — Adjust Sliders to Simulate'
                  : currentPercentage < target
                  ? `Shortage Detected: Target ${target}% Not Met`
                  : `Clearance Confirmed: Target ${target}% Met`}
              </span>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              {isZero
                ? 'Set total scheduled lectures and attended lectures above to model your 75% VTU attendance buffer or recovery quota.'
                : currentPercentage < target
                ? `You must attend the next ${consecutiveNeeded} consecutive classes without missing to reach ${target}%.`
                : `You are safely in compliance. You can miss up to ${safeBunks} more classes without breaching your ${target}% target.`}
            </p>
          </div>

          <div className="text-right flex-shrink-0">
            <span className="text-[10px] uppercase font-bold text-slate-400">
              {isZero ? 'Simulator Idle' : currentPercentage < target ? 'Consecutive Required' : 'Safe Bunk Margin'}
            </span>
            <div className={`text-2xl font-black font-mono ${
              isZero ? 'text-slate-400' : currentPercentage < target ? 'text-[#FF0055]' : 'text-[#00FF9D]'
            }`}>
              {isZero ? '0 Classes' : currentPercentage < target ? `${consecutiveNeeded} Classes` : `${safeBunks} Classes`}
            </div>
          </div>
        </div>
      </div>

    </div>
  );
};

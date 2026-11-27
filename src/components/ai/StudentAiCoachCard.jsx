import React from 'react';
import { Sparkles, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';

export const StudentAiCoachCard = ({ student }) => {
  const { subjects } = useApp();
  const att = student?.totalClasses > 0 ? student.overallAttendance : 0;
  const sgpa = student?.sgpa ?? 0;

  const isShortage = att < 75;
  const isWarning = att >= 75 && att < 85;

  // Dynamically identify lowest-scoring subject for this specific student
  let focusSubject = subjects?.[0] || { code: 'BCS501', name: 'Software Engineering & Project Management' };
  let lowestScore = 101;
  (subjects || []).forEach(sub => {
    const score = student?.marks?.[sub.code]?.total;
    if (typeof score === 'number' && score < lowestScore) {
      lowestScore = score;
      focusSubject = sub;
    }
  });

  return (
    <div className="p-6 rounded-3xl bg-gradient-to-br from-[#0B1026] via-[#111836] to-[#0B1026] border border-[#B026FF]/40 shadow-neon-purple space-y-4">
      
      <div className="flex items-center justify-between border-b border-[#1A234A] pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[#B026FF]/20 text-[#B026FF] border border-[#B026FF]/40">
            <Sparkles className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h3 className="text-base font-black text-white">AI Academic Performance Coach & Risk Radar</h3>
            <p className="text-xs text-slate-400">Autonomous evaluation predicting final exam clearance & honors</p>
          </div>
        </div>

        <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-full bg-[#B026FF]/20 text-[#B026FF] border border-[#B026FF]/30">
          Autonomous Coach v2.6
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        {/* Metric 1: Predicted Final Grade */}
        <div className="p-4 rounded-2xl bg-[#050814]/80 border border-[#1A234A] space-y-1">
          <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Projected Term Outcome</span>
          <div className="text-xl font-black font-mono text-[#00FF9D]">
            {sgpa >= 9.0 ? 'Honors Distinction (O/A+)' : sgpa >= 7.5 ? 'First Class (A/B+)' : 'Pass Standing'}
          </div>
          <p className="text-[11px] text-slate-400">Based on continuous internal marks & SEE weighting.</p>
        </div>

        {/* Metric 2: Attendance Threat Radar */}
        <div className="p-4 rounded-2xl bg-[#050814]/80 border border-[#1A234A] space-y-1">
          <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Attendance Clearance Status</span>
          <div className={`text-xl font-black font-mono ${
            isShortage ? 'text-[#FF0055]' : isWarning ? 'text-[#FFB800]' : 'text-[#00FF9D]'
          }`}>
            {isShortage ? 'Critical Risk (<75%)' : isWarning ? 'Caution Zone (75-85%)' : 'Eligible & Safe (≥85%)'}
          </div>
          <p className="text-[11px] text-slate-400">
            {isShortage ? 'Immediate class recovery mandated before exams.' : 'Unrestricted hall ticket entry.'}
          </p>
        </div>

        {/* Metric 3: Weak Course Focus */}
        <div className="p-4 rounded-2xl bg-[#050814]/80 border border-[#1A234A] space-y-1">
          <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Recommended Focus Course</span>
          <div className="text-base font-bold text-white truncate">
            {focusSubject.name} ({focusSubject.code})
          </div>
          <p className="text-[11px] text-slate-400">
            Revise key module notes and question bank to elevate your score above 90%.
          </p>
        </div>

      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
        <span className="text-xs text-slate-300">
          💡 <strong>Coach Advice:</strong> Complete the 5-question AI quiz in Module 2 to boost your test score by ~8%.
        </span>

        <Link
          to="/classroom"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#B026FF] hover:bg-[#c347ff] text-white shadow-neon-purple transition-all"
        >
          <span>Open Notes & Practice Quiz</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

    </div>
  );
};

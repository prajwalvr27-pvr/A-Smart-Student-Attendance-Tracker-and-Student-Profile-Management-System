import React, { useState } from 'react';
import { Sliders, Calculator, Award, CalendarCheck, Sparkles } from 'lucide-react';
import { FrontendLayout } from '../components/layout/FrontendLayout';
import { AttendancePredictor } from '../components/calculators/AttendancePredictor';
import { SgpaCgpaCalculator } from '../components/calculators/SgpaCgpaCalculator';
import { useApp } from '../context/AppContext';

export const CalculatorsPage = () => {
  const { currentStudent, subjects } = useApp();
  const [activeTab, setActiveTab] = useState('attendance'); // 'attendance' | 'sgpa'

  const totalClasses = currentStudent
    ? Object.values(currentStudent.attendance || {}).reduce((acc, a) => acc + (a.total || 0), 0)
    : 0;
  const attendedClasses = currentStudent
    ? Object.values(currentStudent.attendance || {}).reduce((acc, a) => acc + (a.attended || 0), 0)
    : 0;

  return (
    <FrontendLayout>
      <div className="space-y-8 animate-fadeIn pb-12">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#1A234A]">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-[#00FF9D]/15 text-[#00FF9D] border border-[#00FF9D]/30">
                Academic Calculations Suite
              </span>
              <span className="text-xs text-slate-400 font-mono">Autonomous VTU 10-Point Model</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight mt-1">
              Attendance & Academic Performance Studio
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Calculate statutory attendance compliance, predict recovery quotas, and run What-If SGPA projections.
            </p>
          </div>

          {/* Studio Tab Switcher */}
          <div className="flex items-center p-1 rounded-xl bg-[#0B1026] border border-[#1A234A]">
            <button
              onClick={() => setActiveTab('attendance')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
                activeTab === 'attendance'
                  ? 'bg-[#00FF9D] text-[#050814] shadow-neon-emerald'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <CalendarCheck className="w-4 h-4" />
              <span>Attendance Predictor</span>
            </button>

            <button
              onClick={() => setActiveTab('sgpa')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
                activeTab === 'sgpa'
                  ? 'bg-[#B026FF] text-white shadow-neon-purple'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Award className="w-4 h-4" />
              <span>SGPA & CGPA What-If</span>
            </button>
          </div>
        </div>

        {/* View Render */}
        {activeTab === 'attendance' ? (
          <AttendancePredictor
            initialAttended={attendedClasses}
            initialTotal={totalClasses}
            initialTarget={75}
          />
        ) : (
          <SgpaCgpaCalculator
            key={currentStudent?.usn || 'default'}
            initialSubjects={
              subjects?.length
                ? subjects.map(sub => {
                    const m = currentStudent?.marks?.[sub.code] || {};
                    return {
                      code: sub.code,
                      name: sub.name,
                      credits: sub.credits ?? 3,
                      cie1: m.cie1 ?? 0,
                      cie2: m.cie2 ?? 0,
                      assignment: m.assignment ?? 0,
                      see: m.see ?? 0
                    };
                  })
                : []
            }
          />
        )}

      </div>
    </FrontendLayout>
  );
};

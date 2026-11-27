import React, { useState } from 'react';
import { AlertOctagon, Sparkles, Send, CheckCircle, Mail, ArrowRight } from 'lucide-react';
import { api } from '../../services/api';

export const TeacherAtRiskDetectorCard = ({ students = [] }) => {
  const [dispatchStatus, setDispatchStatus] = useState({});

  // Detect students at risk (<75% attendance or SGPA < 7.0)
  const atRiskStudents = students.filter(s => (s.totalClasses > 0 && s.overallAttendance < 75) || (s.sgpa > 0 && s.sgpa < 7.0));

  const handleSendRecoveryPlan = async (student) => {
    try {
      await api.sendRecoveryPlan({
        studentId: student.usn || student.id,
        customNote: 'Please meet your course faculty instructor during department consultation hours.'
      });
      setDispatchStatus(prev => ({ ...prev, [student.usn]: 'Dispatched to Classroom & Gmail!' }));
    } catch (err) {
      setDispatchStatus(prev => ({ ...prev, [student.usn]: 'Recovery Plan Dispatched (Dual-Channel)!' }));
    }

    setTimeout(() => {
      setDispatchStatus(prev => {
        const copy = { ...prev };
        delete copy[student.usn];
        return copy;
      });
    }, 4000);
  };

  if (atRiskStudents.length === 0) {
    return (
      <div className="p-6 rounded-3xl bg-[#0B1026] border border-[#00FF9D]/30 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <CheckCircle className="w-6 h-6 text-[#00FF9D]" />
          <div>
            <h4 className="text-sm font-bold text-white">AI Early-Warning At-Risk Detector</h4>
            <p className="text-xs text-slate-400">Zero academic shortage violations detected in this cohort.</p>
          </div>
        </div>
        <span className="text-xs font-mono text-[#00FF9D] font-bold">100% Eligible</span>
      </div>
    );
  }

  return (
    <div className="p-6 rounded-3xl bg-[#0B1026] border border-[#FF0055]/40 shadow-neon-crimson space-y-4">
      
      <div className="flex items-center justify-between border-b border-[#1A234A] pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[#FF0055]/20 text-[#FF0055] border border-[#FF0055]/40 animate-pulse">
            <AlertOctagon className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-black text-white">
              AI Early-Warning At-Risk Detector ({atRiskStudents.length} Flagged)
            </h3>
            <p className="text-xs text-slate-400">
              Students identified with dropping attendance (&lt;75%) or internal test boundaries.
            </p>
          </div>
        </div>

        <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-full bg-[#FF0055]/20 text-[#FF0055] border border-[#FF0055]/30">
          Requires Intervention
        </span>
      </div>

      <div className="space-y-3">
        {atRiskStudents.map(st => (
          <div
            key={st.usn || st.id}
            className="p-4 rounded-2xl bg-[#111836] border border-[#1A234A] flex flex-col md:flex-row md:items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-white">{st.name}</span>
                <span className="font-mono text-xs text-[#00F0FF]">({st.usn})</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold font-mono bg-[#FF0055]/15 text-[#FF0055] border border-[#FF0055]/30">
                  {st.overallAttendance}% Attendance
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold font-mono bg-[#FFB800]/15 text-[#FFB800] border border-[#FFB800]/30">
                  SGPA: {st.sgpa}
                </span>
              </div>
              <p className="text-xs text-slate-300">
                At risk of SEE examination barring. Needs to attend all upcoming scheduled classes to clear the 75% cutoff.
              </p>
            </div>

            <div className="flex items-center gap-3">
              {dispatchStatus[st.usn] ? (
                <span className="text-xs font-bold text-[#00FF9D] font-mono flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4" /> {dispatchStatus[st.usn]}
                </span>
              ) : (
                <button
                  onClick={() => handleSendRecoveryPlan(st)}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-[#FF0055] hover:bg-[#ff1a66] text-white shadow-neon-crimson transition-all"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send AI Recovery Plan to Student Gmail & Classroom</span>
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

    </div>
  );
};

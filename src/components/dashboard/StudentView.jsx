import React, { useState } from 'react';
import {
  UserCheck,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Download,
  Printer,
  Sparkles,
  BookOpen,
  Award,
  TrendingUp,
  Flame,
  ShieldAlert,
  HelpCircle,
  ExternalLink,
  Mail,
  Phone
} from 'lucide-react';
import {
  Chart as ChartJS,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement
} from 'chart.js';
import { Radar, Bar } from 'react-chartjs-2';
import { useApp } from '../../context/AppContext';
import { AttendanceRing } from '../common/AttendanceRing';
import { MasterReportModal } from '../common/MasterReportModal';
import { StudentAiCoachCard } from '../ai/StudentAiCoachCard';
import { UserAvatar } from '../common/UserAvatar';

ChartJS.register(
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend
);

export const StudentView = () => {
  const {
    students,
    subjects,
    activeStudentUSN,
    setActiveStudentUSN,
    currentStudent
  } = useApp();

  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  // Active student reference
  const student = currentStudent || students[0];

  // Calculate needed classes if attendance is below 75%
  // Formula: (attended + x) / (total + x) >= 0.75
  // attended + x >= 0.75*total + 0.75*x
  // 0.25*x >= 0.75*total - attended
  // x >= (0.75*total - attended) / 0.25
  const subKeys = Object.keys(student.attendance || {});
  const totalClasses = subKeys.reduce((acc, code) => acc + (student.attendance[code]?.total || 0), 0);
  const attendedClasses = subKeys.reduce((acc, code) => acc + (student.attendance[code]?.attended || 0), 0);
  const shortageClassesNeeded = Math.max(
    0,
    Math.ceil((0.75 * totalClasses - attendedClasses) / 0.25)
  );

  // Radar Chart Data: Academic Mastery Radar
  const radarData = {
    labels: ['Software Engineering', 'Computer Networks', 'Database Management', 'Information Security', 'DBMS Laboratory'],
    datasets: [
      {
        label: 'CIE Knowledge Score',
        data: subjects.map(sub => {
          const m = student.marks[sub.code];
          return m ? Math.round(((m.cie1 + m.cie2) / 100) * 100) : 75;
        }),
        backgroundColor: 'rgba(0, 240, 255, 0.25)',
        borderColor: '#00F0FF',
        pointBackgroundColor: '#00F0FF',
        pointBorderColor: '#fff',
        pointHoverBackgroundColor: '#fff',
        pointHoverBorderColor: '#00F0FF',
        borderWidth: 2
      },
      {
        label: 'SEE Examination Score',
        data: subjects.map(sub => {
          const m = student.marks[sub.code];
          return m ? m.see : 70;
        }),
        backgroundColor: 'rgba(176, 38, 255, 0.25)',
        borderColor: '#B026FF',
        pointBackgroundColor: '#B026FF',
        pointBorderColor: '#fff',
        borderWidth: 2
      }
    ]
  };

  const radarOptions = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      r: {
        angleLines: { color: 'rgba(26, 35, 74, 0.6)' },
        grid: { color: 'rgba(26, 35, 74, 0.6)' },
        pointLabels: {
          color: '#94A3B8',
          font: { size: 10, family: 'Plus Jakarta Sans' }
        },
        ticks: {
          backdropColor: 'transparent',
          color: '#64748B',
          stepSize: 20
        },
        suggestedMin: 40,
        suggestedMax: 100
      }
    },
    plugins: {
      legend: {
        labels: { color: '#94A3B8', font: { size: 11 } }
      }
    }
  };

  // Bar Chart Data: Continuous Internal vs Final SEE
  const comparisonBarData = {
    labels: subjects.map(s => s.code),
    datasets: [
      {
        label: 'CIE Average (50)',
        data: subjects.map(s => {
          const m = student.marks[s.code];
          return m ? Math.round((m.cie1 + m.cie2) / 2) : 40;
        }),
        backgroundColor: 'rgba(0, 240, 255, 0.8)',
        borderRadius: 6
      },
      {
        label: 'SEE (Normalized to 50)',
        data: subjects.map(s => {
          const m = student.marks[s.code];
          return m ? Math.round(m.see * 0.5) : 40;
        }),
        backgroundColor: 'rgba(0, 255, 157, 0.8)',
        borderRadius: 6
      }
    ]
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      
      {/* Student Profile Header Card */}
      <div className="relative p-6 sm:p-8 rounded-3xl bg-[#0B1026] border border-[#00F0FF]/30 shadow-[0_0_35px_rgba(0,240,255,0.12)] overflow-hidden">
        
        {/* Glow ambient background */}
        <div className="absolute top-0 right-0 w-96 h-96 rounded-full bg-[#00F0FF]/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 w-80 h-80 rounded-full bg-[#B026FF]/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-8">
          
          {/* Left Avatar & Identity */}
          <div className="flex flex-col sm:flex-row items-center text-center sm:text-left gap-6">
            <div className="relative group">
              <UserAvatar
                src={student.avatar}
                name={student.name}
                role="student"
                size="xl"
                showRoleBadge
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <span className="px-2.5 py-0.5 rounded-md text-xs font-mono font-bold bg-[#00F0FF]/15 text-[#00F0FF] border border-[#00F0FF]/30">
                  {student.usn}
                </span>
                <span className="text-xs text-slate-400 font-semibold">
                  {student.department} • Semester {student.semester} (Sec {student.section})
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                {student.name}
              </h1>

              <p className="text-xs text-slate-400 font-mono">
                {student.email} • {student.phone}
              </p>

              {/* Achievements Badges */}
              <div className="pt-2 flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
                {student.achievements?.map((ach, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#B026FF]/15 text-[#B026FF] border border-[#B026FF]/30"
                  >
                    <Award className="w-3 h-3 text-[#B026FF]" />
                    {ach}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Right Metrics & Circular Gauge */}
          <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-8 pt-4 lg:pt-0 border-t lg:border-t-0 border-[#1A234A] w-full lg:w-auto">
            
            {/* SGPA & CGPA Counters */}
            <div className="space-y-3 text-center sm:text-right">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Current SGPA</div>
                <div className="text-3xl font-black font-mono text-[#00FF9D] tracking-tight">{student.sgpa}</div>
                <div className="text-[10px] text-slate-500 font-semibold">Scale: 10.0</div>
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Cumulative CGPA</div>
                <div className="text-xl font-bold font-mono text-white">{student.cgpa}</div>
              </div>
            </div>

            {/* Circular Attendance Ring */}
            <div className="pl-4 sm:border-l border-[#1A234A]">
              <AttendanceRing
                percentage={student.overallAttendance}
                size={110}
                strokeWidth={9}
                label="Overall"
              />
            </div>

            {/* Student Switcher for testing different student scenarios */}
            <div className="w-full sm:w-auto flex flex-col items-center gap-2">
              <label className="text-[10px] uppercase font-bold text-slate-400">Preview Other Student</label>
              <select
                value={activeStudentUSN}
                onChange={(e) => setActiveStudentUSN(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-[#111836] border border-[#1A234A] text-xs font-semibold text-white focus:outline-none focus:border-[#00F0FF]"
              >
                {students.map(s => (
                  <option key={s.usn} value={s.usn}>
                    {s.name} ({s.overallAttendance}%)
                  </option>
                ))}
              </select>

              <button
                onClick={() => setIsReportModalOpen(true)}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#00F0FF] text-[#050814] shadow-neon-cyan hover:bg-[#3af4ff] transition-all"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Transcript PDF</span>
              </button>
            </div>

          </div>

        </div>

        {/* Skills Tag Cloud */}
        <div className="mt-6 pt-4 border-t border-[#1A234A] flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold text-slate-400 mr-2 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-[#00F0FF]" /> Verified Skillset:
          </span>
          {student.skills?.map((skill, idx) => (
            <span
              key={idx}
              className="px-2.5 py-0.5 rounded-lg text-xs font-mono font-medium bg-[#111836] text-slate-200 border border-[#1A234A]"
            >
              {skill}
            </span>
          ))}
        </div>

      </div>

      {/* Embedded AI Performance Coach & Risk Radar Card */}
      <StudentAiCoachCard student={student} />

      {/* ======================================================== */}
      {/* AUTOMATED ATTENDANCE SHORTAGE ALERT BANNER               */}
      {/* ======================================================== */}
      {student.overallAttendance < 75 ? (
        <div className="p-5 rounded-2xl bg-[#FF0055]/10 border-2 border-[#FF0055] shadow-neon-crimson flex flex-col md:flex-row md:items-center justify-between gap-4 animate-shake">
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-xl bg-[#FF0055]/20 text-[#FF0055] border border-[#FF0055]/40 flex-shrink-0 animate-pulse">
              <AlertOctagon className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wider px-2 py-0.5 rounded bg-[#FF0055] text-white">
                  Critical Shortage Warning
                </span>
                <span className="text-xs text-[#FF0055] font-mono font-bold">
                  {student.overallAttendance}% (Below 75% Statutory Limit)
                </span>
              </div>
              <h3 className="text-base font-bold text-white mt-1">
                SEE Examination Hall Ticket Barring Alert
              </h3>
              <p className="text-xs text-slate-300 mt-1 max-w-3xl leading-relaxed">
                As per Autonomous Academic Regulations, your current cumulative attendance is below the mandatory 75% cutoff. You are at imminent risk of being barred from taking the Semester End Examinations (SEE).
              </p>
              <div className="mt-2.5 inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[#050814]/80 border border-[#FF0055]/40 text-xs font-bold text-white">
                <Flame className="w-4 h-4 text-[#FF0055]" />
                Action Required: You must attend the next <span className="text-[#FF0055] underline font-mono text-sm">{shortageClassesNeeded} consecutive classes</span> without absenting to recover eligibility.
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-[#FF0055]/20 text-[#FF0055] border border-[#FF0055]/40 shadow-[0_0_10px_rgba(255,0,85,0.2)]">
                  <Mail className="w-3 h-3 text-[#FF0055]" />
                  <span>Instant Shortage Warning Active on Gmail: <strong className="text-white font-mono">{student.email}</strong></span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-[#00FF9D]/15 text-[#00FF9D] border border-[#00FF9D]/40 shadow-[0_0_10px_rgba(0,255,157,0.2)]">
                  <Phone className="w-3 h-3 text-[#00FF9D]" />
                  <span>SMS Dispatched to Phone: <strong className="text-white font-mono">{student.phone || '+91 98765 43210'}</strong></span>
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={() => setIsReportModalOpen(true)}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-[#FF0055] text-white shadow-neon-crimson flex items-center justify-center gap-2 flex-shrink-0"
          >
            <ShieldAlert className="w-4 h-4" />
            <span>Generate Condone Form</span>
          </button>
        </div>
      ) : student.overallAttendance < 85 ? (
        <div className="p-5 rounded-2xl bg-[#FFB800]/10 border border-[#FFB800]/50 shadow-[0_0_20px_rgba(255,184,0,0.15)] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-xl bg-[#FFB800]/20 text-[#FFB800] border border-[#FFB800]/40 flex-shrink-0">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wider px-2 py-0.5 rounded bg-[#FFB800] text-[#050814]">
                  Cautionary Boundary
                </span>
                <span className="text-xs text-[#FFB800] font-mono font-bold">
                  {student.overallAttendance}% (Within 75% - 85% Buffer)
                </span>
              </div>
              <h3 className="text-base font-bold text-white mt-1">
                Caution: Approaching Attendance Shortage Zone
              </h3>
              <p className="text-xs text-slate-300 mt-1 max-w-3xl leading-relaxed">
                You are currently eligible for examinations, but you are close to the 75% threshold. Ensure you do not miss scheduled laboratory sessions or theory lectures in the coming weeks.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-2xl bg-[#00FF9D]/10 border border-[#00FF9D]/40 shadow-neon-emerald flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-[#00FF9D]/20 text-[#00FF9D]">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-bold text-white">Full Examination Eligibility Confirmed</span>
              <p className="text-[11px] text-slate-300">
                Your overall attendance of <span className="font-mono font-bold text-[#00FF9D]">{student.overallAttendance}%</span> fulfills all autonomous requirements with distinction.
              </p>
            </div>
          </div>
          <span className="text-xs font-bold font-mono px-3 py-1 rounded-full bg-[#00FF9D]/20 text-[#00FF9D] border border-[#00FF9D]/30">
            Good Standing
          </span>
        </div>
      )}

      {/* ======================================================== */}
      {/* SUBJECT-WISE ATTENDANCE PROGRESS GAUGES                  */}
      {/* ======================================================== */}
      <div id="attendance-section" className="p-6 rounded-3xl bg-[#0B1026] border border-[#1A234A] space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[#00F0FF]" />
              Subject-wise Attendance Progress & Quotas
            </h3>
            <p className="text-xs text-slate-400">Classroom attendance telemetry broken down per course</p>
          </div>
          <span className="text-xs font-mono text-slate-400">Min Threshold: 75%</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {subjects.map((sub) => {
            const att = student.attendance[sub.code] || { attended: 0, total: 0, percentage: 0 };
            const isCritical = att.percentage < 75;
            const isWarning = att.percentage >= 75 && att.percentage < 85;

            const progressColor = isCritical ? 'bg-[#FF0055]' : isWarning ? 'bg-[#FFB800]' : 'bg-[#00FF9D]';
            const glowClass = isCritical ? 'shadow-neon-crimson' : isWarning ? '' : 'shadow-neon-emerald';

            return (
              <div
                key={sub.code}
                className="p-4 rounded-2xl bg-[#111836] border border-[#1A234A] hover:border-[#00F0FF]/40 transition-all space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-[#00F0FF]">{sub.code}</span>
                    <h4 className="font-bold text-xs text-white leading-tight mt-0.5 line-clamp-1">{sub.name}</h4>
                    <span className="text-[10px] text-slate-400">{sub.faculty}</span>
                  </div>

                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                    isCritical
                      ? 'bg-[#FF0055]/15 text-[#FF0055] border border-[#FF0055]/30'
                      : isWarning
                      ? 'bg-[#FFB800]/15 text-[#FFB800] border border-[#FFB800]/30'
                      : 'bg-[#00FF9D]/15 text-[#00FF9D] border border-[#00FF9D]/30'
                  }`}>
                    {att.percentage}%
                  </span>
                </div>

                {/* Progress Bar Gauge */}
                <div className="space-y-1">
                  <div className="h-2 w-full bg-[#050814] rounded-full overflow-hidden p-0.5">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${progressColor} ${glowClass}`}
                      style={{ width: `${Math.min(100, att.percentage)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                    <span>{att.attended} Attended</span>
                    <span>{att.total} Total Sessions</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ======================================================== */}
      {/* UPDATED CIE / SEE ACADEMIC MARKS & RESULTS TABLE         */}
      {/* ======================================================== */}
      <div id="academic-marks-section" className="p-6 rounded-3xl bg-[#0B1026] border border-[#1A234A] space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-[#B026FF]" />
              Updated CIE / SEE Results & Letter Grades
            </h3>
            <p className="text-xs text-slate-400">
              Continuous evaluation marks updated directly by subject instructors in real-time.
            </p>
          </div>
          <span className="text-xs font-mono px-3 py-1 rounded-full bg-[#B026FF]/15 text-[#B026FF] border border-[#B026FF]/30">
            Current SGPA: {student.sgpa}
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#1A234A]">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#111836] border-b border-[#1A234A] text-slate-300 font-semibold">
                <th className="py-3 px-4">Subject Code</th>
                <th className="py-3 px-4">Course Title</th>
                <th className="py-3 px-4 text-center">Credits</th>
                <th className="py-3 px-4 text-center">CIE 1 (50)</th>
                <th className="py-3 px-4 text-center">CIE 2 (50)</th>
                <th className="py-3 px-4 text-center">Assignment (20)</th>
                <th className="py-3 px-4 text-center">SEE (100)</th>
                <th className="py-3 px-4 text-center">Total (100)</th>
                <th className="py-3 px-4 text-center">Grade</th>
                <th className="py-3 px-4 text-center">Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A234A]">
              {subjects.map((sub) => {
                const m = student.marks[sub.code] || {
                  cie1: 40,
                  cie2: 40,
                  assignment: 18,
                  see: 80,
                  total: 84,
                  grade: 'A+',
                  gradePoint: 9
                };

                return (
                  <tr key={sub.code} className="hover:bg-[#111836]/40 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-[#00F0FF]">{sub.code}</td>
                    <td className="py-3 px-4 text-white font-medium">{sub.name}</td>
                    <td className="py-3 px-4 text-center font-mono">{sub.credits}</td>
                    <td className="py-3 px-4 text-center font-mono">{m.cie1}</td>
                    <td className="py-3 px-4 text-center font-mono">{m.cie2}</td>
                    <td className="py-3 px-4 text-center font-mono">{m.assignment}</td>
                    <td className="py-3 px-4 text-center font-mono">{m.see}</td>
                    <td className="py-3 px-4 text-center font-mono font-black text-white text-sm">
                      {m.total}
                    </td>
                    <td className="py-3 px-4 text-center font-bold">
                      <span className={`px-2 py-0.5 rounded text-xs font-mono ${
                        m.grade === 'O' || m.grade === 'A+'
                          ? 'bg-[#00FF9D]/15 text-[#00FF9D] border border-[#00FF9D]/30'
                          : m.grade === 'A' || m.grade === 'B+'
                          ? 'bg-[#00F0FF]/15 text-[#00F0FF] border border-[#00F0FF]/30'
                          : 'bg-[#FFB800]/15 text-[#FFB800] border border-[#FFB800]/30'
                      }`}>
                        {m.grade}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-bold text-[#00FF9D]">
                      {m.gradePoint}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ======================================================== */}
      {/* PERFORMANCE TREND CHARTS                                 */}
      {/* ======================================================== */}
      <div id="analytics-section" className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Radar Chart: Academic Domain Mastery */}
        <div className="p-6 rounded-3xl bg-[#0B1026] border border-[#1A234A] space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">Subject Mastery Radar</h3>
              <p className="text-xs text-slate-400">Continuous Evaluation vs Semester End Exams</p>
            </div>
            <TrendingUp className="w-5 h-5 text-[#00F0FF]" />
          </div>
          <div className="h-64 relative flex items-center justify-center">
            <Radar data={radarData} options={radarOptions} />
          </div>
        </div>

        {/* Bar Chart: CIE vs SEE Score Alignment */}
        <div className="p-6 rounded-3xl bg-[#0B1026] border border-[#1A234A] space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">CIE & SEE Comparison</h3>
              <p className="text-xs text-slate-400">Normalized internal evaluation comparison</p>
            </div>
            <Award className="w-5 h-5 text-[#00FF9D]" />
          </div>
          <div className="h-64 relative">
            <Bar
              data={comparisonBarData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                  y: {
                    grid: { color: 'rgba(26, 35, 74, 0.6)' },
                    ticks: { color: '#94A3B8' },
                    max: 50
                  },
                  x: {
                    grid: { color: 'rgba(26, 35, 74, 0.4)' },
                    ticks: { color: '#94A3B8' }
                  }
                },
                plugins: {
                  legend: {
                    labels: { color: '#94A3B8', font: { size: 10 } }
                  }
                }
              }}
            />
          </div>
        </div>

      </div>

      {/* Printable Master Report Modal specifically for this student */}
      <MasterReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        specificStudent={student}
      />

    </div>
  );
};

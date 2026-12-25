import React from 'react';
import { X, Printer, Download, ShieldCheck, CheckCircle2, AlertTriangle, XCircle, FileText } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const MasterReportModal = ({ isOpen, onClose, specificStudent = null }) => {
  const { students, subjects, exportStudentsCSV } = useApp();

  if (!isOpen) return null;

  const dataList = specificStudent ? [specificStudent] : students;
  const criticalCount = students.filter(s => s.totalClasses > 0 && s.overallAttendance < 75).length;
  const studentsWithAtt = students.filter(s => s.totalClasses > 0);
  const avgAttendance = studentsWithAtt.length > 0
    ? (studentsWithAtt.reduce((acc, s) => acc + s.overallAttendance, 0) / studentsWithAtt.length).toFixed(1)
    : '0.0';
  const studentsWithGrades = students.filter(s => Number(s.sgpa) > 0);
  const avgSGPA = studentsWithGrades.length > 0
    ? (studentsWithGrades.reduce((acc, s) => acc + Number(s.sgpa), 0) / studentsWithGrades.length).toFixed(2)
    : '0.00';

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-5xl my-8 bg-[#0B1026] border border-[#00F0FF]/30 rounded-2xl shadow-[0_0_50px_rgba(0,240,255,0.2)] overflow-hidden text-slate-100">
        
        {/* Action Header - hidden during print */}
        <div className="no-print flex items-center justify-between px-6 py-4 bg-[#111836] border-b border-[#1A234A]">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[#00F0FF]/10 text-[#00F0FF] border border-[#00F0FF]/30">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-white">
                {specificStudent ? `Student Academic Audit Dossier - ${specificStudent.usn}` : 'Institutional Master Academic & Attendance Report'}
              </h3>
              <p className="text-xs text-slate-400">Official VTU / Autonomous Academic Compliance Record</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!specificStudent && (
              <button
                onClick={exportStudentsCSV}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1A234A] hover:bg-[#223063] text-xs font-semibold text-slate-200 transition-all border border-slate-700 hover:border-[#00F0FF]/50"
              >
                <Download className="w-4 h-4 text-[#00F0FF]" />
                Export CSV
              </button>
            )}
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#00F0FF] hover:bg-[#00d0e0] text-[#050814] text-xs font-bold transition-all shadow-neon-cyan"
            >
              <Printer className="w-4 h-4" />
              Print / Save PDF
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors ml-2"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div className="p-8 space-y-6 bg-[#0B1026] print:bg-white print:text-black">
          {/* Institutional Header */}
          <div className="flex items-center justify-between border-b border-[#1A234A] print:border-gray-300 pb-6">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-[#00F0FF] to-[#B026FF] flex items-center justify-center font-black text-black text-xl shadow-neon-cyan print:border">
                ST
              </div>
              <div>
                <h1 className="text-2xl font-black tracking-tight text-white print:text-black">
                  INSTITUTE OF TECHNOLOGY & SCIENCE
                </h1>
                <p className="text-xs text-slate-400 print:text-gray-600 font-mono">
                  Autonomous Institute Affiliated to VTU | NAAC A++ Accredited
                </p>
                <p className="text-xs text-[#00F0FF] print:text-blue-600 font-semibold mt-0.5">
                  Office of the Controller of Examinations & Academic Audit Cell
                </p>
              </div>
            </div>

            <div className="text-right text-xs text-slate-400 print:text-gray-600 space-y-1">
              <div><span className="font-semibold text-slate-300 print:text-gray-800">Doc Ref:</span> AGY/ACAD/2026-6S</div>
              <div><span className="font-semibold text-slate-300 print:text-gray-800">Generated:</span> {new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
              <div className="flex items-center gap-1 justify-end text-[#00FF9D] print:text-emerald-700 font-semibold">
                <ShieldCheck className="w-4 h-4" /> Digitally Verified
              </div>
            </div>
          </div>

          {/* Institutional Summary KPI Row (Only on Master Report) */}
          {!specificStudent && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 rounded-xl bg-[#111836]/60 border border-[#1A234A] print:bg-gray-100 print:border-gray-300">
              <div>
                <div className="text-xs text-slate-400 print:text-gray-600">Total Enrolled Cohort</div>
                <div className="text-xl font-bold font-mono text-white print:text-black">{students.length} Students</div>
              </div>
              <div>
                <div className="text-xs text-slate-400 print:text-gray-600">Mean Institutional Attendance</div>
                <div className="text-xl font-bold font-mono text-[#00F0FF] print:text-blue-700">{avgAttendance}%</div>
              </div>
              <div>
                <div className="text-xs text-slate-400 print:text-gray-600">Cohort Average SGPA</div>
                <div className="text-xl font-bold font-mono text-[#00FF9D] print:text-emerald-700">{avgSGPA} / 10.0</div>
              </div>
              <div>
                <div className="text-xs text-slate-400 print:text-gray-600">Critical Shortages (&lt;75%)</div>
                <div className="text-xl font-bold font-mono text-[#FF0055] print:text-red-600">{criticalCount} Flagged</div>
              </div>
            </div>
          )}

          {/* Student Dossier Table */}
          <div className="space-y-4">
            <h4 className="text-sm font-bold uppercase tracking-wider text-slate-300 print:text-gray-800">
              {specificStudent ? 'Student Profile & Academic Transcript' : 'Student Attendance & Academic Standing Roster'}
            </h4>

            <div className="overflow-x-auto rounded-xl border border-[#1A234A] print:border-gray-300">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#111836] print:bg-gray-200 border-b border-[#1A234A] print:border-gray-300 text-slate-300 print:text-gray-800 font-semibold">
                    <th className="py-3 px-4">USN</th>
                    <th className="py-3 px-4">Student Name</th>
                    <th className="py-3 px-4">Dept / Sem</th>
                    <th className="py-3 px-4 text-center">Attendance %</th>
                    <th className="py-3 px-4 text-center">Eligibility Status</th>
                    <th className="py-3 px-4 text-center">SGPA</th>
                    <th className="py-3 px-4 text-center">CGPA</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1A234A] print:divide-gray-200">
                  {dataList.map((st) => (
                    <tr key={st.usn} className="hover:bg-[#111836]/40 print:hover:bg-transparent">
                      <td className="py-3 px-4 font-mono font-bold text-[#00F0FF] print:text-blue-700">{st.usn}</td>
                      <td className="py-3 px-4 font-semibold text-white print:text-black">
                        {st.name}
                        <div className="text-[10px] text-slate-400 print:text-gray-500">{st.email}</div>
                      </td>
                      <td className="py-3 px-4 text-slate-300 print:text-gray-700">{st.department} - Sem {st.semester}</td>
                      <td className="py-3 px-4 text-center font-mono font-bold text-white print:text-black">
                        {st.totalClasses > 0 ? `${st.overallAttendance}%` : 'No Sessions'}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {st.totalClasses === 0 ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#111836] text-slate-400 border border-[#1A234A] print:border-gray-400">
                            Pending
                          </span>
                        ) : st.overallAttendance < 75 ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FF0055]/15 text-[#FF0055] border border-[#FF0055]/30 print:border-red-500">
                            <XCircle className="w-3 h-3" /> Condone Required (&lt;75%)
                          </span>
                        ) : st.overallAttendance < 85 ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FFB800]/15 text-[#FFB800] border border-[#FFB800]/30 print:border-yellow-600">
                            <AlertTriangle className="w-3 h-3" /> Warning (75-85%)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#00FF9D]/15 text-[#00FF9D] border border-[#00FF9D]/30 print:border-emerald-600">
                            <CheckCircle2 className="w-3 h-3" /> Eligible (&gt;=85%)
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center font-mono font-bold text-[#00FF9D] print:text-emerald-700">
                        {st.sgpa}
                      </td>
                      <td className="py-3 px-4 text-center font-mono font-bold text-slate-300 print:text-gray-800">
                        {st.cgpa}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* If specific student, show Course-wise details */}
          {specificStudent && (
            <div className="space-y-3">
              <h4 className="text-sm font-bold uppercase tracking-wider text-slate-300 print:text-gray-800">
                Course-wise Continuous Internal Evaluation (CIE) & Semester End Exam (SEE)
              </h4>
              <div className="overflow-x-auto rounded-xl border border-[#1A234A] print:border-gray-300">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#111836] print:bg-gray-200 border-b border-[#1A234A] print:border-gray-300 text-slate-300 print:text-gray-800 font-semibold">
                      <th className="py-2.5 px-3">Code</th>
                      <th className="py-2.5 px-3">Subject Name</th>
                      <th className="py-2.5 px-2 text-center">Assign 1 (25)</th>
                      <th className="py-2.5 px-2 text-center">IA 1 (25)</th>
                      <th className="py-2.5 px-2 text-center">Assign 2 (25)</th>
                      <th className="py-2.5 px-2 text-center">IA 2 (25)</th>
                      <th className="py-2.5 px-2 text-center">Lab (50)</th>
                      <th className="py-2.5 px-2 text-center">Avg Sums (50)</th>
                      <th className="py-2.5 px-2 text-center">Internal (50)</th>
                      <th className="py-2.5 px-2 text-center">SEE (100)</th>
                      <th className="py-2.5 px-2 text-center">Total (100)</th>
                      <th className="py-2.5 px-3 text-center">Grade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1A234A] print:divide-gray-200">
                    {subjects.map(sub => {
                      const m = specificStudent.marks[sub.code] || {};
                      return (
                        <tr key={sub.code}>
                          <td className="py-2.5 px-3 font-mono font-semibold text-[#00F0FF] print:text-blue-700">{sub.code}</td>
                          <td className="py-2.5 px-3 text-white print:text-black">{sub.name}</td>
                          <td className="py-2.5 px-2 text-center font-mono">{m.assignTest1 ?? m.unitTest1 ?? '-'}</td>
                          <td className="py-2.5 px-2 text-center font-mono">{m.ia1 ?? (m.cie1 ? m.cie1 / 2 : '-')}</td>
                          <td className="py-2.5 px-2 text-center font-mono">{m.assignTest2 ?? m.unitTest2 ?? '-'}</td>
                          <td className="py-2.5 px-2 text-center font-mono">{m.ia2 ?? (m.cie2 ? m.cie2 / 2 : '-')}</td>
                          <td className="py-2.5 px-2 text-center font-mono">{sub.hasLab || m.hasLab ? (m.labMarks ?? '-') : '—'}</td>
                          <td className="py-2.5 px-2 text-center font-mono">{m.bothAvg ?? '-'}</td>
                          <td className="py-2.5 px-2 text-center font-mono font-bold text-[#00F0FF] print:text-blue-700">{m.internalTotal ?? '-'}</td>
                          <td className="py-2.5 px-2 text-center font-mono">{m.see ?? '-'}</td>
                          <td className="py-2.5 px-2 text-center font-mono font-bold text-white print:text-black">{m.total ?? '-'}</td>
                          <td className="py-2.5 px-3 text-center font-bold text-[#00FF9D] print:text-emerald-700">{m.grade ?? '-'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Institutional Sign-off & Verification */}
          <div className="pt-8 border-t border-[#1A234A] print:border-gray-300 grid grid-cols-3 gap-6 text-center text-xs text-slate-400 print:text-gray-700">
            <div>
              <div className="h-10 mb-2 border-b border-dashed border-slate-700 print:border-gray-400" />
              <div className="font-semibold text-slate-300 print:text-gray-800">Faculty Mentor / Advisor</div>
              <div>Dept. of Information Science</div>
            </div>
            <div>
              <div className="h-10 mb-2 border-b border-dashed border-slate-700 print:border-gray-400" />
              <div className="font-semibold text-slate-300 print:text-gray-800">Head of the Department</div>
              <div>Dean Academic Affairs</div>
            </div>
            <div>
              <div className="h-10 mb-2 border-b border-dashed border-slate-700 print:border-gray-400 flex items-center justify-center">
                <span className="text-[10px] text-[#00F0FF] print:text-blue-700 border border-[#00F0FF]/30 px-2 py-0.5 rounded font-mono">
                  [DIGITAL AUDIT SEAL 2026]
                </span>
              </div>
              <div className="font-semibold text-slate-300 print:text-gray-800">Controller of Examinations</div>
              <div>Academic Compliance Board</div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

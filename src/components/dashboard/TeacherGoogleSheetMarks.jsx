import React, { useState, useEffect, useMemo } from 'react';
import {
  Table2,
  Save,
  Check,
  AlertTriangle,
  Lock,
  Unlock,
  Mail,
  Send,
  Download,
  Search,
  CheckCircle2,
  XCircle,
  FlaskConical,
  RefreshCw,
  Bell
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { evaluateSubjectMarks } from '../../data/studentsRoster';
import { api } from '../../services/api';

const EXCEL_COL_LETTERS = (hasLab) =>
  hasLab
    ? ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P']
    : ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O'];

export const TeacherGoogleSheetMarks = ({
  marksSubject,
  onSubjectChange
}) => {
  const { students, subjects, bulkSaveTeacherMarks } = useApp();

  const activeSubMeta = useMemo(
    () => subjects.find(s => s.code === marksSubject) || subjects[0],
    [subjects, marksSubject]
  );

  const [hasLab, setHasLab] = useState(() => Boolean(activeSubMeta?.hasLab));
  const [sheetRows, setSheetRows] = useState({});
  const [searchTerm, setSearchTerm] = useState('');
  const [eligibilityFilter, setEligibilityFilter] = useState('ALL'); // 'ALL' | 'SHORTAGE' | 'INELIGIBLE' | 'ELIGIBLE'
  const [activeCell, setActiveCell] = useState({ cell: 'D1', label: '1st Assignment Test (Max 25)' });
  const [overrideLocks, setOverrideLocks] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [isNotifying, setIsNotifying] = useState(false);
  const [rowNotified, setRowNotified] = useState({});
  const [toastMessage, setToastMessage] = useState('');

  // Sync Lab default whenever selected subject changes
  useEffect(() => {
    setHasLab(Boolean(activeSubMeta?.hasLab));
  }, [activeSubMeta]);

  // Hydrate Google Sheet cell values whenever students or subject changes
  useEffect(() => {
    const next = {};
    students.forEach(s => {
      const m = s.marks?.[marksSubject] || {};
      next[s.usn] = {
        assignTest1: m.assignTest1 ?? m.unitTest1 ?? 0,
        ia1: m.ia1 ?? (m.cie1 ? Number((m.cie1 / 2).toFixed(1)) : 0),
        assignTest2: m.assignTest2 ?? m.unitTest2 ?? 0,
        ia2: m.ia2 ?? (m.cie2 ? Number((m.cie2 / 2).toFixed(1)) : 0),
        labMarks: m.labMarks ?? 0,
        see: m.see ?? 0
      };
    });
    setSheetRows(next);
    setOverrideLocks({});
  }, [students, marksSubject, activeSubMeta?.hasLab]);

  const handleCellChange = (usn, field, rawVal, max) => {
    const parsed = rawVal === '' ? 0 : Number(rawVal);
    const clamped = Number.isNaN(parsed) ? 0 : Math.min(max, Math.max(0, parsed));
    setSheetRows(prev => ({
      ...prev,
      [usn]: {
        ...(prev[usn] || { assignTest1: 0, ia1: 0, assignTest2: 0, ia2: 0, labMarks: 0, see: 0 }),
        [field]: clamped
      }
    }));
  };

  // Compute live spreadsheet row telemetry joined with per-subject Attendance %
  const evaluatedRows = useMemo(() => {
    return students.map((st, idx) => {
      const raw = sheetRows[st.usn] || {
        assignTest1: 0,
        ia1: 0,
        assignTest2: 0,
        ia2: 0,
        labMarks: 0,
        see: 0
      };
      const subAtt = st.attendance?.[marksSubject] || { attended: 0, total: 0, percentage: 0 };
      const attPct = subAtt.total > 0 ? subAtt.percentage : 0;

      const evalData = evaluateSubjectMarks({
        ...raw,
        hasLab,
        attendancePercentage: attPct,
        attendanceTotal: subAtt.total
      });

      return {
        rowNum: idx + 1,
        student: st,
        subAtt,
        attPct,
        raw,
        evalData
      };
    });
  }, [students, sheetRows, marksSubject, hasLab]);

  const filteredRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return evaluatedRows.filter(r => {
      const matchesSearch =
        !q ||
        r.student.name.toLowerCase().includes(q) ||
        r.student.usn.toLowerCase().includes(q);

      if (!matchesSearch) return false;
      if (eligibilityFilter === 'SHORTAGE') return !r.evalData.isAttendanceEligible;
      if (eligibilityFilter === 'INELIGIBLE') return !r.evalData.isAttendanceEligible || (r.evalData.hasMarksData && !r.evalData.isEligible);
      if (eligibilityFilter === 'ELIGIBLE') return r.evalData.hasMarksData && r.evalData.isEligible;
      return true;
    });
  }, [evaluatedRows, searchTerm, eligibilityFilter]);

  const stats = useMemo(() => {
    const total = evaluatedRows.length;
    const shortage = evaluatedRows.filter(r => !r.evalData.isAttendanceEligible).length;
    const ineligibleMarks = evaluatedRows.filter(r => r.evalData.isAttendanceEligible && r.evalData.hasMarksData && !r.evalData.isEligible).length;
    const eligible = evaluatedRows.filter(r => r.evalData.hasMarksData && r.evalData.isEligible).length;
    return { total, shortage, ineligibleMarks, eligible };
  }, [evaluatedRows]);

  const handleSaveSheetToDb = async () => {
    setIsSaving(true);
    try {
      const payload = evaluatedRows.map(r => ({
        usn: r.student.usn,
        assignTest1: r.evalData.assignTest1,
        ia1: r.evalData.ia1,
        assignTest2: r.evalData.assignTest2,
        ia2: r.evalData.ia2,
        labMarks: r.evalData.labMarks,
        see: r.evalData.see
      }));
      const res = await bulkSaveTeacherMarks(marksSubject, payload, hasLab, true);
      setToastMessage(res?.message || `✓ Saved Google Sheet marks for ${payload.length} students in ${marksSubject}.`);
    } finally {
      setIsSaving(false);
      setTimeout(() => setToastMessage(''), 8000);
    }
  };

  const handleNotifyAllIneligible = async () => {
    setIsNotifying(true);
    try {
      const res = await api.notifyIneligibleMarks({ subjectCode: marksSubject });
      setToastMessage(res.message || `✉️ Sent Smart Reminder Gmail alerts to ineligible students in ${marksSubject}.`);
    } catch (err) {
      setToastMessage(`⚠️ Unable to dispatch Smart Reminders: ${err?.message || 'Backend connection error'}`);
    } finally {
      setIsNotifying(false);
      setTimeout(() => setToastMessage(''), 8000);
    }
  };

  const handleNotifySingleRow = async (usn) => {
    setRowNotified(prev => ({ ...prev, [usn]: 'sending' }));
    try {
      await api.notifyIneligibleMarks({ subjectCode: marksSubject, usns: [usn] });
      setRowNotified(prev => ({ ...prev, [usn]: 'sent' }));
    } catch (err) {
      setRowNotified(prev => ({ ...prev, [usn]: undefined }));
      setToastMessage(`⚠️ Reminder dispatch failed for ${usn}: ${err?.message || 'Server error'}`);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'USN',
      'Student Name',
      `${marksSubject} Attendance %`,
      '1st Assign Test (25)',
      '1st IA (25)',
      '2nd Assign Test (25)',
      '2nd IA (25)',
      ...(hasLab ? ['Lab (50)'] : []),
      'Sum of 2 Assign (50)',
      'Sum of 2 IAs (50)',
      'Assign Avg (25)',
      'IA Avg (25)',
      'Avg of Both Sums (50)',
      'Total Internal (50)',
      'External Exam Eligibility',
      'SEE (100)',
      'Total (100)',
      'Grade'
    ];

    const lines = evaluatedRows.map(({ student, subAtt, attPct, evalData }) => [
      `"${student.usn}"`,
      `"${student.name}"`,
      subAtt.total > 0 ? `${attPct}%` : 'No Sessions',
      evalData.assignTest1,
      evalData.ia1,
      evalData.assignTest2,
      evalData.ia2,
      ...(hasLab ? [evalData.labMarks] : []),
      evalData.assignSum,
      evalData.iaSum,
      evalData.assignAvg,
      evalData.iaAvg,
      evalData.bothAvg,
      evalData.internalTotal,
      `"${!evalData.isAttendanceEligible ? 'BARRED (<75% Att)' : !evalData.hasMarksData ? 'PENDING MARKS' : evalData.isEligible ? 'ELIGIBLE' : `NOT ELIGIBLE: ${evalData.eligibilityReasons.join(' | ')}`}"`,
      evalData.see,
      evalData.total,
      `"${evalData.grade}"`
    ].join(','));

    const csv = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...lines].join('\n');
    const link = document.createElement('a');
    link.href = encodeURI(csv);
    link.download = `${marksSubject}_Marks_GoogleSheet_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const colLetters = EXCEL_COL_LETTERS(hasLab);

  return (
    <div id="academic-marks-section" className="space-y-4">
      {/* Google Sheets Top Ribbon */}
      <div className="rounded-2xl bg-[#0B1026] border border-[#1A234A] overflow-hidden shadow-xl">
        {/* Title & Course Controls */}
        <div className="p-4 sm:p-5 bg-[#111836] border-b border-[#1A234A] flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#00FF9D]/15 border border-[#00FF9D]/40 flex items-center justify-center text-[#00FF9D]">
              <Table2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black text-white tracking-tight">
                  Marks Evaluation Sheet — {marksSubject}
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#B026FF]/20 text-[#B026FF] border border-[#B026FF]/40">
                  Google Sheets Grid
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {activeSubMeta?.name} • Connected live to per-subject Attendance (&ge;75% required for Tests &amp; Exams)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={marksSubject}
              onChange={(e) => onSubjectChange(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#050814] border border-[#B026FF]/50 text-xs font-bold text-white focus:outline-none focus:border-[#00F0FF]"
            >
              {subjects.map(s => (
                <option key={s.code} value={s.code}>
                  {s.code} — {s.name} ({s.credits} Cr)
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setHasLab(v => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all ${
                hasLab
                  ? 'bg-[#00F0FF]/15 text-[#00F0FF] border-[#00F0FF]/50'
                  : 'bg-[#050814] text-slate-400 border-[#1A234A] hover:text-white'
              }`}
              title="Toggle 50-mark Lab column for this subject"
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span>Lab (50): {hasLab ? 'ON' : 'OFF'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[#050814] hover:bg-[#1A234A] text-slate-200 border border-[#1A234A] transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-[#00F0FF]" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={handleNotifyAllIneligible}
              disabled={isNotifying}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#FF0055]/15 hover:bg-[#FF0055]/30 text-[#FF0055] border border-[#FF0055]/40 transition-all disabled:opacity-50"
            >
              {isNotifying ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Mail className="w-3.5 h-3.5" />}
              <span>Gmail Smart Reminder (&lt;75% / Ineligible)</span>
            </button>

            <button
              type="button"
              onClick={handleSaveSheetToDb}
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#00FF9D] hover:bg-[#31ffb0] text-[#050814] shadow-neon-emerald transition-all disabled:opacity-50"
            >
              {isSaving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>Save Sheet to DB &amp; Notify</span>
            </button>
          </div>
        </div>

        {/* Formula Bar + Rule Summary + Filter Strip */}
        <div className="px-4 py-2.5 bg-[#050814] border-b border-[#1A234A] flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2 font-mono">
            <span className="px-2 py-0.5 rounded bg-[#111836] border border-[#1A234A] text-[#00F0FF] font-bold">
              {activeCell.cell}
            </span>
            <span className="text-slate-500 font-bold italic">fx</span>
            <span className="text-slate-300 text-[11px]">{activeCell.label}</span>
            <span className="hidden xl:inline text-slate-600">|</span>
            <span className="text-[11px] text-[#00FF9D]">Min Each Avg: &ge;10/25</span>
            <span className="text-slate-600">•</span>
            <span className="text-[11px] text-[#B026FF]">Avg of Both Sums: &ge;20/50</span>
            <span className="text-slate-600">•</span>
            <span className="text-[11px] text-[#FF0055]">Att: &ge;75% for Tests &amp; External Exam</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search USN or Name..."
                className="pl-8 pr-3 py-1 rounded-lg bg-[#111836] border border-[#1A234A] text-[11px] text-white focus:outline-none focus:border-[#00F0FF] w-44"
              />
            </div>

            {[
              { id: 'ALL', label: `All (${stats.total})`, activeClass: 'bg-[#00F0FF] text-[#050814]' },
              { id: 'SHORTAGE', label: `<75% Att (${stats.shortage})`, activeClass: 'bg-[#FF0055] text-white' },
              { id: 'INELIGIBLE', label: `Barred/Ineligible (${stats.shortage + stats.ineligibleMarks})`, activeClass: 'bg-[#FFB800] text-[#050814]' },
              { id: 'ELIGIBLE', label: `Eligible (${stats.eligible})`, activeClass: 'bg-[#00FF9D] text-[#050814]' }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setEligibilityFilter(tab.id)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all ${
                  eligibilityFilter === tab.id
                    ? tab.activeClass
                    : 'bg-[#111836] text-slate-400 hover:text-white border border-[#1A234A]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {toastMessage && (
          <div className="m-3 p-3 rounded-xl bg-[#00FF9D]/15 border border-[#00FF9D]/50 text-[#00FF9D] text-xs font-bold flex items-center gap-2 animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Authentic Google Sheets Rows & Columns Grid */}
        <div className="overflow-x-auto max-h-[640px] overflow-y-auto relative">
          <table className="w-full border-collapse text-xs font-mono">
            <thead className="sticky top-0 z-20">
              {/* Spreadsheet Column Letters Row (A, B, C, D...) */}
              <tr className="bg-[#070B1C] border-b border-[#1A234A] text-[10px] text-slate-400 font-bold text-center">
                <th className="w-10 py-1 px-2 border-r border-[#1A234A] bg-[#070B1C] sticky left-0 z-30">#</th>
                {colLetters.map((letter, idx) => (
                  <th
                    key={letter}
                    className={`py-1 px-2 border-r border-[#1A234A] ${
                      idx === 0 ? 'sticky left-10 z-30 bg-[#070B1C]' : idx === 1 ? 'sticky left-[148px] z-30 bg-[#070B1C]' : ''
                    }`}
                  >
                    {letter}
                  </th>
                ))}
              </tr>

              {/* Descriptive Spreadsheet Column Names */}
              <tr className="bg-[#111836] border-b-2 border-[#1A234A] text-[11px] font-sans font-bold text-slate-200">
                <th className="py-2.5 px-2 border-r border-[#1A234A] text-center bg-[#111836] sticky left-0 z-30">Row</th>
                <th className="py-2.5 px-3 border-r border-[#1A234A] text-left min-w-[108px] bg-[#111836] sticky left-10 z-30">USN</th>
                <th className="py-2.5 px-3 border-r border-[#1A234A] text-left min-w-[165px] bg-[#111836] sticky left-[148px] z-30">Student Name</th>
                <th className="py-2.5 px-2 border-r border-[#1A234A] text-center whitespace-nowrap">Sub Att % (&ge;75%)</th>
                <th className="py-2.5 px-2 border-r border-[#1A234A] text-center whitespace-nowrap text-[#00F0FF]">1st Assign (25)</th>
                <th className="py-2.5 px-2 border-r border-[#1A234A] text-center whitespace-nowrap text-[#B026FF]">1st IA (25)</th>
                <th className="py-2.5 px-2 border-r border-[#1A234A] text-center whitespace-nowrap text-[#00F0FF]">2nd Assign (25)</th>
                <th className="py-2.5 px-2 border-r border-[#1A234A] text-center whitespace-nowrap text-[#B026FF]">2nd IA (25)</th>
                {hasLab && (
                  <th className="py-2.5 px-2 border-r border-[#1A234A] text-center whitespace-nowrap text-[#00FF9D]">Lab (50)</th>
                )}
                <th className="py-2.5 px-2 border-r border-[#1A234A] text-center whitespace-nowrap">Sum 2 Assign (50)</th>
                <th className="py-2.5 px-2 border-r border-[#1A234A] text-center whitespace-nowrap">Sum 2 IAs (50)</th>
                <th className="py-2.5 px-2 border-r border-[#1A234A] text-center whitespace-nowrap text-[#FFB800]">Avg Both Sums (50)</th>
                <th className="py-2.5 px-2 border-r border-[#1A234A] text-center whitespace-nowrap text-[#00FF9D]">Total Internal (50)</th>
                <th className="py-2.5 px-2 border-r border-[#1A234A] text-center whitespace-nowrap">Min 10/25 Check</th>
                <th className="py-2.5 px-3 border-r border-[#1A234A] text-center min-w-[180px]">Tests &amp; Exam Eligibility</th>
                <th className="py-2.5 px-2 border-r border-[#1A234A] text-center whitespace-nowrap">SEE (100)</th>
                <th className="py-2.5 px-3 text-center whitespace-nowrap">Total / Grade / Gmail</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#1A234A]">
              {filteredRows.map(({ rowNum, student, subAtt, attPct, raw, evalData }) => {
                const isAttBarred = !evalData.isAttendanceEligible;
                const hasAtt = subAtt.total > 0;
                const hasMarks = evalData.hasMarksData;
                const isUnlocked = Boolean(overrideLocks[student.usn]);
                const inputsLocked = isAttBarred && !isUnlocked;
                const isReminded = rowNotified[student.usn];

                return (
                  <tr
                    key={student.usn}
                    className={`transition-colors ${
                      isAttBarred
                        ? 'bg-[#FF0055]/[0.06] hover:bg-[#FF0055]/10'
                        : hasMarks && !evalData.isEligible
                        ? 'bg-[#FFB800]/[0.05] hover:bg-[#FFB800]/10'
                        : 'hover:bg-[#111836]/60'
                    }`}
                  >
                    {/* Spreadsheet Row # */}
                    <td className="py-2 px-2 border-r border-[#1A234A] text-center text-[10px] text-slate-500 bg-[#0B1026] sticky left-0 z-10">
                      {rowNum}
                    </td>

                    {/* Col A: USN */}
                    <td className="py-2 px-3 border-r border-[#1A234A] font-bold text-[#00F0FF] bg-[#0B1026] sticky left-10 z-10 whitespace-nowrap">
                      {student.usn}
                    </td>

                    {/* Col B: Name */}
                    <td className="py-2 px-3 border-r border-[#1A234A] font-sans bg-[#0B1026] sticky left-[148px] z-10">
                      <div className="font-bold text-white truncate max-w-[155px]">{student.name}</div>
                      <div className="text-[10px] font-mono text-slate-400 truncate max-w-[155px]">{student.email}</div>
                    </td>

                    {/* Col C: Live Connected Subject Attendance % */}
                    <td className="py-2 px-2 border-r border-[#1A234A] text-center whitespace-nowrap">
                      {hasAtt ? (
                        <div className={`font-black ${isAttBarred ? 'text-[#FF0055]' : attPct < 85 ? 'text-[#FFB800]' : 'text-[#00FF9D]'}`}>
                          {attPct}%
                        </div>
                      ) : (
                        <div className="font-bold text-slate-400 text-[10px]">No Sessions</div>
                      )}
                      <div className="text-[9px] text-slate-500">
                        {subAtt.attended}/{subAtt.total} cls
                      </div>
                    </td>

                    {/* Col D: 1st Assignment Test (25) */}
                    <td className="p-1 border-r border-[#1A234A] text-center">
                      <input
                        type="number"
                        min="0"
                        max="25"
                        step="0.5"
                        disabled={inputsLocked}
                        value={raw.assignTest1}
                        onFocus={() => setActiveCell({ cell: `D${rowNum}`, label: `=AssignTest1(${student.usn}) — Max 25 Marks` })}
                        onChange={(e) => handleCellChange(student.usn, 'assignTest1', e.target.value, 25)}
                        className={`w-14 px-1.5 py-1 text-center rounded border text-xs focus:outline-none ${
                          inputsLocked
                            ? 'bg-[#050814] border-[#FF0055]/30 text-slate-500 cursor-not-allowed'
                            : hasMarks && raw.assignTest1 < 10
                            ? 'bg-[#FF0055]/15 border-[#FF0055]/50 text-[#FF0055] font-bold'
                            : 'bg-[#111836] border-[#1A234A] text-white focus:border-[#00F0FF]'
                        }`}
                      />
                    </td>

                    {/* Col E: 1st IA (25) */}
                    <td className="p-1 border-r border-[#1A234A] text-center">
                      <input
                        type="number"
                        min="0"
                        max="25"
                        step="0.5"
                        disabled={inputsLocked}
                        value={raw.ia1}
                        onFocus={() => setActiveCell({ cell: `E${rowNum}`, label: `=IA1(${student.usn}) — Max 25 Marks` })}
                        onChange={(e) => handleCellChange(student.usn, 'ia1', e.target.value, 25)}
                        className={`w-14 px-1.5 py-1 text-center rounded border text-xs focus:outline-none ${
                          inputsLocked
                            ? 'bg-[#050814] border-[#FF0055]/30 text-slate-500 cursor-not-allowed'
                            : hasMarks && raw.ia1 < 10
                            ? 'bg-[#FF0055]/15 border-[#FF0055]/50 text-[#FF0055] font-bold'
                            : 'bg-[#111836] border-[#1A234A] text-white focus:border-[#B026FF]'
                        }`}
                      />
                    </td>

                    {/* Col F: 2nd Assignment Test (25) */}
                    <td className="p-1 border-r border-[#1A234A] text-center">
                      <input
                        type="number"
                        min="0"
                        max="25"
                        step="0.5"
                        disabled={inputsLocked}
                        value={raw.assignTest2}
                        onFocus={() => setActiveCell({ cell: `F${rowNum}`, label: `=AssignTest2(${student.usn}) — Max 25 Marks` })}
                        onChange={(e) => handleCellChange(student.usn, 'assignTest2', e.target.value, 25)}
                        className={`w-14 px-1.5 py-1 text-center rounded border text-xs focus:outline-none ${
                          inputsLocked
                            ? 'bg-[#050814] border-[#FF0055]/30 text-slate-500 cursor-not-allowed'
                            : hasMarks && raw.assignTest2 < 10
                            ? 'bg-[#FF0055]/15 border-[#FF0055]/50 text-[#FF0055] font-bold'
                            : 'bg-[#111836] border-[#1A234A] text-white focus:border-[#00F0FF]'
                        }`}
                      />
                    </td>

                    {/* Col G: 2nd IA (25) */}
                    <td className="p-1 border-r border-[#1A234A] text-center">
                      <input
                        type="number"
                        min="0"
                        max="25"
                        step="0.5"
                        disabled={inputsLocked}
                        value={raw.ia2}
                        onFocus={() => setActiveCell({ cell: `G${rowNum}`, label: `=IA2(${student.usn}) — Max 25 Marks` })}
                        onChange={(e) => handleCellChange(student.usn, 'ia2', e.target.value, 25)}
                        className={`w-14 px-1.5 py-1 text-center rounded border text-xs focus:outline-none ${
                          inputsLocked
                            ? 'bg-[#050814] border-[#FF0055]/30 text-slate-500 cursor-not-allowed'
                            : hasMarks && raw.ia2 < 10
                            ? 'bg-[#FF0055]/15 border-[#FF0055]/50 text-[#FF0055] font-bold'
                            : 'bg-[#111836] border-[#1A234A] text-white focus:border-[#B026FF]'
                        }`}
                      />
                    </td>

                    {/* Optional Lab Column (50) */}
                    {hasLab && (
                      <td className="p-1 border-r border-[#1A234A] text-center">
                        <input
                          type="number"
                          min="0"
                          max="50"
                          disabled={inputsLocked}
                          value={raw.labMarks}
                          onFocus={() => setActiveCell({ cell: `H${rowNum}`, label: `=LabMarks(${student.usn}) — Max 50 Marks` })}
                          onChange={(e) => handleCellChange(student.usn, 'labMarks', e.target.value, 50)}
                          className={`w-14 px-1.5 py-1 text-center rounded border text-xs focus:outline-none ${
                            inputsLocked
                              ? 'bg-[#050814] border-[#FF0055]/30 text-slate-500 cursor-not-allowed'
                              : 'bg-[#111836] border-[#1A234A] text-[#00FF9D] font-bold focus:border-[#00FF9D]'
                          }`}
                        />
                      </td>
                    )}

                    {/* Computed: Sum of 2 Assignment Tests (50) */}
                    <td className="py-2 px-2 border-r border-[#1A234A] text-center">
                      <div className={`font-bold ${!hasMarks ? 'text-slate-400' : evalData.isAssignAvgMet ? 'text-white' : 'text-[#FF0055]'}`}>
                        {evalData.assignSum} / 50
                      </div>
                      <div className="text-[9px] text-slate-400">Avg: {evalData.assignAvg}/25</div>
                    </td>

                    {/* Computed: Sum of 2 IAs (50) */}
                    <td className="py-2 px-2 border-r border-[#1A234A] text-center">
                      <div className={`font-bold ${!hasMarks ? 'text-slate-400' : evalData.isIaAvgMet ? 'text-white' : 'text-[#FF0055]'}`}>
                        {evalData.iaSum} / 50
                      </div>
                      <div className="text-[9px] text-slate-400">Avg: {evalData.iaAvg}/25</div>
                    </td>

                    {/* Computed: Avg of Both Sums (50) */}
                    <td className="py-2 px-2 border-r border-[#1A234A] text-center">
                      <span className={`font-black text-sm ${!hasMarks ? 'text-slate-400' : evalData.isBothAvgMet ? 'text-[#00FF9D]' : 'text-[#FF0055]'}`}>
                        {evalData.bothAvg}
                      </span>
                      <span className="text-[10px] text-slate-500"> /50</span>
                    </td>

                    {/* Computed: Total Internal (50) */}
                    <td className="py-2 px-2 border-r border-[#1A234A] text-center bg-[#00F0FF]/[0.04]">
                      <span className={`font-black text-sm ${!hasMarks ? 'text-slate-400' : evalData.isInternalMet ? 'text-[#00F0FF]' : 'text-[#FF0055]'}`}>
                        {evalData.internalTotal}
                      </span>
                      <span className="text-[10px] text-slate-500"> /50</span>
                    </td>

                    {/* Minimum 10/25 Per-Test Check */}
                    <td className="py-2 px-2 border-r border-[#1A234A] text-center font-sans text-[10px]">
                      {!hasMarks ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#111836] text-slate-400 font-bold border border-[#1A234A]">
                          Pending
                        </span>
                      ) : evalData.isAssignAvgMet && evalData.isIaAvgMet ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#00FF9D]/15 text-[#00FF9D] font-bold">
                          <Check className="w-3 h-3" /> &ge;10/25 Pass
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FF0055]/15 text-[#FF0055] font-bold">
                          <XCircle className="w-3 h-3" /> &lt;10/25 Low
                        </span>
                      )}
                    </td>

                    {/* Eligibility Connected to Attendance & Avg >= 20/50 */}
                    <td className="py-2 px-2 border-r border-[#1A234A] text-center font-sans">
                      {isAttBarred ? (
                        <div className="flex flex-col items-center gap-1">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-[#FF0055] text-white">
                            <Lock className="w-3 h-3" /> BARRED (&lt;75% Att)
                          </span>
                          <span className="text-[9px] text-[#FF8A9E]">
                            Not Eligible for Tests &amp; Exams
                          </span>
                          <button
                            type="button"
                            onClick={() => setOverrideLocks(prev => ({ ...prev, [student.usn]: !prev[student.usn] }))}
                            className="text-[9px] text-slate-400 hover:text-white underline inline-flex items-center gap-0.5"
                          >
                            {isUnlocked ? <><Lock className="w-2.5 h-2.5" /> Re-lock</> : <><Unlock className="w-2.5 h-2.5" /> Unlock cells</>}
                          </button>
                        </div>
                      ) : !hasMarks ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#111836] text-slate-400 border border-[#1A234A]">
                          Pending Marks
                        </span>
                      ) : !evalData.isEligible ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FFB800]/15 text-[#FFB800] border border-[#FFB800]/40">
                          <AlertTriangle className="w-3 h-3" /> Not Eligible (Avg &lt;20/50 or &lt;10/25)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#00FF9D]/15 text-[#00FF9D] border border-[#00FF9D]/40">
                          <CheckCircle2 className="w-3 h-3" /> Eligible for External Exam
                        </span>
                      )}
                    </td>

                    {/* SEE (100) */}
                    <td className="p-1 border-r border-[#1A234A] text-center">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        disabled={inputsLocked}
                        value={raw.see}
                        onFocus={() => setActiveCell({ cell: `${hasLab ? 'O' : 'N'}${rowNum}`, label: `=SEE(${student.usn}) — External Exam Max 100 Marks` })}
                        onChange={(e) => handleCellChange(student.usn, 'see', e.target.value, 100)}
                        className={`w-14 px-1.5 py-1 text-center rounded border text-xs focus:outline-none ${
                          inputsLocked
                            ? 'bg-[#050814] border-[#FF0055]/30 text-slate-500 cursor-not-allowed'
                            : 'bg-[#111836] border-[#1A234A] text-white focus:border-[#00FF9D]'
                        }`}
                      />
                    </td>

                    {/* Final Total / Grade / Quick Gmail Alert */}
                    <td className="py-2 px-3 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-2">
                        <div>
                          <span className="font-black text-white">{evalData.total}</span>
                          <span className="ml-1.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#111836] border border-[#1A234A] text-[#00F0FF]">
                            {evalData.grade}
                          </span>
                        </div>

                        {(isAttBarred || (hasMarks && !evalData.isEligible)) && (
                          <button
                            type="button"
                            onClick={() => handleNotifySingleRow(student.usn)}
                            disabled={Boolean(isReminded)}
                            title="Send Smart Reminder via Gmail"
                            className={`p-1.5 rounded-lg border text-[10px] font-sans font-bold transition-all ${
                              isReminded === 'sent'
                                ? 'bg-[#00FF9D]/15 border-[#00FF9D]/40 text-[#00FF9D]'
                                : 'bg-[#FF0055]/15 hover:bg-[#FF0055]/30 border-[#FF0055]/40 text-[#FF0055]'
                            }`}
                          >
                            {isReminded === 'sent' ? <Check className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

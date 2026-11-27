import React, { useState } from 'react';
import { Award, Calculator, TrendingUp, Sparkles, Plus, Trash2, RotateCcw } from 'lucide-react';
import { computeGrade } from './gradeHelper';

export const SgpaCgpaCalculator = ({ initialSubjects = null }) => {
  const defaultCourses = initialSubjects || [
    { code: '21IS51', name: 'Software Engineering & Architecture', credits: 4, cie1: 46, cie2: 48, assignment: 19, see: 88 },
    { code: '21IS52', name: 'Computer Networks & Protocols', credits: 4, cie1: 44, cie2: 45, assignment: 18, see: 84 },
    { code: '21IS53', name: 'Database Management Systems', credits: 4, cie1: 42, cie2: 45, assignment: 18, see: 82 },
    { code: '21IS54', name: 'Information Security & Cryptography', credits: 3, cie1: 40, cie2: 42, assignment: 17, see: 78 },
    { code: '21ISL56', name: 'DBMS & Networks Laboratory', credits: 2, cie1: 48, cie2: 49, assignment: 20, see: 95 }
  ];

  const [courseList, setCourseList] = useState(defaultCourses);
  const [previousSgpas, setPreviousSgpas] = useState([8.90, 9.10, 9.05, 9.20]); // Sem 1 to 4

  // Compute marks & grade points per course
  const processedCourses = courseList.map(c => {
    const c1 = Number(c.cie1) || 0;
    const c2 = Number(c.cie2) || 0;
    const ass = Number(c.assignment) || 0;
    const see = Number(c.see) || 0;

    // VTU weighted formula: (cie1+cie2)/100*30 + ass/20*20 + see/100*50
    const total = Math.min(100, Math.max(0, Math.round(((c1 + c2) / 100 * 30) + (ass / 20 * 20) + (see / 100 * 50))));

    let grade = 'O';
    let gradePoint = 10;

    if (total >= 90) { grade = 'O'; gradePoint = 10; }
    else if (total >= 80) { grade = 'A+'; gradePoint = 9; }
    else if (total >= 70) { grade = 'A'; gradePoint = 8; }
    else if (total >= 60) { grade = 'B+'; gradePoint = 7; }
    else if (total >= 50) { grade = 'B'; gradePoint = 6; }
    else if (total >= 40) { grade = 'C'; gradePoint = 5; }
    else { grade = 'F'; gradePoint = 0; }

    const credits = Number(c.credits) || 3;
    return {
      ...c,
      total,
      grade,
      gradePoint,
      weightedPoint: credits * gradePoint
    };
  });

  // Credit weighted SGPA: Σ(Credits * GP) / Σ(Credits)
  const totalCredits = processedCourses.reduce((acc, c) => acc + (Number(c.credits) || 0), 0);
  const totalWeightedPoints = processedCourses.reduce((acc, c) => acc + c.weightedPoint, 0);
  const currentSgpa = totalCredits > 0 ? Number((totalWeightedPoints / totalCredits).toFixed(2)) : 0;

  // Cumulative CGPA calculation
  const allSgpas = [...previousSgpas.filter(s => s > 0), currentSgpa];
  const currentCgpa = allSgpas.length > 0
    ? Number((allSgpas.reduce((acc, v) => acc + v, 0) / allSgpas.length).toFixed(2))
    : currentSgpa;

  // Equivalent Percentage: (CGPA - 0.75) * 10
  const equivalentPercentage = currentCgpa > 0.75 ? Number(((currentCgpa - 0.75) * 10).toFixed(1)) : 0;

  const handleFieldChange = (idx, field, value) => {
    setCourseList(prev => {
      const copy = [...prev];
      copy[idx] = { ...copy[idx], [field]: value };
      return copy;
    });
  };

  const handleAddCourse = () => {
    setCourseList(prev => [
      ...prev,
      { code: `21IS5${prev.length + 1}`, name: 'Professional Elective', credits: 3, cie1: 40, cie2: 40, assignment: 16, see: 75 }
    ]);
  };

  const handleDeleteCourse = (idx) => {
    setCourseList(prev => prev.filter((_, i) => i !== idx));
  };

  return (
    <div className="p-6 rounded-3xl bg-[#0B1026] border border-[#1A234A] space-y-6">
      
      {/* Header with Live Output Badges */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#1A234A] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#B026FF]/15 text-[#B026FF] border border-[#B026FF]/30">
              Autonomous SGPA / CGPA Engine
            </span>
          </div>
          <h3 className="text-lg font-bold text-white mt-1">Academic Grade & What-If Simulator</h3>
          <p className="text-xs text-slate-400">Edit CIE or SEE marks below to see instant credit-weighted SGPA changes.</p>
        </div>

        {/* Live Metrics */}
        <div className="flex items-center gap-4">
          <div className="p-3 rounded-2xl bg-[#111836] border border-[#00FF9D]/30 text-right">
            <div className="text-[10px] font-bold text-slate-400 uppercase">Simulated SGPA</div>
            <div className="text-2xl font-black font-mono text-[#00FF9D]">{currentSgpa} / 10</div>
          </div>

          <div className="p-3 rounded-2xl bg-[#111836] border border-[#00F0FF]/30 text-right">
            <div className="text-[10px] font-bold text-slate-400 uppercase">Overall CGPA</div>
            <div className="text-2xl font-black font-mono text-[#00F0FF]">{currentCgpa}</div>
          </div>

          <div className="p-3 rounded-2xl bg-[#111836] border border-[#B026FF]/30 text-right hidden sm:block">
            <div className="text-[10px] font-bold text-slate-400 uppercase">Equivalent %</div>
            <div className="text-2xl font-black font-mono text-[#B026FF]">{equivalentPercentage}%</div>
          </div>
        </div>
      </div>

      {/* Editable Course What-If Table */}
      <div className="overflow-x-auto rounded-xl border border-[#1A234A]">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-[#111836] border-b border-[#1A234A] text-slate-300 font-semibold">
              <th className="py-2.5 px-3">Course</th>
              <th className="py-2.5 px-3 text-center">Credits</th>
              <th className="py-2.5 px-3 text-center">CIE 1 (50)</th>
              <th className="py-2.5 px-3 text-center">CIE 2 (50)</th>
              <th className="py-2.5 px-3 text-center">Assignment (20)</th>
              <th className="py-2.5 px-3 text-center">SEE Exam (100)</th>
              <th className="py-2.5 px-3 text-center">Total (100)</th>
              <th className="py-2.5 px-3 text-center">Grade</th>
              <th className="py-2.5 px-3 text-center">Points</th>
              <th className="py-2.5 px-3 text-center"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1A234A]">
            {processedCourses.map((c, idx) => (
              <tr key={idx} className="hover:bg-[#111836]/40 transition-colors">
                <td className="py-2.5 px-3">
                  <div className="font-bold text-white">{c.name}</div>
                  <div className="text-[10px] font-mono text-[#00F0FF]">{c.code}</div>
                </td>

                <td className="py-2.5 px-3 text-center">
                  <input
                    type="number"
                    min="1"
                    max="6"
                    value={c.credits}
                    onChange={(e) => handleFieldChange(idx, 'credits', e.target.value)}
                    className="w-12 px-1.5 py-1 text-center font-mono rounded bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#B026FF]"
                  />
                </td>

                <td className="py-2.5 px-3 text-center">
                  <input
                    type="number"
                    min="0"
                    max="50"
                    value={c.cie1}
                    onChange={(e) => handleFieldChange(idx, 'cie1', e.target.value)}
                    className="w-14 px-1.5 py-1 text-center font-mono rounded bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#B026FF]"
                  />
                </td>

                <td className="py-2.5 px-3 text-center">
                  <input
                    type="number"
                    min="0"
                    max="50"
                    value={c.cie2}
                    onChange={(e) => handleFieldChange(idx, 'cie2', e.target.value)}
                    className="w-14 px-1.5 py-1 text-center font-mono rounded bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#B026FF]"
                  />
                </td>

                <td className="py-2.5 px-3 text-center">
                  <input
                    type="number"
                    min="0"
                    max="20"
                    value={c.assignment}
                    onChange={(e) => handleFieldChange(idx, 'assignment', e.target.value)}
                    className="w-14 px-1.5 py-1 text-center font-mono rounded bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#B026FF]"
                  />
                </td>

                <td className="py-2.5 px-3 text-center">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={c.see}
                    onChange={(e) => handleFieldChange(idx, 'see', e.target.value)}
                    className="w-16 px-1.5 py-1 text-center font-mono rounded bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#B026FF]"
                  />
                </td>

                <td className="py-2.5 px-3 text-center font-mono font-black text-white text-sm">
                  {c.total}
                </td>

                <td className="py-2.5 px-3 text-center">
                  <span className={`px-2 py-0.5 rounded text-xs font-mono font-bold ${
                    c.grade === 'O' || c.grade === 'A+'
                      ? 'bg-[#00FF9D]/15 text-[#00FF9D] border border-[#00FF9D]/30'
                      : c.grade === 'A' || c.grade === 'B+'
                      ? 'bg-[#00F0FF]/15 text-[#00F0FF] border border-[#00F0FF]/30'
                      : 'bg-[#FFB800]/15 text-[#FFB800] border border-[#FFB800]/30'
                  }`}>
                    {c.grade}
                  </span>
                </td>

                <td className="py-2.5 px-3 text-center font-mono font-bold text-[#00FF9D]">
                  {c.gradePoint}
                </td>

                <td className="py-2.5 px-3 text-center">
                  <button
                    onClick={() => handleDeleteCourse(idx)}
                    className="p-1 rounded text-slate-500 hover:text-[#FF0055] transition-colors"
                    title="Remove Course"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Table Footer Controls */}
      <div className="flex items-center justify-between pt-2">
        <button
          onClick={handleAddCourse}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#111836] text-[#00F0FF] border border-[#00F0FF]/30 hover:bg-[#1a234a] transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Add Course Elective</span>
        </button>

        <span className="text-xs text-slate-400 font-mono">
          Total Credits: <strong className="text-white">{totalCredits}</strong> • Weighted Score: <strong className="text-[#00FF9D]">{totalWeightedPoints}</strong>
        </span>
      </div>

    </div>
  );
};

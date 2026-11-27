import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Copy, Check, Users, Clock, ArrowRight, Sparkles, FileText } from 'lucide-react';

export const ClassroomCard = ({ classroom }) => {
  const [copied, setCopied] = useState(false);

  // Assign distinct neon accent colors per 5th Sem CSE subject
  const colorSchemes = {
    'BCS501': { border: 'border-[#00F0FF]/40', glow: 'shadow-neon-cyan', text: 'text-[#00F0FF]', bg: 'bg-[#00F0FF]/10', tag: 'bg-[#00F0FF]/15 text-[#00F0FF]' },
    'BCS502': { border: 'border-[#B026FF]/40', glow: 'shadow-neon-purple', text: 'text-[#B026FF]', bg: 'bg-[#B026FF]/10', tag: 'bg-[#B026FF]/15 text-[#B026FF]' },
    'BCS503': { border: 'border-[#00FF9D]/40', glow: 'shadow-neon-emerald', text: 'text-[#00FF9D]', bg: 'bg-[#00FF9D]/10', tag: 'bg-[#00FF9D]/15 text-[#00FF9D]' },
    'BAIL504': { border: 'border-[#387BFF]/40', glow: 'shadow-[0_0_20px_rgba(56,123,255,0.2)]', text: 'text-[#387BFF]', bg: 'bg-[#387BFF]/10', tag: 'bg-[#387BFF]/15 text-[#387BFF]' },
    'BCS515B': { border: 'border-[#FFB800]/40', glow: 'shadow-[0_0_20px_rgba(255,184,0,0.2)]', text: 'text-[#FFB800]', bg: 'bg-[#FFB800]/10', tag: 'bg-[#FFB800]/15 text-[#FFB800]' },
    'BIS586': { border: 'border-[#FF0055]/40', glow: 'shadow-neon-crimson', text: 'text-[#FF0055]', bg: 'bg-[#FF0055]/10', tag: 'bg-[#FF0055]/15 text-[#FF0055]' },
    'BRMK557': { border: 'border-[#00F0FF]/40', glow: 'shadow-neon-cyan', text: 'text-[#00F0FF]', bg: 'bg-[#00F0FF]/10', tag: 'bg-[#00F0FF]/15 text-[#00F0FF]' },
    'BCS508': { border: 'border-[#00FF9D]/40', glow: 'shadow-neon-emerald', text: 'text-[#00FF9D]', bg: 'bg-[#00FF9D]/10', tag: 'bg-[#00FF9D]/15 text-[#00FF9D]' }
  };

  const scheme = colorSchemes[classroom.code] || colorSchemes['BCS501'];

  const copyCode = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const code = classroom.classCode || classroom.code || '';
    if (!code) return;
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Link
      to={`/classroom/${classroom.code || classroom.id}`}
      className={`relative p-6 rounded-3xl bg-[#0B1026] border ${scheme.border} hover:scale-[1.02] hover:${scheme.glow} transition-all duration-300 group flex flex-col justify-between overflow-hidden`}
    >
      {/* Top Banner & Join Code */}
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold ${scheme.tag} border border-current/30`}>
              {classroom.code}
            </span>
            <span className="text-[10px] text-slate-400 font-semibold">
              Sem {classroom.semester} • {classroom.credits} Credits
            </span>
          </div>

          {/* Join Code with 1-Click Copy */}
          <button
            onClick={copyCode}
            title="Click to copy Class Join Code"
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#111836] border border-[#1A234A] hover:border-slate-500 text-[11px] font-mono font-bold text-slate-300 transition-colors"
          >
            <span>{classroom.classCode || classroom.code || '—'}</span>
            {copied ? <Check className="w-3.5 h-3.5 text-[#00FF9D]" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
          </button>
        </div>

        <div>
          <h3 className="text-lg font-black text-white group-hover:text-[#00F0FF] transition-colors leading-snug">
            {classroom.name}
          </h3>
          <p className="text-xs text-slate-400 mt-1 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#00FF9D]" />
            <span>Instructor: {classroom.teacher?.name || 'Unassigned'}</span>
          </p>
        </div>

        {/* Stats Row */}
        <div className="pt-3 border-t border-[#1A234A] grid grid-cols-2 gap-2 text-xs">
          <div className="flex items-center gap-1.5 text-slate-300">
            <FileText className="w-3.5 h-3.5 text-[#00F0FF]" />
            <span>{classroom.totalMaterials ?? 0} Module Notes</span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-300">
            <Users className="w-3.5 h-3.5 text-[#B026FF]" />
            <span>{classroom.enrolledCount ?? 0} Enrolled</span>
          </div>
        </div>
      </div>

      {/* Bottom Deadline Status & Enter Arrow */}
      <div className="pt-5 mt-4 border-t border-[#1A234A] flex items-center justify-between">
        {classroom.nextDeadline ? (() => {
          const daysLeft = Math.ceil((new Date(classroom.nextDeadline) - Date.now()) / (1000 * 60 * 60 * 24));
          const label = daysLeft > 1 ? `Due in ${daysLeft} days` : daysLeft === 1 ? 'Due tomorrow' : daysLeft === 0 ? 'Due today' : `Closed ${Math.abs(daysLeft)}d ago`;
          return (
            <div className="flex items-center gap-1.5 text-[11px] font-mono text-[#FFB800]">
              <Clock className="w-3.5 h-3.5 flex-shrink-0 animate-pulse" />
              <span className="truncate">{label}</span>
            </div>
          );
        })() : (
          <div className="flex items-center gap-1 text-[11px] font-mono text-slate-400">
            <Sparkles className="w-3 h-3 text-[#00FF9D]" />
            <span>No pending deadlines</span>
          </div>
        )}

        <div className={`flex items-center gap-1 text-xs font-bold ${scheme.text} group-hover:translate-x-1 transition-transform`}>
          <span>Enter Class</span>
          <ArrowRight className="w-4 h-4" />
        </div>
      </div>
    </Link>
  );
};

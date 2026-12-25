import React, { useState, useEffect } from 'react';
import {
  GraduationCap,
  Plus,
  KeyRound,
  Search,
  BookOpen,
  Filter,
  Layers,
  Sparkles,
  ArrowRight,
  CheckCircle,
  FileText
} from 'lucide-react';
import { FrontendLayout } from '../components/layout/FrontendLayout';
import { ClassroomCard } from '../components/classroom/ClassroomCard';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';

export const ClassroomPage = () => {
  const { role, authRole, teachers } = useApp();
  const canManage = role !== 'student' || authRole === 'admin';
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isJoinOpen, setIsJoinOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joinMessage, setJoinMessage] = useState('');
  const [createError, setCreateError] = useState('');
  const [createForm, setCreateForm] = useState({
    code: '',
    name: '',
    credits: 4,
    semester: 5,
    department: 'ISE',
    teacherId: ''
  });

  // Load live classrooms strictly from Express + SQLite API
  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setLoadError('');
    api.getClassrooms()
      .then(res => {
        if (isMounted) {
          setClassrooms(Array.isArray(res.data) ? res.data : []);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setLoadError(err?.message || 'Unable to fetch classrooms from database.');
          setClassrooms([]);
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => { isMounted = false; };
  }, []);

  const handleJoinSubmit = async (e) => {
    e.preventDefault();
    if (!joinCodeInput.trim()) return;

    try {
      const res = await api.joinClassroom(joinCodeInput.trim());
      setJoinMessage(res.message || 'Enrolled successfully!');
      const updated = await api.getClassrooms().catch(() => null);
      if (updated?.data) setClassrooms(updated.data);
      setTimeout(() => {
        setIsJoinOpen(false);
        setJoinMessage('');
        setJoinCodeInput('');
      }, 1500);
    } catch (err) {
      setJoinMessage(err?.message || `No classroom found for code ${joinCodeInput.toUpperCase()}.`);
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setCreateError('');
    try {
      const res = await api.createClassroom(createForm);
      if (res.data) {
        setClassrooms(prev => [res.data, ...prev]);
      }
      setIsCreateOpen(false);
      setCreateForm({ code: '', name: '', credits: 4, semester: 5, department: 'ISE' });
    } catch (err) {
      setCreateError(err?.message || 'Unable to create classroom.');
    }
  };

  const filteredClassrooms = classrooms.filter(c =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <FrontendLayout>
      <div className="space-y-8 animate-fadeIn">
        
        {/* Header Banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#1A234A]">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-[#00F0FF]/15 text-[#00F0FF] border border-[#00F0FF]/30">
                Google Classroom Structure
              </span>
              <span className="text-xs text-slate-400 font-mono">Academic Term 2026</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight mt-1">
              Smart Classroom & Notes Hub
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Interactive 4-tab course streams, Module 1-5 notes, assignments with countdown timers, and people directories.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3">
            {!canManage ? (
              <button
                onClick={() => setIsJoinOpen(true)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-[#00F0FF] text-[#050814] shadow-neon-cyan hover:bg-[#3bf4ff] transition-all"
              >
                <KeyRound className="w-4 h-4" />
                <span>Join with Code</span>
              </button>
            ) : (
              <button
                onClick={() => setIsCreateOpen(true)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-[#B026FF] text-white shadow-neon-purple hover:bg-[#c64aff] transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Create Subject Class</span>
              </button>
            )}
          </div>
        </div>

        {/* Search Bar & Quick Filters */}
        <div className="p-4 rounded-2xl bg-[#0B1026] border border-[#1A234A] flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search course code or title..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#00F0FF]"
            />
          </div>

          <div className="text-xs text-slate-400 font-mono flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#00FF9D]" />
            <span>Showing {filteredClassrooms.length} Active Courses (Semester 5 ISE)</span>
          </div>
        </div>

        {/* Classroom Grid */}
        {loading ? (
          <div className="p-8 rounded-2xl bg-[#0B1026] border border-[#1A234A] text-center text-xs text-slate-400">
            Loading live classrooms from database...
          </div>
        ) : loadError ? (
          <div className="p-8 rounded-2xl bg-[#FF0055]/10 border border-[#FF0055]/40 text-center text-xs text-[#FF8A9E]">
            {loadError}
          </div>
        ) : filteredClassrooms.length === 0 ? (
          <div className="p-8 rounded-2xl bg-[#0B1026] border border-[#1A234A] text-center text-xs text-slate-400">
            No classrooms match your query or none have been created yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredClassrooms.map(c => (
              <ClassroomCard key={c.id || c.code} classroom={c} />
            ))}
          </div>
        )}

      </div>

      {/* Join with Code Modal */}
      {isJoinOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-md bg-[#0B1026] border border-[#00F0FF]/40 rounded-2xl p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-[#00F0FF]" />
              Join a Subject Classroom
            </h3>
            <p className="text-xs text-slate-400">
              Ask your teacher for the 6-character class code, then enter it here to access notes and the stream.
            </p>

            {joinMessage && (
              <div className="p-3 rounded-xl bg-[#00FF9D]/15 border border-[#00FF9D]/30 text-[#00FF9D] text-xs font-bold flex items-center gap-2">
                <CheckCircle className="w-4 h-4" /> {joinMessage}
              </div>
            )}

            <form onSubmit={handleJoinSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Class Join Code</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. SE-501 or AI-515"
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#111836] border border-[#1A234A] text-sm text-white font-mono focus:outline-none focus:border-[#00F0FF]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#1A234A]">
                <button
                  type="button"
                  onClick={() => setIsJoinOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs text-slate-400 hover:text-white bg-[#111836]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-[#00F0FF] text-[#050814] shadow-neon-cyan"
                >
                  Join Course
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Subject Class Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-md bg-[#0B1026] border border-[#B026FF]/40 rounded-2xl p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Plus className="w-5 h-5 text-[#B026FF]" />
              Create New Subject Classroom
            </h3>

            <form onSubmit={handleCreateSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Course Code</label>
                  <input
                    type="text"
                    required
                    placeholder="BCS515C"
                    value={createForm.code}
                    onChange={(e) => setCreateForm({ ...createForm, code: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#B026FF]"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Credits</label>
                  <input
                    type="number"
                    min="1"
                    max="6"
                    value={createForm.credits}
                    onChange={(e) => setCreateForm({ ...createForm, credits: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#B026FF]"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Course Name</label>
                <input
                  type="text"
                  required
                  placeholder="Advanced Database Systems"
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#B026FF]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Department</label>
                  <select
                    value={createForm.department}
                    onChange={(e) => setCreateForm({ ...createForm, department: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#B026FF]"
                  >
                    <option value="ISE">ISE</option>
                    <option value="ECE">ECE</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Semester</label>
                  <input
                    type="number"
                    min="1"
                    max="8"
                    value={createForm.semester}
                    onChange={(e) => setCreateForm({ ...createForm, semester: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#B026FF]"
                  />
                </div>
              </div>

              {teachers.length > 0 && (
                <div>
                  <label className="text-slate-400 block mb-1">Assign Faculty Instructor</label>
                  <select
                    value={createForm.teacherId}
                    onChange={(e) => setCreateForm({ ...createForm, teacherId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#B026FF]"
                  >
                    <option value="">-- Current User --</option>
                    {teachers.map(t => (
                      <option key={t.id} value={t.id}>{t.name} ({t.id})</option>
                    ))}
                  </select>
                </div>
              )}

                <div className="flex justify-end gap-2 pt-3 border-t border-[#1A234A]">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:text-white bg-[#111836]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl font-bold bg-[#B026FF] text-white shadow-neon-purple"
                >
                  Create Class
                </button>
              </div>
              {createError && (
                <div className="p-2.5 rounded-xl bg-[#FF0055]/15 border border-[#FF0055]/40 text-[#FF8A9E] text-xs font-semibold">
                  {createError}
                </div>
              )}
            </form>
          </div>
        </div>
      )}

    </FrontendLayout>
  );
};

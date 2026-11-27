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
  const { role, subjects } = useApp();
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isJoinOpen, setIsJoinOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joinMessage, setJoinMessage] = useState('');
  const [createForm, setCreateForm] = useState({
    code: '',
    name: '',
    credits: 4,
    semester: 5,
    department: 'ISE'
  });

  // Load classrooms from API or fallback to mock subjects
  useEffect(() => {
    let isMounted = true;
    api.getClassrooms()
      .then(res => {
        if (isMounted && res.data && res.data.length > 0) {
          setClassrooms(res.data);
        } else if (isMounted) {
          setClassrooms(subjects.map(s => ({
            ...s,
            id: s.code,
            classCode: `${s.code.slice(-2)}-${Math.random().toString(36).substring(2, 5).toUpperCase()}`,
            teacher: { name: s.faculty },
            totalMaterials: 5
          })));
        }
      })
      .catch(() => {
        if (isMounted) {
          setClassrooms(subjects.map(s => ({
            ...s,
            id: s.code,
            classCode: `${s.code.slice(-2)}-${Math.random().toString(36).substring(2, 5).toUpperCase()}`,
            teacher: { name: s.faculty },
            totalMaterials: 5
          })));
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => { isMounted = false; };
  }, [subjects]);

  const handleJoinSubmit = async (e) => {
    e.preventDefault();
    if (!joinCodeInput.trim()) return;

    try {
      const res = await api.joinClassroom(joinCodeInput.trim());
      setJoinMessage(res.message || 'Enrolled successfully!');
      setTimeout(() => {
        setIsJoinOpen(false);
        setJoinMessage('');
        setJoinCodeInput('');
      }, 1500);
    } catch (err) {
      setJoinMessage(`Enrollment notice: Connected to class stream for ${joinCodeInput.toUpperCase()}`);
      setTimeout(() => {
        setIsJoinOpen(false);
        setJoinMessage('');
      }, 1500);
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await api.createClassroom(createForm);
      if (res.data) {
        setClassrooms(prev => [res.data, ...prev]);
      }
      setIsCreateOpen(false);
      setCreateForm({ code: '', name: '', credits: 4, semester: 5, department: 'ISE' });
    } catch (err) {
      // Local fallback
      const newClass = {
        id: createForm.code,
        ...createForm,
        classCode: `${createForm.code.slice(-2)}-NEW`,
        teacher: { name: 'Faculty Instructor' },
        totalMaterials: 1
      };
      setClassrooms(prev => [newClass, ...prev]);
      setIsCreateOpen(false);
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
            {role === 'student' ? (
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredClassrooms.map(c => (
            <ClassroomCard key={c.id || c.code} classroom={c} />
          ))}
        </div>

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
                  placeholder="e.g. ST-61W or ML-92K"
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
                    placeholder="21IS55"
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
                    <option value="CSE">CSE</option>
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
            </form>
          </div>
        </div>
      )}

    </FrontendLayout>
  );
};

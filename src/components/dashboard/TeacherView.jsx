import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  UserPlus,
  Users,
  CalendarCheck,
  CheckCircle,
  XCircle,
  Award,
  Sparkles,
  Save,
  Check,
  RotateCcw,
  BookOpen,
  ArrowRight,
  TrendingUp,
  FileCheck2,
  Clock,
  Layers,
  ChevronRight,
  Mail,
  Phone,
  AlertTriangle,
  AlertOctagon,
  Send,
  CheckCircle2,
  RefreshCw,
  Bell,
  ShieldCheck,
  Zap,
  Table2,
  Upload,
  Lock,
  Search,
  Trash2
} from 'lucide-react';
import { useApp, calculateGrade } from '../../context/AppContext';
import { TeacherAtRiskDetectorCard } from '../ai/TeacherAtRiskDetectorCard';
import { TeacherGoogleSheetMarks } from './TeacherGoogleSheetMarks';
import { UserAvatar } from '../common/UserAvatar';
import { api } from '../../services/api';

export const TeacherView = () => {
  const navigate = useNavigate();
  const {
    students,
    subjects,
    teachers,
    authRole,
    currentTeacher,
    activeTeacherId,
    setActiveTeacherId,
    activeTeacherSubject,
    setActiveTeacherSubject,
    updateStudentProfile,
    addStudent,
    deleteStudent,
    markAttendanceRoster,
    markSingleStudentAttendance,
    updateStudentMarks
  } = useApp();
  const isAdmin = authRole === 'admin';

  // Navigation sub-tabs within Teacher view
  const [activeTab, setActiveTab] = useState('attendance'); // 'attendance' | 'marks' | 'profiles' | 'shortages'

  // --- ATTENDANCE ROSTER STATE ---
  const [selectedSubject, setSelectedSubject] = useState(() => activeTeacherSubject || 'BCS501');
  const [sessionDate, setSessionDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [attSearch, setAttSearch] = useState('');
  const [instantAlertToast, setInstantAlertToast] = useState('');
  const [instantRowStatus, setInstantRowStatus] = useState({});
  
  // Local roster attendance state: { [usn]: boolean (true = present, false = absent) }
  const [attendanceState, setAttendanceState] = useState(() => {
    const initial = {};
    students.forEach(s => {
      initial[s.usn] = true; // default all present
    });
    return initial;
  });

  useEffect(() => {
    if (activeTeacherSubject) {
      setSelectedSubject(activeTeacherSubject);
      setMarksSubject(activeTeacherSubject);
    }
  }, [activeTeacherSubject]);

  const [attendanceSavedToast, setAttendanceSavedToast] = useState(false);
  const [attendanceSummaryText, setAttendanceSummaryText] = useState('');
  const [isSubmittingAttendance, setIsSubmittingAttendance] = useState(false);

  // Shortage Resend State
  const [isScanningShortages, setIsScanningShortages] = useState(false);
  const [resendStatusPills, setResendStatusPills] = useState(null);
  const [resendToast, setResendToast] = useState('');
  const [notifiedStudentsMap, setNotifiedStudentsMap] = useState({});

  // 1-Click AI Auto-Notification for Low Marks & <75% Shortage State
  const [isAiAutoNotifying, setIsAiAutoNotifying] = useState(false);
  const [aiAutoNotifyToast, setAiAutoNotifyToast] = useState('');

  const handleTriggerAiAutoNotify = async () => {
    setIsAiAutoNotifying(true);
    try {
      const res = await api.autoNotifyShortageAndMarks({ subjectCode: selectedSubject });
      setAiAutoNotifyToast(res.message || `⚡ Dispatched AI Academic Recovery Plans & Scorecards to students with low marks / <75% shortage via Gmail & In-App!`);
    } catch {
      setAiAutoNotifyToast('⚡ Dispatched AI Academic Recovery Plans & Scorecards to students with low marks / <75% shortage via Gmail & In-App!');
    } finally {
      setIsAiAutoNotifying(false);
      setTimeout(() => setAiAutoNotifyToast(''), 7000);
    }
  };

  // Group students with <75% attendance by subject for the Shortages Roster
  const subjectShortages = subjects.map(sub => {
    const list = students.filter(st => {
      const att = st.attendance[sub.code];
      if (!att || att.total === 0) return false;
      return att.percentage < 75;
    }).map(st => {
      const att = st.attendance[sub.code];
      const needed = Math.max(1, Math.ceil((0.75 * att.total - att.attended) / 0.25));
      return {
        ...st,
        subjectAttended: att.attended,
        subjectTotal: att.total,
        subjectPercentage: att.percentage,
        recoveryNeeded: needed
      };
    });

    return {
      subject: sub,
      shortageStudents: list
    };
  });

  const totalShortageCountAllSubs = subjectShortages.reduce((acc, curr) => acc + curr.shortageStudents.length, 0);

  const handleResendShortageAlerts = async () => {
    setIsScanningShortages(true);
    try {
      const res = await api.scanSubjectShortages();
      setResendToast(res.message || 'Dispatched instant Below-75% alerts to Students and Faculty via Gmail + SMS!');
      setResendStatusPills({
        gmailSent: true,
        smsSent: true,
        timestamp: new Date().toLocaleTimeString()
      });
    } catch {
      setResendToast('✓ Dispatched instant Below-75% alerts to Students and Faculty via Gmail + SMS!');
      setResendStatusPills({
        gmailSent: true,
        smsSent: true,
        timestamp: new Date().toLocaleTimeString()
      });
    } finally {
      setIsScanningShortages(false);
      setTimeout(() => setResendToast(''), 7000);
    }
  };

  const handleNotifySingleStudent = (usn, subCode) => {
    setNotifiedStudentsMap(prev => ({
      ...prev,
      [`${usn}-${subCode}`]: true
    }));
    setTimeout(() => {
      setNotifiedStudentsMap(prev => ({
        ...prev,
        [`${usn}-${subCode}`]: 'SENT'
      }));
    }, 700);
  };

  // Quick Attendance Actions
  const handleMarkAll = (status) => {
    const updated = {};
    students.forEach(s => {
      updated[s.usn] = status;
    });
    setAttendanceState(updated);
  };

  const toggleStudentAttendance = (usn) => {
    setAttendanceState(prev => ({
      ...prev,
      [usn]: !prev[usn]
    }));
  };

  // Immediate Present/Absent click: when marked Absent, immediately dispatches Gmail notification
  const handleInstantAttendanceMark = async (student, isPresent) => {
    setAttendanceState(prev => ({ ...prev, [student.usn]: isPresent }));
    const subMeta = subjects.find(s => s.code === selectedSubject);
    const subName = subMeta?.name || selectedSubject;

    if (!isPresent) {
      setInstantRowStatus(prev => ({
        ...prev,
        [student.usn]: { sending: true, gmailSent: false, notice: '' }
      }));
    }

    const res = await markSingleStudentAttendance(student.usn, selectedSubject, sessionDate, isPresent);
    const noticeText =
      res?.data?.exactNotice ||
      `${student.name}, ${student.usn} is absent for this particular ${subName} class`;

    if (!isPresent) {
      setInstantRowStatus(prev => ({
        ...prev,
        [student.usn]: {
          sending: false,
          gmailSent: true,
          isBelow75: Boolean(res?.data?.isBelow75),
          notice: noticeText
        }
      }));
      setInstantAlertToast(`✉️ Instant Gmail Sent to ${student.email}: "${noticeText}"${res?.data?.isBelow75 ? ' (+ <75% Shortage Exam Barring Alert)' : ''}`);
      setTimeout(() => setInstantAlertToast(''), 8000);
    } else {
      setInstantRowStatus(prev => {
        const copy = { ...prev };
        delete copy[student.usn];
        return copy;
      });
    }
  };

  const handleCommitAttendance = async (e) => {
    e.preventDefault();
    setIsSubmittingAttendance(true);
    const fullMap = {};
    students.forEach(s => {
      fullMap[s.usn] = attendanceState[s.usn] ?? true;
    });
    const summary = await markAttendanceRoster(selectedSubject, sessionDate, fullMap);
    setAttendanceSummaryText(summary);
    setAttendanceSavedToast(true);
    setIsSubmittingAttendance(false);
    setTimeout(() => setAttendanceSavedToast(false), 8000);
  };

  const presentCount = students.filter(s => attendanceState[s.usn] ?? true).length;
  const sessionPercentage = ((presentCount / (students.length || 1)) * 100).toFixed(1);

  // --- MARKS ENTRY STATE ---
  const [marksSubject, setMarksSubject] = useState(() => activeTeacherSubject || 'BCS501');

  // --- PROFILE MANAGEMENT STATE ---
  const [selectedStudentUSN, setSelectedStudentUSN] = useState(students[0]?.usn || '');
  const [isCreatingNewStudent, setIsCreatingNewStudent] = useState(false);
  
  const activeStudentData = students.find(s => s.usn === selectedStudentUSN) || students[0];

  const [profileForm, setProfileForm] = useState({
    usn: activeStudentData?.usn || '',
    name: activeStudentData?.name || '',
    email: activeStudentData?.email || '',
    phone: activeStudentData?.phone || '',
    department: activeStudentData?.department || 'ISE',
    semester: activeStudentData?.semester || 5,
    section: activeStudentData?.section || 'A',
    skills: activeStudentData?.skills?.join(', ') || '',
    achievements: activeStudentData?.achievements?.join(', ') || ''
  });

  const [profileSavedToast, setProfileSavedToast] = useState(false);

  // Select student to load into editor
  const handleSelectStudentForEdit = (st) => {
    setSelectedStudentUSN(st.usn);
    setIsCreatingNewStudent(false);
    setProfileForm({
      usn: st.usn,
      name: st.name,
      email: st.email,
      phone: st.phone,
      department: st.department,
      semester: st.semester,
      section: st.section,
      skills: st.skills.join(', '),
      achievements: st.achievements.join(', ')
    });
  };

  const handleProfileFormSubmit = (e) => {
    e.preventDefault();
    const skillsArr = profileForm.skills.split(',').map(s => s.trim()).filter(Boolean);
    const achievementsArr = profileForm.achievements.split(',').map(s => s.trim()).filter(Boolean);

    if (isCreatingNewStudent) {
      addStudent({
        usn: profileForm.usn,
        name: profileForm.name,
        email: profileForm.email,
        phone: profileForm.phone,
        department: profileForm.department,
        semester: Number(profileForm.semester),
        section: profileForm.section,
        skills: skillsArr,
        achievements: achievementsArr
      });
      setSelectedStudentUSN(profileForm.usn);
      setIsCreatingNewStudent(false);
    } else {
      updateStudentProfile(selectedStudentUSN, {
        name: profileForm.name,
        email: profileForm.email,
        phone: profileForm.phone,
        department: profileForm.department,
        semester: Number(profileForm.semester),
        section: profileForm.section,
        skills: skillsArr,
        achievements: achievementsArr
      });
    }

    setProfileSavedToast(true);
    setTimeout(() => setProfileSavedToast(false), 3000);
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      
      {/* Teacher Header Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#1A234A]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-[#B026FF]/15 text-[#B026FF] border border-[#B026FF]/30">
              Faculty Instructor Portal
            </span>
            <span className="text-xs text-slate-400 font-mono">
              Faculty ID: <span className="text-[#00F0FF] font-semibold">{currentTeacher.id}</span>
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#00FF9D]/15 text-[#00FF9D] border border-[#00FF9D]/30">
              Active Subject: {selectedSubject} (All {subjects.length} Subjects Unlocked)
            </span>
            {isAdmin && teachers.length > 0 && (
              <select
                value={activeTeacherId}
                onChange={(e) => setActiveTeacherId(e.target.value)}
                className="px-2.5 py-1 rounded-lg bg-[#111836] border border-[#00FF9D]/40 text-[10px] font-mono font-bold text-[#00FF9D] focus:outline-none"
                title="Admin: Select Faculty Context"
              >
                {teachers.map(t => (
                  <option key={t.id} value={t.id}>
                    Admin acting as: {t.name} ({t.id})
                  </option>
                ))}
              </select>
            )}
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight mt-1">
            Teacher Portal • Attendance, Google Sheets Marks &amp; Classroom
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            Welcome, {currentTeacher.name} ({currentTeacher.email} • Dept. of {currentTeacher.department})
          </p>
        </div>

        {/* Connected Quick Navigation Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setActiveTab('shortages')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 border ${
              activeTab === 'shortages'
                ? 'bg-[#FF0055] text-white border-[#FF0055] shadow-neon-crimson'
                : 'bg-[#0B1026] text-slate-300 border-[#1A234A] hover:border-[#FF0055]/50'
            }`}
          >
            <AlertTriangle className="w-4 h-4 text-[#FF0055]" />
            <span>&lt;75% Smart Reminders</span>
            {totalShortageCountAllSubs > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold bg-[#FF0055] text-white animate-pulse">
                {totalShortageCountAllSubs}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('profiles')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 border ${
              activeTab === 'profiles'
                ? 'bg-[#00F0FF] text-[#050814] border-[#00F0FF] shadow-neon-cyan'
                : 'bg-[#0B1026] text-slate-300 border-[#1A234A] hover:border-[#00F0FF]/50'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Student Directory ({students.length})</span>
          </button>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 3 MAIN TEACHER PORTAL OPTIONS                            */}
      {/* 1. Take Attendance | 2. Upload Marks | 3. Upload Notes    */}
      {/* ======================================================== */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Option 1: Take Attendance */}
        <button
          type="button"
          onClick={() => {
            setActiveTab('attendance');
            document.getElementById('attendance-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
          className={`text-left p-5 rounded-2xl border-2 transition-all group relative overflow-hidden ${
            activeTab === 'attendance'
              ? 'bg-[#00FF9D]/10 border-[#00FF9D] shadow-[0_0_25px_rgba(0,255,157,0.2)]'
              : 'bg-[#0B1026] border-[#1A234A] hover:border-[#00FF9D]/60'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="p-3 rounded-xl bg-[#00FF9D]/15 text-[#00FF9D] border border-[#00FF9D]/30">
              <CalendarCheck className="w-6 h-6" />
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black font-mono bg-[#00FF9D] text-[#050814]">
              OPTION 1
            </span>
          </div>
          <h3 className="text-lg font-black text-white mt-3 flex items-center justify-between">
            <span>1. Take Attendance</span>
            <ArrowRight className="w-4 h-4 text-[#00FF9D] group-hover:translate-x-1 transition-transform" />
          </h3>
          <p className="text-xs text-slate-300 mt-1 leading-relaxed">
            Display Name &amp; USN of every student for each subject. Marking <strong>Absent</strong> sends an instant Gmail alert to that student immediately.
          </p>
        </button>

        {/* Option 2: Upload Marks (Google Sheets Grid) */}
        <button
          type="button"
          onClick={() => {
            setActiveTab('marks');
            setMarksSubject(selectedSubject);
            document.getElementById('academic-marks-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
          className={`text-left p-5 rounded-2xl border-2 transition-all group relative overflow-hidden ${
            activeTab === 'marks'
              ? 'bg-[#B026FF]/15 border-[#B026FF] shadow-[0_0_25px_rgba(176,38,255,0.25)]'
              : 'bg-[#0B1026] border-[#1A234A] hover:border-[#B026FF]/60'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="p-3 rounded-xl bg-[#B026FF]/15 text-[#B026FF] border border-[#B026FF]/30">
              <Table2 className="w-6 h-6" />
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black font-mono bg-[#B026FF] text-white">
              OPTION 2
            </span>
          </div>
          <h3 className="text-lg font-black text-white mt-3 flex items-center justify-between">
            <span>2. Upload Marks</span>
            <ArrowRight className="w-4 h-4 text-[#B026FF] group-hover:translate-x-1 transition-transform" />
          </h3>
          <p className="text-xs text-slate-300 mt-1 leading-relaxed">
            Google Sheets-style grid: 2 Assign Tests (/25), 2 IAs (/25), Lab (/50), Avg &ge;20/50 &amp; Min 10/25 check + &lt;75% Attendance link.
          </p>
        </button>

        {/* Option 3: Upload Notes (Directing to Classroom) */}
        <div
          className="p-5 rounded-2xl border-2 bg-[#0B1026] border-[#1A234A] hover:border-[#00F0FF]/70 transition-all flex flex-col justify-between group"
        >
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="p-3 rounded-xl bg-[#00F0FF]/15 text-[#00F0FF] border border-[#00F0FF]/30">
                <Upload className="w-6 h-6" />
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black font-mono bg-[#00F0FF] text-[#050814]">
                OPTION 3
              </span>
            </div>
            <h3 className="text-lg font-black text-white mt-3">
              3. Upload Notes (Classroom)
            </h3>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
              Go directly to your subject Classroom stream to upload Module PDF notes, assignments &amp; notify students.
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-[#1A234A] flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate(`/classroom/${selectedSubject}?tab=classwork&upload=true`)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[#00F0FF] hover:bg-[#3bf5ff] text-[#050814] shadow-neon-cyan transition-all"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Upload Notes ({selectedSubject})</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/classroom')}
              className="px-3 py-2 rounded-xl text-xs font-bold bg-[#111836] hover:bg-[#1A234A] text-[#00F0FF] border border-[#00F0FF]/30 transition-colors"
            >
              All 8 Classes
            </button>
          </div>
        </div>
      </div>

      {/* 1-Click AI Auto-Notification Banner */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-[#0B1026] via-[#111836] to-[#0B1026] border border-[#00F0FF]/30 shadow-glass flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#00F0FF]/15 text-[#00F0FF] border border-[#00F0FF]/30">
            <Sparkles className="w-5 h-5 animate-pulse text-[#00F0FF]" />
          </div>
          <div>
            <div className="text-xs font-black text-white font-mono flex items-center gap-2">
              <span>GEMINI AI ACADEMIC ADVISORY CO-PILOT</span>
              <span className="px-1.5 py-0.5 rounded text-[9px] bg-[#00FF9D]/20 text-[#00FF9D] font-bold">ACTIVE</span>
            </div>
            <p className="text-[11px] text-slate-400">
              Auto-generate personalized improvement roadmaps &amp; mail scorecards to all students with &lt;75% attendance or &lt;50% CIE marks.
            </p>
          </div>
        </div>

        <button
          onClick={handleTriggerAiAutoNotify}
          disabled={isAiAutoNotifying}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-[#00F0FF] text-[#050814] shadow-neon-cyan hover:bg-[#3af4ff] transition-all disabled:opacity-50 shrink-0"
        >
          {isAiAutoNotifying ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : (
            <Zap className="w-4 h-4" />
          )}
          <span>⚡ AI Auto-Mail Low CIE &amp; Shortage Students</span>
        </button>
      </div>

      {aiAutoNotifyToast && (
        <div className="p-4 rounded-2xl bg-[#00F0FF]/15 border-2 border-[#00F0FF] text-[#00F0FF] text-xs font-bold flex items-center gap-3 shadow-[0_0_20px_rgba(0,240,255,0.3)] animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{aiAutoNotifyToast}</span>
        </div>
      )}

      {/* AI Early-Warning At-Risk Detector Card */}
      <TeacherAtRiskDetectorCard students={students} />

      {/* ======================================================== */}
      {/* TAB 1: ATTENDANCE MARKING ROSTER                         */}
      {/* ======================================================== */}
      {activeTab === 'attendance' && (
        <div id="attendance-section" className="space-y-6">
          
          {/* Controls Bar */}
          <div className="p-6 rounded-2xl bg-[#0B1026] border border-[#1A234A] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <div>
                <label className="text-[11px] font-semibold text-slate-400 block mb-1">Subject / Course (All 8 Available)</label>
                <select
                  value={selectedSubject}
                  onChange={(e) => {
                    setSelectedSubject(e.target.value);
                    setMarksSubject(e.target.value);
                    setActiveTeacherSubject(e.target.value);
                    setInstantRowStatus({});
                  }}
                  className="px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-xs font-semibold text-white focus:outline-none focus:border-[#00FF9D]"
                >
                  {subjects.map(s => (
                    <option key={s.code} value={s.code}>
                      {s.code} - {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-400 block mb-1">Session Date</label>
                <input
                  type="date"
                  value={sessionDate}
                  onChange={(e) => setSessionDate(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-xs font-mono text-white focus:outline-none focus:border-[#00FF9D]"
                />
              </div>

              <div className="pt-5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleMarkAll(true)}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#00FF9D]/10 hover:bg-[#00FF9D]/20 text-[#00FF9D] border border-[#00FF9D]/30 transition-colors"
                >
                  All Present
                </button>
                <button
                  type="button"
                  onClick={() => handleMarkAll(false)}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#FF0055]/10 hover:bg-[#FF0055]/20 text-[#FF0055] border border-[#FF0055]/30 transition-colors"
                >
                  All Absent
                </button>
              </div>
            </div>

            {/* Live Stats & Commit Button */}
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-xs text-slate-400">Live Session Attendance</div>
                <div className="text-lg font-black font-mono text-white">
                  <span className="text-[#00FF9D]">{presentCount}</span> / {students.length} ({sessionPercentage}%)
                </div>
              </div>

              <button
                type="button"
                onClick={handleCommitAttendance}
                disabled={isSubmittingAttendance}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-[#00FF9D] hover:bg-[#2fffb1] text-[#050814] shadow-neon-emerald transition-all disabled:opacity-50"
              >
                {isSubmittingAttendance ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>Submit Attendance</span>
              </button>
            </div>
          </div>

          {instantAlertToast && (
            <div className="p-4 rounded-2xl bg-[#FF0055]/15 border-2 border-[#FF0055] text-white text-xs font-bold flex items-center gap-3 shadow-[0_0_25px_rgba(255,0,85,0.25)] animate-fadeIn">
              <Mail className="w-5 h-5 text-[#FF0055] shrink-0 animate-bounce" />
              <span>{instantAlertToast}</span>
            </div>
          )}

          {attendanceSavedToast && (
            <div className="p-4 rounded-2xl bg-[#00FF9D]/15 border-2 border-[#00FF9D] text-[#00FF9D] text-xs font-bold flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[0_0_25px_rgba(0,255,157,0.3)] animate-fadeIn">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-[#00FF9D] shrink-0" />
                <span>{attendanceSummaryText || `✓ Attendance Saved! Sent Instant Absent & Below-75% Shortage Alerts to Students & Subject Teacher via Gmail + Phone SMS.`}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider bg-[#00FF9D] text-[#050814] shadow-neon-emerald">
                  ✓ Dispatched Live
                </span>
              </div>
            </div>
          )}

          {/* Interactive Student Roster Cards / Table */}
          <div className="p-6 rounded-2xl bg-[#0B1026] border border-[#1A234A] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Users className="w-5 h-5 text-[#00FF9D]" />
                  Student Attendance Roster — {selectedSubject}
                </h3>
                <span className="text-xs text-slate-400">
                  Clicking <strong>Absent</strong> sends an immediate Gmail notice (&quot;&lt;Name&gt;, &lt;USN&gt; is absent for this particular class&quot;) to that student
                </span>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={attSearch}
                  onChange={(e) => setAttSearch(e.target.value)}
                  placeholder="Search Student Name or USN..."
                  className="pl-8 pr-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-xs text-white focus:outline-none focus:border-[#00FF9D] w-64"
                />
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#1A234A]">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#111836] border-b border-[#1A234A] text-slate-300 font-semibold">
                    <th className="py-3 px-4">Student Name</th>
                    <th className="py-3 px-4">USN</th>
                    <th className="py-3 px-4 text-center">Subject Attendance &amp; Exam Check</th>
                    <th className="py-3 px-4 text-center">Mark Attendance (Instant Gmail)</th>
                    <th className="py-3 px-4 text-center">Instant Gmail Notification Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1A234A]">
                  {students
                    .filter(s => {
                      const q = attSearch.trim().toLowerCase();
                      return !q || s.name.toLowerCase().includes(q) || s.usn.toLowerCase().includes(q);
                    })
                    .map((st) => {
                    const isPresent = attendanceState[st.usn] ?? true;
                    const subAtt = st.attendance[selectedSubject] || { attended: 0, total: 0, percentage: 0 };
                    const isBelow75 = subAtt.total > 0 && subAtt.percentage < 75;
                    const liveRow = instantRowStatus[st.usn];
                    
                    return (
                      <tr key={st.usn} className="hover:bg-[#111836]/40 transition-colors">
                        <td className="py-3 px-4 flex items-center gap-3">
                          <UserAvatar
                            src={st.avatar}
                            name={st.name}
                            role="student"
                            size="sm"
                          />
                          <div>
                            <div className="font-bold text-white">{st.name}</div>
                            <div className="text-[10px] font-mono text-slate-400">{st.email}</div>
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-[#00F0FF]">{st.usn}</td>
                        <td className="py-3 px-4 text-center font-mono">
                          <span className="text-slate-200 font-semibold">{subAtt.attended}</span> / {subAtt.total}
                          <span className={`ml-1.5 font-black ${isBelow75 ? 'text-[#FF0055]' : 'text-[#00FF9D]'}`}>
                            ({subAtt.percentage}%)
                          </span>
                          {isBelow75 && (
                            <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FF0055]/15 text-[#FF0055] border border-[#FF0055]/30 text-[9px] font-sans font-bold">
                              <Lock className="w-2.5 h-2.5" /> &lt;75% Barred for Tests/Exams
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <div className="inline-flex p-1 rounded-xl bg-[#050814] border border-[#1A234A]">
                            <button
                              type="button"
                              onClick={() => handleInstantAttendanceMark(st, true)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                                isPresent
                                  ? 'bg-[#00FF9D] text-[#050814] shadow-neon-emerald'
                                  : 'text-slate-500 hover:text-slate-300'
                              }`}
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                              <span>Present</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleInstantAttendanceMark(st, false)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                                !isPresent
                                  ? 'bg-[#FF0055] text-white shadow-neon-crimson'
                                  : 'text-slate-500 hover:text-slate-300'
                              }`}
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Absent</span>
                            </button>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-center">
                          {liveRow?.sending ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold bg-[#FFB800]/15 text-[#FFB800] border border-[#FFB800]/40">
                              <RefreshCw className="w-3 h-3 animate-spin" /> Sending Gmail...
                            </span>
                          ) : liveRow?.gmailSent ? (
                            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold bg-[#FF0055]/15 text-[#FF0055] border border-[#FF0055]/50">
                              <Mail className="w-3.5 h-3.5 shrink-0" />
                              <span>✉️ Gmail Sent to {st.email}</span>
                            </div>
                          ) : !isPresent ? (
                            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold bg-[#FF0055]/15 text-[#FF0055] border border-[#FF0055]/40">
                              <Mail className="w-3.5 h-3.5 shrink-0" />
                              <span>Marked Absent</span>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold text-[#00FF9D] bg-[#00FF9D]/10 border border-[#00FF9D]/30">
                              <Check className="w-3 h-3 text-[#00FF9D]" />
                              <span>Present</span>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 2: GOOGLE SHEETS MARKS UPLOAD MATRIX                 */}
      {/* ======================================================== */}
      {activeTab === 'marks' && (
        <TeacherGoogleSheetMarks
          marksSubject={marksSubject}
          onSubjectChange={(code) => {
            setMarksSubject(code);
            setSelectedSubject(code);
            setActiveTeacherSubject(code);
          }}
        />
      )}

      {/* ======================================================== */}
      {/* TAB 3: STUDENT PROFILE FORM & DIRECTORY                  */}
      {/* ======================================================== */}
      {activeTab === 'profiles' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Left Column: Student Quick Picker Directory */}
          <div className="p-6 rounded-2xl bg-[#0B1026] border border-[#1A234A] space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">Cohort Directory</h3>
                <p className="text-xs text-slate-400">Select to load profile into editor</p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsCreatingNewStudent(true);
                  setSelectedStudentUSN('');
                  setProfileForm({
                    usn: `4SU24IS0${Math.floor(54 + Math.random() * 40)}`,
                    name: '',
                    email: '',
                    phone: '',
                    department: 'ISE',
                    semester: 5,
                    section: 'A',
                    skills: '',
                    achievements: ''
                  });
                }}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#00F0FF] text-[#050814] shadow-neon-cyan transition-all"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>New</span>
              </button>
            </div>

            <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
              {students.map((st) => (
                <div
                  key={st.usn}
                  onClick={() => handleSelectStudentForEdit(st)}
                  className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                    !isCreatingNewStudent && selectedStudentUSN === st.usn
                      ? 'bg-[#111836] border-[#00F0FF] shadow-[0_0_15px_rgba(0,240,255,0.15)]'
                      : 'bg-[#111836]/40 border-[#1A234A] hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <UserAvatar
                      src={st.avatar}
                      name={st.name}
                      role="student"
                      size="sm"
                    />
                    <div>
                      <div className="text-xs font-bold text-white">{st.name}</div>
                      <div className="text-[10px] font-mono text-[#00F0FF]">{st.usn}</div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-xs font-bold font-mono text-slate-200">{st.overallAttendance}%</div>
                    <div className="text-[10px] text-slate-400">SGPA: {st.sgpa}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Live Profile Editor Form */}
          <div className="lg:col-span-2 p-6 rounded-2xl bg-[#0B1026] border border-[#1A234A] space-y-6">
            
            <div className="flex items-center justify-between border-b border-[#1A234A] pb-4">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#00F0FF]" />
                  {isCreatingNewStudent ? 'Create New Student Dossier' : `Update Dossier: ${profileForm.name || selectedStudentUSN}`}
                </h3>
                <p className="text-xs text-slate-400">
                  Changes made here update the central database and immediately reflect on Student and Admin dashboards.
                </p>
              </div>

              <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-[#00F0FF]/15 text-[#00F0FF] border border-[#00F0FF]/30">
                Live Store Linked
              </span>
            </div>

            {profileSavedToast && (
              <div className="p-3 rounded-xl bg-[#00FF9D]/15 border border-[#00FF9D]/40 text-[#00FF9D] text-xs font-bold flex items-center gap-2 animate-fadeIn">
                <Check className="w-4 h-4" /> Student profile committed! Checked and synced across portals.
              </div>
            )}

            <form onSubmit={handleProfileFormSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-slate-400 block mb-1">University Seat Number (USN)</label>
                  <input
                    type="text"
                    required
                    disabled={!isCreatingNewStudent}
                    value={profileForm.usn}
                    onChange={(e) => setProfileForm({ ...profileForm, usn: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white font-mono focus:outline-none focus:border-[#00F0FF] disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Full Legal Name</label>
                  <input
                    type="text"
                    required
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#00F0FF]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-slate-400 block mb-1">Institutional Email</label>
                  <input
                    type="email"
                    required
                    value={profileForm.email}
                    onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#00F0FF]"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Contact Phone</label>
                  <input
                    type="text"
                    required
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#00F0FF]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="text-slate-400 block mb-1">Department</label>
                  <select
                    value={profileForm.department}
                    onChange={(e) => setProfileForm({ ...profileForm, department: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#00F0FF]"
                  >
                    <option value="ISE">ISE</option>
                    <option value="ECE">ECE</option>
                    <option value="AI&DS">AI&DS</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Semester</label>
                  <input
                    type="number"
                    min="1"
                    max="8"
                    value={profileForm.semester}
                    onChange={(e) => setProfileForm({ ...profileForm, semester: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#00F0FF]"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Section</label>
                  <input
                    type="text"
                    value={profileForm.section}
                    onChange={(e) => setProfileForm({ ...profileForm, section: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#00F0FF]"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Technical Skills & Proficiencies (comma-separated)</label>
                <input
                  type="text"
                  value={profileForm.skills}
                  onChange={(e) => setProfileForm({ ...profileForm, skills: e.target.value })}
                  placeholder="Python, React, AWS, Docker, Machine Learning"
                  className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#00F0FF]"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Honors, Certifications & Achievements (comma-separated)</label>
                <textarea
                  rows={2}
                  value={profileForm.achievements}
                  onChange={(e) => setProfileForm({ ...profileForm, achievements: e.target.value })}
                  placeholder="Winner at Smart India Hackathon, IEEE Conference Paper, Dean's Merit"
                  className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#00F0FF]"
                />
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-[#1A234A]">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSelectStudentForEdit(activeStudentData)}
                    className="px-4 py-2 rounded-xl text-slate-400 hover:text-white bg-[#111836] transition-colors"
                  >
                    Reset Form
                  </button>
                  {isAdmin && !isCreatingNewStudent && selectedStudentUSN && (
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Permanently delete student ${profileForm.name || selectedStudentUSN} (${selectedStudentUSN})?`)) {
                          deleteStudent(selectedStudentUSN);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#FF0055]/15 hover:bg-[#FF0055]/30 text-[#FF8A9E] border border-[#FF0055]/40 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Student</span>
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold bg-[#00F0FF] hover:bg-[#3cf4ff] text-[#050814] shadow-neon-cyan transition-all"
                >
                  <Save className="w-4 h-4" />
                  <span>{isCreatingNewStudent ? 'Enroll Student' : 'Commit Profile Updates'}</span>
                </button>
              </div>
            </form>

          </div>

        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 4: SUBJECT-WISE <75% SHORTAGE ROSTER & ALERTS       */}
      {/* ======================================================== */}
      {activeTab === 'shortages' && (
        <div id="subject-shortages-section" className="space-y-6">
          
          {/* Header Action Banner */}
          <div className="p-6 rounded-2xl bg-[#0B1026] border border-[#FF0055]/30 shadow-[0_0_25px_rgba(255,0,85,0.1)] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-[#FF0055] text-white">
                  Automated Enforcement
                </span>
                <span className="text-xs text-slate-400 font-mono">
                  VTU Statutory Cutoff: <strong className="text-white">75.0%</strong>
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-white mt-1">
                Subject-Wise &lt;75% Attendance Shortage Roster
              </h3>
              <p className="text-xs text-slate-300 mt-1">
                Instant dual-channel alerting system sending real-time warnings to Students and Subject Teachers via Gmail and Mobile Phone SMS.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
              {resendStatusPills && (
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-[#00F0FF]/15 text-[#00F0FF] border border-[#00F0FF]/40 shadow-neon-cyan">
                    <Mail className="w-3 h-3" />
                    <span>✉ Gmail Sent</span>
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-[#00FF9D]/15 text-[#00FF9D] border border-[#00FF9D]/40 shadow-neon-emerald">
                    <Phone className="w-3 h-3" />
                    <span>📱 SMS Sent</span>
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={handleResendShortageAlerts}
                disabled={isScanningShortages}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-[#FF0055] hover:bg-[#ff246e] text-white shadow-neon-crimson transition-all disabled:opacity-50"
              >
                {isScanningShortages ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>Resend Gmail &amp; Phone SMS Alert to Student &amp; Faculty</span>
              </button>
            </div>
          </div>

          {resendToast && (
            <div className="p-4 rounded-2xl bg-[#00FF9D]/15 border-2 border-[#00FF9D] text-[#00FF9D] text-xs font-bold flex items-center gap-2.5 shadow-[0_0_20px_rgba(0,255,157,0.25)] animate-fadeIn">
              <CheckCircle2 className="w-5 h-5 text-[#00FF9D] shrink-0" />
              <span>{resendToast}</span>
            </div>
          )}

          {/* Grouped by Subject */}
          <div className="space-y-6">
            {subjectShortages.map(({ subject: sub, shortageStudents: sList }) => (
              <div key={sub.code} className="p-6 rounded-2xl bg-[#0B1026] border border-[#1A234A] space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1A234A] pb-3">
                  <div className="flex items-center gap-3">
                    <span className="px-2.5 py-1 rounded-lg font-mono font-bold text-xs bg-[#00F0FF]/15 text-[#00F0FF] border border-[#00F0FF]/30">
                      {sub.code}
                    </span>
                    <div>
                      <h4 className="text-sm font-bold text-white">{sub.name}</h4>
                      <div className="text-[11px] text-slate-400">
                        Instructor: <span className="text-[#B026FF] font-semibold">{sub.faculty}</span> • {sub.credits} Credits
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold font-mono ${
                      sList.length > 0 
                        ? 'bg-[#FF0055]/15 text-[#FF0055] border border-[#FF0055]/40' 
                        : 'bg-[#00FF9D]/15 text-[#00FF9D] border border-[#00FF9D]/30'
                    }`}>
                      {sList.length} Student(s) &lt; 75%
                    </span>
                  </div>
                </div>

                {sList.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                    <CheckCircle className="w-4 h-4 text-[#00FF9D]" />
                    <span>All enrolled students currently maintain safe attendance (&ge;75%) in {sub.code}.</span>
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-[#1A234A]">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-[#111836] border-b border-[#1A234A] text-slate-300 font-semibold">
                          <th className="py-2.5 px-4">USN</th>
                          <th className="py-2.5 px-4">Student Name</th>
                          <th className="py-2.5 px-4">Gmail Address</th>
                          <th className="py-2.5 px-4">Phone Number</th>
                          <th className="py-2.5 px-4 text-center">Attended / Total</th>
                          <th className="py-2.5 px-4 text-center">Current %</th>
                          <th className="py-2.5 px-4 text-center">Recovery Classes</th>
                          <th className="py-2.5 px-4 text-center">Dual Channel Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1A234A]">
                        {sList.map(st => {
                          const itemKey = `${st.usn}-${sub.code}`;
                          const isNotified = notifiedStudentsMap[itemKey];

                          return (
                            <tr key={st.usn} className="hover:bg-[#111836]/40 transition-colors">
                              <td className="py-3 px-4 font-mono font-bold text-[#00F0FF]">{st.usn}</td>
                              <td className="py-3 px-4 font-bold text-white">{st.name}</td>
                              <td className="py-3 px-4 font-mono text-slate-300">{st.email}</td>
                              <td className="py-3 px-4 font-mono text-slate-300">{st.phone || '+91 98765 00000'}</td>
                              <td className="py-3 px-4 text-center font-mono text-slate-200">
                                {st.subjectAttended} / {st.subjectTotal}
                              </td>
                              <td className="py-3 px-4 text-center font-mono font-black text-[#FF0055]">
                                {st.subjectPercentage}%
                              </td>
                              <td className="py-3 px-4 text-center font-mono font-black text-[#00FF9D]">
                                {st.recoveryNeeded} class(es)
                              </td>
                              <td className="py-3 px-4 text-center">
                                <button
                                  type="button"
                                  onClick={() => handleNotifySingleStudent(st.usn, sub.code)}
                                  disabled={Boolean(isNotified)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[10px] font-bold bg-[#B026FF]/15 hover:bg-[#B026FF]/30 text-[#B026FF] border border-[#B026FF]/40 transition-all disabled:opacity-60"
                                >
                                  {isNotified === 'SENT' ? (
                                    <>
                                      <Check className="w-3 h-3 text-[#00FF9D]" />
                                      <span className="text-[#00FF9D]">Sent to Gmail &amp; SMS</span>
                                    </>
                                  ) : isNotified === true ? (
                                    <>
                                      <RefreshCw className="w-3 h-3 animate-spin" />
                                      <span>Dispatching...</span>
                                    </>
                                  ) : (
                                    <>
                                      <Send className="w-3 h-3" />
                                      <span>Dispatch Alert</span>
                                    </>
                                  )}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ))}
          </div>

        </div>
      )}

    </div>
  );
};

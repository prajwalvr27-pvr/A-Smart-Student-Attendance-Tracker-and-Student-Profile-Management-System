import React, { useState } from 'react';
import {
  UserCheck,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Printer,
  Sparkles,
  BookOpen,
  Award,
  TrendingUp,
  Flame,
  ShieldAlert,
  Mail,
  Phone,
  Calendar,
  Activity,
  CheckCircle,
  XCircle,
  Clock,
  GraduationCap,
  Layers,
  Edit2,
  Trash2,
  Plus,
  Send,
  ShieldCheck,
  RefreshCw,
  X
} from 'lucide-react';
import { api } from '../../services/api';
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
import { evaluateSubjectMarks } from '../../data/studentsRoster';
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
    authRole,
    activeStudentUSN,
    setActiveStudentUSN,
    currentStudent,
    updateStudentProfile,
    deleteStudent,
    createAttendanceRecord,
    updateAttendanceRecord,
    deleteAttendanceRecord,
    updateStudentMarks,
    deleteMarkRecord
  } = useApp();

  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [attSubjectFilter, setAttSubjectFilter] = useState('ALL');
  const [attStatusFilter, setAttStatusFilter] = useState('ALL');
  const [activityFilter, setActivityFilter] = useState('ALL');

  // Admin Edit & Action States
  const isAdminInspecting = authRole === 'admin';
  const [adminToast, setAdminToast] = useState('');
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [editProfileForm, setEditProfileForm] = useState({
    usn: '', name: '', email: '', phone: '', department: 'ISE', semester: 5, section: 'A', skills: '', achievements: '', gmailAlertsEnabled: true, newPassword: ''
  });
  const [editingMarkSub, setEditingMarkSub] = useState(null);
  const [editMarkForm, setEditMarkForm] = useState({ assignTest1: 0, ia1: 0, assignTest2: 0, ia2: 0, labMarks: 0, see: 0, hasLab: false });
  const [isAddActivityOpen, setIsAddActivityOpen] = useState(false);
  const [newActivityForm, setNewActivityForm] = useState({ category: 'Academic & Labs', title: '', detail: '', date: new Date().toISOString().split('T')[0], status: 'Completed' });
  const [isAlertModalOpen, setIsAlertModalOpen] = useState(false);
  const [alertForm, setAlertForm] = useState({ title: '', message: '', sendToGmail: true });
  const [isAddAttOpen, setIsAddAttOpen] = useState(false);
  const [addAttForm, setAddAttForm] = useState({
    subjectCode: 'BCS501',
    date: new Date().toISOString().split('T')[0],
    session: 'Morning',
    status: 'PRESENT'
  });
  const [profileEditError, setProfileEditError] = useState('');

  // Active student reference (strictly locked to authenticated student's own profile)
  const student = currentStudent || students[0];

  const showAdminToast = (msg) => {
    setAdminToast(msg);
    setTimeout(() => setAdminToast(''), 5000);
  };

  const openEditProfileModal = () => {
    setEditProfileForm({
      usn: student.usn || '',
      name: student.name || '',
      email: student.email || '',
      phone: student.phone || '',
      department: student.department || 'ISE',
      semester: student.semester || 5,
      section: student.section || 'A',
      skills: Array.isArray(student.skills) ? student.skills.join(', ') : '',
      achievements: Array.isArray(student.achievements) ? student.achievements.join(', ') : '',
      gmailAlertsEnabled: student.gmailAlertsEnabled !== false,
      newPassword: ''
    });
    setIsEditProfileOpen(true);
  };

  const handleSaveAdminProfile = async (e) => {
    e.preventDefault();
    setProfileEditError('');
    try {
      await updateStudentProfile(student.usn, {
        usn: editProfileForm.usn,
        name: editProfileForm.name,
        email: editProfileForm.email,
        phone: editProfileForm.phone,
        department: editProfileForm.department,
        semester: Number(editProfileForm.semester),
        section: editProfileForm.section,
        skills: editProfileForm.skills.split(',').map(s => s.trim()).filter(Boolean),
        achievements: editProfileForm.achievements.split(',').map(s => s.trim()).filter(Boolean),
        gmailAlertsEnabled: Boolean(editProfileForm.gmailAlertsEnabled),
        ...(editProfileForm.newPassword?.trim() ? { newPassword: editProfileForm.newPassword.trim() } : {})
      });
      setIsEditProfileOpen(false);
      showAdminToast(`✓ Updated student profile for ${editProfileForm.name} (${editProfileForm.usn}).`);
    } catch (err) {
      setProfileEditError(err?.message || 'Could not update student profile.');
    }
  };

  const handleAddStudentAttendance = async (e) => {
    e.preventDefault();
    try {
      await createAttendanceRecord({
        usn: student.usn,
        subjectCode: addAttForm.subjectCode,
        date: addAttForm.date,
        session: addAttForm.session,
        status: addAttForm.status
      });
      setIsAddAttOpen(false);
      showAdminToast(`✓ Added ${addAttForm.status} attendance for ${student.usn} (${addAttForm.subjectCode}).`);
    } catch (err) {
      showAdminToast(`⚠️ ${err?.message || 'Failed to add attendance record.'}`);
    }
  };

  const openEditMarksModal = (sub, evaluated) => {
    setEditingMarkSub(sub);
    setEditMarkForm({
      assignTest1: evaluated.assignTest1,
      ia1: evaluated.ia1,
      assignTest2: evaluated.assignTest2,
      ia2: evaluated.ia2,
      labMarks: evaluated.labMarks,
      see: evaluated.see,
      hasLab: evaluated.hasLab
    });
  };

  const handleSaveAdminMarks = (e) => {
    e.preventDefault();
    if (!editingMarkSub) return;
    updateStudentMarks(student.usn, editingMarkSub.code, {
      assignTest1: Number(editMarkForm.assignTest1) || 0,
      ia1: Number(editMarkForm.ia1) || 0,
      assignTest2: Number(editMarkForm.assignTest2) || 0,
      ia2: Number(editMarkForm.ia2) || 0,
      labMarks: Number(editMarkForm.labMarks) || 0,
      see: Number(editMarkForm.see) || 0,
      hasLab: Boolean(editMarkForm.hasLab)
    });
    showAdminToast(`✓ Updated ${editingMarkSub.code} marks for ${student.name}.`);
    setEditingMarkSub(null);
  };

  const handleAddAdminActivity = async (e) => {
    e.preventDefault();
    const updatedActivities = [
      { id: `act-${Date.now()}`, ...newActivityForm },
      ...(student.activities || [])
    ];
    await updateStudentProfile(student.usn, { activities: updatedActivities });
    setIsAddActivityOpen(false);
    setNewActivityForm({ category: 'Academic & Labs', title: '', detail: '', date: new Date().toISOString().split('T')[0], status: 'Completed' });
    showAdminToast(`✓ Added activity to ${student.name}'s timeline.`);
  };

  const handleDeleteAdminActivity = async (actId) => {
    const updatedActivities = (student.activities || []).filter(a => a.id !== actId);
    await updateStudentProfile(student.usn, { activities: updatedActivities });
    showAdminToast(`✓ Removed activity from ${student.name}'s timeline.`);
  };

  const handleSendDirectAlert = async (e) => {
    e.preventDefault();
    try {
      await api.sendReminder({
        recipientId: student.id || student.usn,
        title: alertForm.title,
        message: alertForm.message,
        category: 'ANNOUNCEMENT',
        sendToGmail: alertForm.sendToGmail
      });
      setIsAlertModalOpen(false);
      setAlertForm({ title: '', message: '', sendToGmail: true });
      showAdminToast(`✓ Sent direct alert to ${student.name} (${student.email}).`);
    } catch (err) {
      showAdminToast(`⚠️ Failed to send alert: ${err?.message || 'Error'}`);
    }
  };

  const handleSendRecoveryPlan = async () => {
    try {
      const res = await api.sendRecoveryPlan({ studentId: student.id || student.usn });
      showAdminToast(res?.message || `✓ AI Recovery Plan sent to ${student.name}.`);
    } catch (err) {
      showAdminToast(`⚠️ Recovery plan error: ${err?.message || 'Error'}`);
    }
  };

  // Calculate overall attendance metrics & recovery target
  const subKeys = Object.keys(student.attendance || {});
  const totalClasses = subKeys.reduce((acc, code) => acc + (student.attendance[code]?.total || 0), 0);
  const attendedClasses = subKeys.reduce((acc, code) => acc + (student.attendance[code]?.attended || 0), 0);
  const absentClasses = Math.max(0, totalClasses - attendedClasses);
  const shortageClassesNeeded = Math.max(
    0,
    Math.ceil((0.75 * totalClasses - attendedClasses) / 0.25)
  );

  const equivalentPct = student.cgpa > 0.75
    ? Number(((student.cgpa - 0.75) * 10).toFixed(1))
    : 0;
  const totalCredits = subjects.reduce((acc, s) => acc + (s.credits || 3), 0);

  // Filter session-by-session attendance records strictly belonging to this student
  const filteredAttendanceLog = (student.attendanceHistory || []).filter(rec => {
    const matchSubject = attSubjectFilter === 'ALL' || rec.subjectCode === attSubjectFilter;
    const matchStatus = attStatusFilter === 'ALL' || rec.status === attStatusFilter;
    return matchSubject && matchStatus;
  });

  // Filter personalized student activities
  const studentActivities = student.activities || [];
  const filteredActivities = studentActivities.filter(act =>
    activityFilter === 'ALL' || act.category === activityFilter
  );

  // Radar Chart Data
  const radarData = {
    labels: subjects.map(s => s.name.split('&')[0].trim()),
    datasets: [
      {
        label: 'Internal Assessment (IA %)',
        data: subjects.map(sub => {
          const m = student.marks?.[sub.code];
          return m ? Math.round((((m.cie1 || 0) + (m.cie2 || 0)) / 100) * 100) : 0;
        }),
        backgroundColor: 'rgba(0, 240, 255, 0.25)',
        borderColor: '#00F0FF',
        pointBackgroundColor: '#00F0FF',
        pointBorderColor: '#fff',
        borderWidth: 2
      },
      {
        label: 'SEE Exam Score (%)',
        data: subjects.map(sub => {
          const m = student.marks?.[sub.code];
          return m ? (m.see ?? 0) : 0;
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

  // Bar Chart Data: IA vs SEE comparison
  const comparisonBarData = {
    labels: subjects.map(s => s.code),
    datasets: [
      {
        label: 'IA Final Total (50)',
        data: subjects.map(s => {
          const m = student.marks?.[s.code];
          return m ? (m.internalTotal ?? Math.round(((m.cie1 || 0) + (m.cie2 || 0)) / 2)) : 0;
        }),
        backgroundColor: 'rgba(0, 240, 255, 0.85)',
        borderRadius: 6
      },
      {
        label: 'SEE (Normalized to 50)',
        data: subjects.map(s => {
          const m = student.marks?.[s.code];
          return m ? Math.round((m.see || 0) * 0.5) : 0;
        }),
        backgroundColor: 'rgba(0, 255, 157, 0.85)',
        borderRadius: 6
      }
    ]
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      
      {/* ======================================================== */}
      {/* PERSONALIZED STUDENT HEADER CARD                         */}
      {/* ======================================================== */}
      <div className="relative p-6 sm:p-8 rounded-3xl bg-[#0B1026] border border-[#00F0FF]/30 shadow-[0_0_35px_rgba(0,240,255,0.12)] overflow-hidden">
        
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
                <span className="px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-[#00FF9D]/15 text-[#00FF9D] border border-[#00FF9D]/30">
                  SDMIT Student Portal
                </span>
                <span className="text-xs text-slate-400 font-semibold">
                  {student.department} • Semester {student.semester} (Sec {student.section})
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                {student.name}
              </h1>

              <p className="text-xs text-slate-300 font-mono flex flex-wrap items-center justify-center sm:justify-start gap-3">
                <span className="flex items-center gap-1 text-[#00F0FF]">
                  <Mail className="w-3.5 h-3.5" /> {student.email}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1 text-slate-400">
                  <Phone className="w-3.5 h-3.5" /> {student.phone}
                </span>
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
                <div className="text-[10px] text-slate-500 font-semibold">Scale: 10.0 ({totalCredits} Credits)</div>
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Cumulative CGPA</div>
                <div className="text-xl font-bold font-mono text-[#00F0FF]">{student.cgpa}</div>
                <div className="text-[10px] text-slate-400 font-mono">Eq: {equivalentPct}%</div>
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

            {/* Actions: ONLY show student switcher when Admin is explicitly inspecting Student View */}
            <div className="w-full sm:w-auto flex flex-col items-center gap-2">
              {isAdminInspecting && (
                <>
                  <label className="text-[10px] uppercase font-bold text-slate-400">Admin Preview Switch</label>
                  <select
                    value={activeStudentUSN}
                    onChange={(e) => setActiveStudentUSN(e.target.value)}
                    className="px-3 py-1.5 rounded-xl bg-[#111836] border border-[#1A234A] text-xs font-semibold text-white focus:outline-none focus:border-[#00F0FF]"
                  >
                    {students.map(s => (
                      <option key={s.usn} value={s.usn}>
                        {s.usn} — {s.name} ({s.overallAttendance}%)
                      </option>
                    ))}
                  </select>
                </>
              )}

              <button
                onClick={() => setIsReportModalOpen(true)}
                className="w-full flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#00F0FF] text-[#050814] shadow-neon-cyan hover:bg-[#3af4ff] transition-all"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>My Transcript PDF</span>
              </button>

              {isAdminInspecting && (
                <div className="w-full grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={openEditProfileModal}
                    className="flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-bold bg-[#00FF9D]/15 text-[#00FF9D] border border-[#00FF9D]/40 hover:bg-[#00FF9D]/30 transition-all"
                  >
                    <Edit2 className="w-3 h-3" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAlertModalOpen(true)}
                    className="flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-bold bg-[#B026FF]/15 text-[#d99bff] border border-[#B026FF]/40 hover:bg-[#B026FF]/30 transition-all"
                  >
                    <Send className="w-3 h-3" /> Alert
                  </button>
                  <button
                    type="button"
                    onClick={handleSendRecoveryPlan}
                    className="flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-bold bg-[#FFB800]/15 text-[#FFB800] border border-[#FFB800]/40 hover:bg-[#FFB800]/30 transition-all"
                  >
                    <Sparkles className="w-3 h-3" /> AI Plan
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Permanently delete student ${student.name} (${student.usn})?`)) {
                        deleteStudent(student.usn);
                      }
                    }}
                    className="flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-bold bg-[#FF0055]/15 text-[#FF8A9E] border border-[#FF0055]/40 hover:bg-[#FF0055]/30 transition-all"
                  >
                    <Trash2 className="w-3 h-3" /> Delete
                  </button>
                </div>
              )}
            </div>

          </div>

        </div>

        {/* Skills Tag Cloud */}
        <div className="mt-6 pt-4 border-t border-[#1A234A] flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold text-slate-400 mr-1 flex items-center gap-1">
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

          {/* Quick Jump Pills */}
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
            <a href="#attendance-section" className="px-2.5 py-1 rounded-lg bg-[#111836] text-[#00F0FF] border border-[#00F0FF]/30 hover:border-[#00F0FF] transition-colors">
              Attendance Log
            </a>
            <a href="#academic-marks-section" className="px-2.5 py-1 rounded-lg bg-[#111836] text-[#B026FF] border border-[#B026FF]/30 hover:border-[#B026FF] transition-colors">
              Tests &amp; IA Marks
            </a>
            <a href="#activities-section" className="px-2.5 py-1 rounded-lg bg-[#111836] text-[#00FF9D] border border-[#00FF9D]/30 hover:border-[#00FF9D] transition-colors">
              My Activities
            </a>
          </div>
        </div>

      </div>

      {adminToast && (
        <div className="p-3 rounded-2xl bg-[#00FF9D]/15 border border-[#00FF9D]/50 text-[#00FF9D] text-xs font-bold flex items-center gap-2 animate-fadeIn">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>{adminToast}</span>
        </div>
      )}

      {/* Embedded AI Performance Coach & Risk Radar Card */}
      <StudentAiCoachCard student={student} />

      {/* ======================================================== */}
      {/* AUTOMATED ATTENDANCE SHORTAGE ALERT BANNER               */}
      {/* ======================================================== */}
      {student.totalClasses > 0 && student.overallAttendance < 75 ? (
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
                As per Autonomous Academic Regulations, your current cumulative attendance is below the mandatory 75% cutoff. You must maintain continuous attendance to regain examination eligibility.
              </p>
              <div className="mt-2.5 inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[#050814]/80 border border-[#FF0055]/40 text-xs font-bold text-white">
                <Flame className="w-4 h-4 text-[#FF0055]" />
                Action Required: Attend the next <span className="text-[#FF0055] underline font-mono text-sm">{shortageClassesNeeded} consecutive classes</span> without absenting to reach 75%.
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-[#FF0055]/20 text-[#FF0055] border border-[#FF0055]/40">
                  <Mail className="w-3 h-3 text-[#FF0055]" />
                  <span>Shortage Alert Active on Gmail: <strong className="text-white font-mono">{student.email}</strong></span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-[#00FF9D]/15 text-[#00FF9D] border border-[#00FF9D]/40">
                  <Phone className="w-3 h-3 text-[#00FF9D]" />
                  <span>SMS Active on Phone: <strong className="text-white font-mono">{student.phone}</strong></span>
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
                You are eligible for examinations ({attendedClasses}/{totalClasses} attended), but close to the 75% threshold. Ensure regular attendance in upcoming sessions.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-2xl bg-[#00FF9D]/10 border border-[#00FF9D]/40 shadow-neon-emerald flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-[#00FF9D]/20 text-[#00FF9D]">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-bold text-white">Full Examination Eligibility Confirmed ({attendedClasses}/{totalClasses} Sessions)</span>
              <p className="text-[11px] text-slate-300">
                Your cumulative attendance of <span className="font-mono font-bold text-[#00FF9D]">{student.overallAttendance}%</span> fulfills all autonomous examination norms.
              </p>
            </div>
          </div>
          <span className="text-xs font-bold font-mono px-3 py-1 rounded-full bg-[#00FF9D]/20 text-[#00FF9D] border border-[#00FF9D]/30 w-fit">
            Good Standing
          </span>
        </div>
      )}

      {/* ======================================================== */}
      {/* ALL ATTENDANCE DETAILS (QUOTAS + SESSION LOG)            */}
      {/* ======================================================== */}
      <div id="attendance-section" className="p-6 rounded-3xl bg-[#0B1026] border border-[#1A234A] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[#00F0FF]" />
              Complete Attendance Details — {student.name}
            </h3>
            <p className="text-xs text-slate-400">
              Subject-wise attendance totals, safe absence buffers, and date-by-date session history
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs font-mono">
            <span className="px-2.5 py-1 rounded-lg bg-[#00FF9D]/10 text-[#00FF9D] border border-[#00FF9D]/30 font-bold">
              Present: {attendedClasses}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[#FF0055]/10 text-[#FF0055] border border-[#FF0055]/30 font-bold">
              Absent: {absentClasses}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[#111836] text-slate-300 border border-[#1A234A]">
              Total: {totalClasses}
            </span>
          </div>
        </div>

        {/* Subject-wise Attendance Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {subjects.map((sub) => {
            const att = student.attendance?.[sub.code] || { attended: 0, total: 0, percentage: 0 };
            const absentSub = Math.max(0, att.total - att.attended);
            const isCritical = att.total > 0 && att.percentage < 75;
            const isWarning = att.total > 0 && att.percentage >= 75 && att.percentage < 85;
            const needed = isCritical ? Math.max(1, Math.ceil((0.75 * att.total - att.attended) / 0.25)) : 0;
            const buffer = !isCritical ? Math.max(0, Math.floor((att.attended - 0.75 * att.total) / 0.75)) : 0;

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
                <div className="space-y-1.5">
                  <div className="h-2 w-full bg-[#050814] rounded-full overflow-hidden p-0.5">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${progressColor} ${glowClass}`}
                      style={{ width: `${Math.min(100, att.percentage)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                    <span>Attended: <strong className="text-white">{att.attended}/{att.total}</strong></span>
                    <span>Absent: <strong className={absentSub > 0 ? 'text-[#FF0055]' : 'text-[#00FF9D]'}>{absentSub}</strong></span>
                  </div>
                  <div className="text-[10px] font-mono pt-0.5">
                    {isCritical ? (
                      <span className="text-[#FF0055] font-bold">Need {needed} consecutive classes for 75%</span>
                    ) : (
                      <span className="text-[#00FF9D]">Safe Absence Buffer: {buffer} class(es)</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Date-by-Date Session Attendance History */}
        <div className="pt-4 border-t border-[#1A234A] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#00F0FF]" />
              Session-by-Session Attendance Register ({filteredAttendanceLog.length} Entries)
            </h4>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                value={attSubjectFilter}
                onChange={(e) => setAttSubjectFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-[#111836] border border-[#1A234A] text-xs text-white focus:outline-none focus:border-[#00F0FF]"
              >
                <option value="ALL">All Subjects</option>
                {subjects.map(s => (
                  <option key={s.code} value={s.code}>{s.code} — {s.name}</option>
                ))}
              </select>

              <select
                value={attStatusFilter}
                onChange={(e) => setAttStatusFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-[#111836] border border-[#1A234A] text-xs text-white focus:outline-none focus:border-[#00F0FF]"
              >
                <option value="ALL">All Statuses</option>
                <option value="PRESENT">Present Only</option>
                <option value="ABSENT">Absent Only</option>
              </select>

              {isAdminInspecting && (
                <button
                  type="button"
                  onClick={() => {
                    setAddAttForm({
                      subjectCode: subjects[0]?.code || 'BCS501',
                      date: new Date().toISOString().split('T')[0],
                      session: 'Morning',
                      status: 'PRESENT'
                    });
                    setIsAddAttOpen(true);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-[11px] font-bold bg-[#00FF9D] text-[#050814] hover:bg-[#31ffb0] transition-all"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Attendance
                </button>
              )}
            </div>
          </div>

          <div className="max-h-72 overflow-y-auto rounded-xl border border-[#1A234A]">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 bg-[#111836] border-b border-[#1A234A] text-slate-300 font-semibold z-10">
                <tr>
                  <th className="py-2.5 px-4">Date</th>
                  <th className="py-2.5 px-4">Subject</th>
                  <th className="py-2.5 px-4 hidden sm:table-cell">Session Slot</th>
                  <th className="py-2.5 px-4 hidden md:table-cell">Instructor</th>
                  <th className="py-2.5 px-4 text-center">Status</th>
                  {isAdminInspecting && <th className="py-2.5 px-4 text-center">Admin Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A234A]">
                {filteredAttendanceLog.length === 0 ? (
                  <tr>
                    <td colSpan={isAdminInspecting ? 6 : 5} className="py-6 text-center text-slate-400">
                      No matching attendance sessions recorded.
                    </td>
                  </tr>
                ) : (
                  filteredAttendanceLog.map((rec, idx) => (
                    <tr key={rec.id || idx} className="hover:bg-[#111836]/50 transition-colors">
                      <td className="py-2.5 px-4 font-mono text-slate-300">{rec.date}</td>
                      <td className="py-2.5 px-4">
                        <span className="font-mono font-bold text-[#00F0FF] mr-2">{rec.subjectCode}</span>
                        <span className="text-white">{rec.subjectName}</span>
                      </td>
                      <td className="py-2.5 px-4 text-slate-400 font-mono hidden sm:table-cell">{rec.session}</td>
                      <td className="py-2.5 px-4 text-slate-400 hidden md:table-cell">{rec.faculty}</td>
                      <td className="py-2.5 px-4 text-center">
                        {rec.status === 'PRESENT' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#00FF9D]/15 text-[#00FF9D] border border-[#00FF9D]/30">
                            <CheckCircle className="w-3 h-3" /> PRESENT
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FF0055]/15 text-[#FF0055] border border-[#FF0055]/30">
                            <XCircle className="w-3 h-3" /> ABSENT
                          </span>
                        )}
                      </td>
                      {isAdminInspecting && (
                        <td className="py-2.5 px-4 text-center">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => updateAttendanceRecord(rec.id, { status: rec.status === 'PRESENT' ? 'ABSENT' : 'PRESENT' })}
                              className="px-2 py-1 rounded-lg text-[10px] font-bold bg-[#00F0FF]/15 text-[#00F0FF] border border-[#00F0FF]/30 hover:bg-[#00F0FF]/30 transition-colors"
                              title="Toggle Present/Absent"
                            >
                              <RefreshCw className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`Delete this ${rec.subjectCode} attendance record (${rec.date})?`)) {
                                  deleteAttendanceRecord(rec.id);
                                }
                              }}
                              className="px-2 py-1 rounded-lg text-[10px] font-bold bg-[#FF0055]/15 text-[#FF8A9E] border border-[#FF0055]/30 hover:bg-[#FF0055]/30 transition-colors"
                              title="Delete Record"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* EACH TEST, ASSIGNMENT & INTERNAL ASSESSMENT (IA) MARKS   */}
      {/* WITH SGPA & CGPA                                         */}
      {/* ======================================================== */}
      <div id="academic-marks-section" className="p-6 rounded-3xl bg-[#0B1026] border border-[#1A234A] space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-[#B026FF]" />
              Unit Tests, Assignments &amp; Internal Assessment (IA-1, IA-2, IA-3) Marks
            </h3>
            <p className="text-xs text-slate-400">
              Complete assessment scores across all subjects for {student.name} ({student.usn})
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-[#00FF9D]/15 text-[#00FF9D] border border-[#00FF9D]/30">
              SGPA: {student.sgpa} / 10
            </span>
            <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-[#00F0FF]/15 text-[#00F0FF] border border-[#00F0FF]/30">
              CGPA: {student.cgpa} / 10
            </span>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#1A234A]">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#111836] border-b border-[#1A234A] text-slate-300 font-semibold">
                <th className="py-3 px-3">Code</th>
                <th className="py-3 px-3 min-w-[170px]">Course Title</th>
                <th className="py-3 px-2 text-center">Cr</th>
                <th className="py-3 px-2 text-center">Att %</th>
                <th className="py-3 px-2 text-center">1st Assign (25)</th>
                <th className="py-3 px-2 text-center">1st IA (25)</th>
                <th className="py-3 px-2 text-center">2nd Assign (25)</th>
                <th className="py-3 px-2 text-center">2nd IA (25)</th>
                <th className="py-3 px-2 text-center">Lab (50)</th>
                <th className="py-3 px-2 text-center">Assign Sum (50)</th>
                <th className="py-3 px-2 text-center">IA Sum (50)</th>
                <th className="py-3 px-2 text-center">Avg Sums (50)</th>
                <th className="py-3 px-2 text-center">Total Internal (50)</th>
                <th className="py-3 px-2 text-center">Exam Eligibility</th>
                <th className="py-3 px-2 text-center">SEE (100)</th>
                <th className="py-3 px-2 text-center">Total (100)</th>
                <th className="py-3 px-3 text-center">Grade</th>
                <th className="py-3 px-2 text-center">GP</th>
                {isAdminInspecting && <th className="py-3 px-2 text-center">Admin</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A234A]">
              {subjects.map((sub) => {
                const rawM = student.marks?.[sub.code] || {};
                const subAttObj = student.attendance?.[sub.code] || { attended: 0, total: 0, percentage: 0 };
                const subAttPct = subAttObj.total > 0 ? subAttObj.percentage : 0;
                const evaluated = evaluateSubjectMarks({
                  assignTest1: rawM.assignTest1 ?? rawM.unitTest1 ?? 0,
                  ia1: rawM.ia1 ?? (rawM.cie1 ? Number((rawM.cie1 / 2).toFixed(1)) : 0),
                  assignTest2: rawM.assignTest2 ?? rawM.unitTest2 ?? 0,
                  ia2: rawM.ia2 ?? (rawM.cie2 ? Number((rawM.cie2 / 2).toFixed(1)) : 0),
                  labMarks: rawM.labMarks ?? 0,
                  see: rawM.see ?? 0,
                  hasLab: Boolean(rawM.hasLab ?? sub.hasLab),
                  attendancePercentage: subAttPct,
                  attendanceTotal: subAttObj.total
                });

                return (
                  <tr key={sub.code} className="hover:bg-[#111836]/40 transition-colors">
                    <td className="py-3 px-3 font-mono font-bold text-[#00F0FF]">{sub.code}</td>
                    <td className="py-3 px-3 text-white font-medium">{sub.name}</td>
                    <td className="py-3 px-2 text-center font-mono text-slate-400">{sub.credits}</td>
                    <td className={`py-3 px-2 text-center font-mono font-bold ${subAttPct < 75 ? 'text-[#FF0055]' : 'text-[#00FF9D]'}`}>
                      {subAttPct}%
                    </td>
                    <td className={`py-3 px-2 text-center font-mono ${evaluated.assignTest1 < 10 ? 'text-[#FF0055] font-bold' : 'text-slate-200'}`}>
                      {evaluated.assignTest1}
                    </td>
                    <td className={`py-3 px-2 text-center font-mono ${evaluated.ia1 < 10 ? 'text-[#FF0055] font-bold' : 'text-slate-200'}`}>
                      {evaluated.ia1}
                    </td>
                    <td className={`py-3 px-2 text-center font-mono ${evaluated.assignTest2 < 10 ? 'text-[#FF0055] font-bold' : 'text-slate-200'}`}>
                      {evaluated.assignTest2}
                    </td>
                    <td className={`py-3 px-2 text-center font-mono ${evaluated.ia2 < 10 ? 'text-[#FF0055] font-bold' : 'text-slate-200'}`}>
                      {evaluated.ia2}
                    </td>
                    <td className="py-3 px-2 text-center font-mono text-[#00FF9D]">
                      {evaluated.hasLab ? evaluated.labMarks : '—'}
                    </td>
                    <td className={`py-3 px-2 text-center font-mono font-bold ${!evaluated.isAssignAvgMet ? 'text-[#FF0055]' : 'text-slate-200'}`}>
                      {evaluated.assignSum}
                      <span className="block text-[9px] text-slate-400 font-normal">avg {evaluated.assignAvg}/25</span>
                    </td>
                    <td className={`py-3 px-2 text-center font-mono font-bold ${!evaluated.isIaAvgMet ? 'text-[#FF0055]' : 'text-slate-200'}`}>
                      {evaluated.iaSum}
                      <span className="block text-[9px] text-slate-400 font-normal">avg {evaluated.iaAvg}/25</span>
                    </td>
                    <td className={`py-3 px-2 text-center font-mono font-bold ${!evaluated.isBothAvgMet ? 'text-[#FF0055]' : 'text-[#00FF9D]'}`}>
                      {evaluated.bothAvg}
                    </td>
                    <td className="py-3 px-2 text-center font-mono font-black text-[#00F0FF]">
                      {evaluated.internalTotal}
                    </td>
                    <td className="py-3 px-2 text-center">
                      {!evaluated.isAttendanceEligible ? (
                        <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FF0055]/15 text-[#FF0055] border border-[#FF0055]/40">
                          Barred (&lt;75% Att)
                        </span>
                      ) : !evaluated.isEligible ? (
                        <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FFB800]/15 text-[#FFB800] border border-[#FFB800]/40">
                          Ineligible (&lt;20/50 or &lt;10/25)
                        </span>
                      ) : (
                        <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#00FF9D]/15 text-[#00FF9D] border border-[#00FF9D]/30">
                          Eligible
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-2 text-center font-mono text-slate-200">{evaluated.see}</td>
                    <td className="py-3 px-2 text-center font-mono font-black text-white text-sm">{evaluated.total}</td>
                    <td className="py-3 px-3 text-center font-bold">
                      <span className={`px-2 py-0.5 rounded text-xs font-mono ${
                        evaluated.grade === 'O' || evaluated.grade === 'A+'
                          ? 'bg-[#00FF9D]/15 text-[#00FF9D] border border-[#00FF9D]/30'
                          : evaluated.grade === 'A' || evaluated.grade === 'B+'
                          ? 'bg-[#00F0FF]/15 text-[#00F0FF] border border-[#00F0FF]/30'
                          : 'bg-[#FFB800]/15 text-[#FFB800] border border-[#FFB800]/30'
                      }`}>
                        {evaluated.grade}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-center font-mono font-bold text-[#00FF9D]">
                      {evaluated.gradePoint}
                    </td>
                    {isAdminInspecting && (
                      <td className="py-3 px-2 text-center">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditMarksModal(sub, evaluated)}
                            className="p-1.5 rounded-lg bg-[#00F0FF]/15 text-[#00F0FF] border border-[#00F0FF]/30 hover:bg-[#00F0FF]/30 transition-colors"
                            title={`Edit ${sub.code} marks`}
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Clear all ${sub.code} marks for ${student.name}?`)) {
                                deleteMarkRecord(student.usn, sub.code);
                              }
                            }}
                            className="p-1.5 rounded-lg bg-[#FF0055]/15 text-[#FF8A9E] border border-[#FF0055]/30 hover:bg-[#FF0055]/30 transition-colors"
                            title={`Clear ${sub.code} marks`}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* SGPA & CGPA Scorecard Summary Footer */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
          <div className="p-4 rounded-2xl bg-[#111836] border border-[#00FF9D]/30">
            <div className="text-[10px] uppercase font-bold text-slate-400">Semester SGPA</div>
            <div className="text-2xl font-black font-mono text-[#00FF9D] mt-1">{student.sgpa} / 10.0</div>
          </div>
          <div className="p-4 rounded-2xl bg-[#111836] border border-[#00F0FF]/30">
            <div className="text-[10px] uppercase font-bold text-slate-400">Cumulative CGPA</div>
            <div className="text-2xl font-black font-mono text-[#00F0FF] mt-1">{student.cgpa} / 10.0</div>
          </div>
          <div className="p-4 rounded-2xl bg-[#111836] border border-[#B026FF]/30">
            <div className="text-[10px] uppercase font-bold text-slate-400">Equivalent Percentage</div>
            <div className="text-2xl font-black font-mono text-[#B026FF] mt-1">{equivalentPct}%</div>
          </div>
          <div className="p-4 rounded-2xl bg-[#111836] border border-[#1A234A]">
            <div className="text-[10px] uppercase font-bold text-slate-400">Credits Earned</div>
            <div className="text-2xl font-black font-mono text-white mt-1">{totalCredits} Credits</div>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* PERSONALIZED STUDENT ACTIVITIES & ACADEMIC TIMELINE      */}
      {/* ======================================================== */}
      <div id="activities-section" className="p-6 rounded-3xl bg-[#0B1026] border border-[#1A234A] space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#1A234A] pb-4">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              <Activity className="w-5 h-5 text-[#00FF9D]" />
              My Academic &amp; Co-Curricular Activities ({filteredActivities.length})
            </h3>
            <p className="text-xs text-slate-400">
              Verified timeline of tests, assignments, lab submissions, hackathons, and achievements for {student.name}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {['ALL', 'Tests & Assessments', 'Academic & Labs', 'Technical & Events'].map(cat => (
              <button
                key={cat}
                onClick={() => setActivityFilter(cat)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all ${
                  activityFilter === cat
                    ? 'bg-[#00FF9D] text-[#050814] shadow-neon-emerald'
                    : 'bg-[#111836] text-slate-400 hover:text-white border border-[#1A234A]'
                }`}
              >
                {cat === 'ALL' ? 'All Activities' : cat}
              </button>
            ))}
            {isAdminInspecting && (
              <button
                type="button"
                onClick={() => setIsAddActivityOpen(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-[11px] font-bold bg-[#00F0FF] text-[#050814] hover:bg-[#3af4ff] transition-all ml-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Activity
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredActivities.length === 0 ? (
            <div className="md:col-span-2 py-8 text-center text-xs text-slate-400">
              No activities recorded under this category yet.
            </div>
          ) : (
            filteredActivities.map((act) => (
              <div
                key={act.id}
                className="p-4 rounded-2xl bg-[#111836] border border-[#1A234A] hover:border-[#00FF9D]/40 transition-all flex items-start justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#00F0FF]/15 text-[#00F0FF] border border-[#00F0FF]/30">
                      {act.category}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {act.date}
                    </span>
                  </div>
                  <h4 className="text-xs sm:text-sm font-bold text-white">{act.title}</h4>
                  <p className="text-[11px] text-slate-300 leading-relaxed">{act.detail}</p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-[#00FF9D]/15 text-[#00FF9D] border border-[#00FF9D]/30">
                    {act.status}
                  </span>
                  {isAdminInspecting && !String(act.id).startsWith('comment-') && (
                    <button
                      type="button"
                      onClick={() => handleDeleteAdminActivity(act.id)}
                      className="p-1.5 rounded-lg bg-[#FF0055]/15 text-[#FF8A9E] border border-[#FF0055]/30 hover:bg-[#FF0055]/30 transition-colors"
                      title="Delete Activity"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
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
              <p className="text-xs text-slate-400">Internal Assessment vs Semester End Exams</p>
            </div>
            <TrendingUp className="w-5 h-5 text-[#00F0FF]" />
          </div>
          <div className="h-64 relative flex items-center justify-center">
            <Radar data={radarData} options={radarOptions} />
          </div>
        </div>

        {/* Bar Chart: IA vs SEE Score Alignment */}
        <div className="p-6 rounded-3xl bg-[#0B1026] border border-[#1A234A] space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">IA &amp; SEE Comparison</h3>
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

      {/* Printable Master Report Modal strictly scoped to this student */}
      <MasterReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        specificStudent={student}
      />

      {/* Admin Edit Student Profile Modal */}
      {isAdminInspecting && isEditProfileOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-lg bg-[#0B1026] border border-[#00FF9D]/40 rounded-2xl p-6 space-y-4 shadow-2xl text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Admin: Edit Student Profile ({student.usn})</h3>
              <button type="button" onClick={() => setIsEditProfileOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            {profileEditError && (
              <div className="p-2.5 rounded-xl bg-[#FF0055]/15 border border-[#FF0055]/40 text-[#FF8A9E] font-semibold">
                {profileEditError}
              </div>
            )}
            <form onSubmit={handleSaveAdminProfile} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">USN</label>
                  <input type="text" required value={editProfileForm.usn} onChange={(e) => setEditProfileForm({ ...editProfileForm, usn: e.target.value.toUpperCase() })} className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white" />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Name</label>
                  <input type="text" required value={editProfileForm.name} onChange={(e) => setEditProfileForm({ ...editProfileForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Email</label>
                  <input type="email" required value={editProfileForm.email} onChange={(e) => setEditProfileForm({ ...editProfileForm, email: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white" />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Phone</label>
                  <input type="text" value={editProfileForm.phone} onChange={(e) => setEditProfileForm({ ...editProfileForm, phone: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Department</label>
                  <input type="text" value={editProfileForm.department} onChange={(e) => setEditProfileForm({ ...editProfileForm, department: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white" />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Semester</label>
                  <input type="number" min="1" max="8" value={editProfileForm.semester} onChange={(e) => setEditProfileForm({ ...editProfileForm, semester: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white" />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Section</label>
                  <input type="text" value={editProfileForm.section} onChange={(e) => setEditProfileForm({ ...editProfileForm, section: e.target.value.toUpperCase() })} className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white" />
                </div>
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Skills (comma-separated)</label>
                <input type="text" value={editProfileForm.skills} onChange={(e) => setEditProfileForm({ ...editProfileForm, skills: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white" />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Achievements (comma-separated)</label>
                <input type="text" value={editProfileForm.achievements} onChange={(e) => setEditProfileForm({ ...editProfileForm, achievements: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] cursor-pointer">
                  <input type="checkbox" checked={editProfileForm.gmailAlertsEnabled} onChange={(e) => setEditProfileForm({ ...editProfileForm, gmailAlertsEnabled: e.target.checked })} className="accent-[#00FF9D]" />
                  <span className="text-slate-200">Gmail Alerts Active</span>
                </label>
                <input type="text" placeholder="Reset Password (optional)" value={editProfileForm.newPassword} onChange={(e) => setEditProfileForm({ ...editProfileForm, newPassword: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white" />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-[#1A234A]">
                <button type="button" onClick={() => setIsEditProfileOpen(false)} className="px-4 py-2 rounded-xl bg-[#111836] text-slate-300">Cancel</button>
                <button type="submit" className="px-5 py-2 rounded-xl font-bold bg-[#00FF9D] text-[#050814]">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Edit Marks Modal */}
      {isAdminInspecting && editingMarkSub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-md bg-[#0B1026] border border-[#00F0FF]/40 rounded-2xl p-6 space-y-4 shadow-2xl text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Edit Marks: {editingMarkSub.code} ({student.usn})</h3>
              <button type="button" onClick={() => setEditingMarkSub(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveAdminMarks} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">1st Assign Test (0-25)</label>
                  <input type="number" min="0" max="25" step="0.5" value={editMarkForm.assignTest1} onChange={(e) => setEditMarkForm({ ...editMarkForm, assignTest1: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white font-mono" />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">1st IA (0-25)</label>
                  <input type="number" min="0" max="25" step="0.5" value={editMarkForm.ia1} onChange={(e) => setEditMarkForm({ ...editMarkForm, ia1: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white font-mono" />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">2nd Assign Test (0-25)</label>
                  <input type="number" min="0" max="25" step="0.5" value={editMarkForm.assignTest2} onChange={(e) => setEditMarkForm({ ...editMarkForm, assignTest2: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white font-mono" />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">2nd IA (0-25)</label>
                  <input type="number" min="0" max="25" step="0.5" value={editMarkForm.ia2} onChange={(e) => setEditMarkForm({ ...editMarkForm, ia2: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white font-mono" />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Lab Marks (0-50)</label>
                  <input type="number" min="0" max="50" step="0.5" value={editMarkForm.labMarks} onChange={(e) => setEditMarkForm({ ...editMarkForm, labMarks: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white font-mono" />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">SEE Marks (0-100)</label>
                  <input type="number" min="0" max="100" step="1" value={editMarkForm.see} onChange={(e) => setEditMarkForm({ ...editMarkForm, see: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white font-mono" />
                </div>
              </div>
              <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                <input type="checkbox" checked={editMarkForm.hasLab} onChange={(e) => setEditMarkForm({ ...editMarkForm, hasLab: e.target.checked })} className="accent-[#00F0FF]" />
                <span>Include Lab Component (50 marks)</span>
              </label>
              <div className="flex justify-end gap-2 pt-3 border-t border-[#1A234A]">
                <button type="button" onClick={() => setEditingMarkSub(null)} className="px-4 py-2 rounded-xl bg-[#111836] text-slate-300">Cancel</button>
                <button type="submit" className="px-5 py-2 rounded-xl font-bold bg-[#00F0FF] text-[#050814]">Save Marks</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Add Activity Modal */}
      {isAdminInspecting && isAddActivityOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-md bg-[#0B1026] border border-[#00FF9D]/40 rounded-2xl p-6 space-y-4 shadow-2xl text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Add Activity for {student.name}</h3>
              <button type="button" onClick={() => setIsAddActivityOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddAdminActivity} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Category</label>
                  <select value={newActivityForm.category} onChange={(e) => setNewActivityForm({ ...newActivityForm, category: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white">
                    <option value="Academic & Labs">Academic &amp; Labs</option>
                    <option value="Tests & Assessments">Tests &amp; Assessments</option>
                    <option value="Technical & Events">Technical &amp; Events</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Date</label>
                  <input type="date" value={newActivityForm.date} onChange={(e) => setNewActivityForm({ ...newActivityForm, date: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white font-mono" />
                </div>
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Title</label>
                <input type="text" required value={newActivityForm.title} onChange={(e) => setNewActivityForm({ ...newActivityForm, title: e.target.value })} placeholder="e.g. Lab Viva Completed" className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white" />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Details</label>
                <textarea rows={3} required value={newActivityForm.detail} onChange={(e) => setNewActivityForm({ ...newActivityForm, detail: e.target.value })} placeholder="Activity description..." className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white" />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Status</label>
                <input type="text" value={newActivityForm.status} onChange={(e) => setNewActivityForm({ ...newActivityForm, status: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white" />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-[#1A234A]">
                <button type="button" onClick={() => setIsAddActivityOpen(false)} className="px-4 py-2 rounded-xl bg-[#111836] text-slate-300">Cancel</button>
                <button type="submit" className="px-5 py-2 rounded-xl font-bold bg-[#00FF9D] text-[#050814]">Add Activity</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Add Attendance Record Modal */}
      {isAdminInspecting && isAddAttOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-md bg-[#0B1026] border border-[#00FF9D]/40 rounded-2xl p-6 space-y-4 shadow-2xl text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Add Attendance for {student.name}</h3>
              <button type="button" onClick={() => setIsAddAttOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddStudentAttendance} className="space-y-3">
              <div>
                <label className="text-slate-400 block mb-1">Subject</label>
                <select value={addAttForm.subjectCode} onChange={(e) => setAddAttForm({ ...addAttForm, subjectCode: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white">
                  {subjects.map(s => (
                    <option key={s.code} value={s.code}>{s.code} — {s.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Date</label>
                  <input type="date" required value={addAttForm.date} onChange={(e) => setAddAttForm({ ...addAttForm, date: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white font-mono" />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Session</label>
                  <input type="text" value={addAttForm.session} onChange={(e) => setAddAttForm({ ...addAttForm, session: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white" />
                </div>
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Status</label>
                <select value={addAttForm.status} onChange={(e) => setAddAttForm({ ...addAttForm, status: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white">
                  <option value="PRESENT">PRESENT</option>
                  <option value="ABSENT">ABSENT</option>
                  <option value="LATE">LATE</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-[#1A234A]">
                <button type="button" onClick={() => setIsAddAttOpen(false)} className="px-4 py-2 rounded-xl bg-[#111836] text-slate-300">Cancel</button>
                <button type="submit" className="px-5 py-2 rounded-xl font-bold bg-[#00FF9D] text-[#050814]">Add Record</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Direct Alert Modal */}
      {isAdminInspecting && isAlertModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-md bg-[#0B1026] border border-[#B026FF]/40 rounded-2xl p-6 space-y-4 shadow-2xl text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Send Direct Alert to {student.name}</h3>
              <button type="button" onClick={() => setIsAlertModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSendDirectAlert} className="space-y-3">
              <div>
                <label className="text-slate-400 block mb-1">Alert Title</label>
                <input type="text" required value={alertForm.title} onChange={(e) => setAlertForm({ ...alertForm, title: e.target.value })} placeholder="Notice from Admin" className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white" />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Message</label>
                <textarea rows={3} required value={alertForm.message} onChange={(e) => setAlertForm({ ...alertForm, message: e.target.value })} placeholder="Enter message..." className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white" />
              </div>
              <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                <input type="checkbox" checked={alertForm.sendToGmail} onChange={(e) => setAlertForm({ ...alertForm, sendToGmail: e.target.checked })} className="accent-[#B026FF]" />
                <span>Also send to {student.email}</span>
              </label>
              <div className="flex justify-end gap-2 pt-3 border-t border-[#1A234A]">
                <button type="button" onClick={() => setIsAlertModalOpen(false)} className="px-4 py-2 rounded-xl bg-[#111836] text-slate-300">Cancel</button>
                <button type="submit" className="px-5 py-2 rounded-xl font-bold bg-[#B026FF] text-white">Send Alert</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

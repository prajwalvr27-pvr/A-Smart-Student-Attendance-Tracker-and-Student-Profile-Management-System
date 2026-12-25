import React, { useState } from 'react';
import {
  Users,
  GraduationCap,
  Percent,
  AlertOctagon,
  Search,
  Plus,
  Trash2,
  Edit2,
  Download,
  Printer,
  BookOpen,
  Filter,
  CheckCircle,
  XCircle,
  ArrowUpRight,
  TrendingUp,
  FileSpreadsheet,
  Eye,
  RefreshCw,
  ShieldCheck,
  Bell,
  CalendarCheck2,
  Table2,
  KeyRound
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import { MasterReportModal } from '../common/MasterReportModal';
import { TeacherAtRiskDetectorCard } from '../ai/TeacherAtRiskDetectorCard';
import { UserAvatar } from '../common/UserAvatar';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

export const AdminView = () => {
  const navigate = useNavigate();
  const {
    students,
    teachers,
    subjects,
    switchRole,
    setActiveStudentUSN,
    setActiveTeacherId,
    syncAllFromDatabase,
    addStudent,
    deleteStudent,
    updateStudentProfile,
    addTeacher,
    updateTeacher,
    deleteTeacher,
    addSubject,
    updateSubject,
    deleteSubject,
    exportStudentsCSV
  } = useApp();

  const [activeTab, setActiveTab] = useState('students'); // 'students' | 'faculty' | 'subjects'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('ALL');
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [adminToast, setAdminToast] = useState('');
  const [isRunningAction, setIsRunningAction] = useState(false);

  // Modal States
  const [isAddStudentOpen, setIsAddStudentOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [isAddFacultyOpen, setIsAddFacultyOpen] = useState(false);
  const [editingFaculty, setEditingFaculty] = useState(null);
  const [isAddSubjectOpen, setIsAddSubjectOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState(null);

  // Student Form State
  const [studentForm, setStudentForm] = useState({
    usn: '',
    name: '',
    email: '',
    phone: '',
    department: 'ISE',
    semester: 5,
    section: 'A',
    skills: '',
    achievements: '',
    gmailAlertsEnabled: true,
    newPassword: ''
  });

  // Faculty Form State
  const [facultyForm, setFacultyForm] = useState({
    name: '',
    email: '',
    department: 'ISE',
    designation: 'Assistant Professor',
    phone: '',
    subjects: '',
    newPassword: ''
  });

  // Subject Form State
  const [subjectForm, setSubjectForm] = useState({
    code: '',
    name: '',
    credits: 4,
    department: 'ISE',
    semester: 5,
    faculty: '',
    teacherId: ''
  });

  const showToast = (msg) => {
    setAdminToast(msg);
    setTimeout(() => setAdminToast(''), 5000);
  };

  const handleAdminSyncDb = async () => {
    setIsRunningAction(true);
    try {
      await syncAllFromDatabase();
      showToast('✓ Synced all Students, Faculty, Courses & Reminders from live SQLite database.');
    } finally {
      setIsRunningAction(false);
    }
  };

  const handleAdminScanShortages = async () => {
    setIsRunningAction(true);
    try {
      const res = await api.scanSubjectShortages();
      showToast(res?.message || '✓ Shortage scan completed across all subjects.');
    } catch (err) {
      showToast(`⚠️ Shortage scan error: ${err?.message || 'Backend error'}`);
    } finally {
      setIsRunningAction(false);
    }
  };

  const handleAdminAiNotify = async () => {
    setIsRunningAction(true);
    try {
      const res = await api.autoNotifyShortageAndMarks({});
      showToast(res?.message || '✓ AI Recovery Plans dispatched.');
    } catch (err) {
      showToast(`⚠️ AI Auto-Notify error: ${err?.message || 'Backend error'}`);
    } finally {
      setIsRunningAction(false);
    }
  };

  // KPI Calculations (strictly live database metrics)
  const totalStudents = students.length;
  const totalFaculty = teachers.length;
  const studentsWithAtt = students.filter(s => (s.totalClasses || 0) > 0);
  const avgAttendance = studentsWithAtt.length > 0
    ? (studentsWithAtt.reduce((acc, s) => acc + s.overallAttendance, 0) / studentsWithAtt.length).toFixed(1)
    : '0.0';
  const criticalShortageCount = students.filter(s => (s.totalClasses || 0) > 0 && s.overallAttendance < 75).length;

  // Filtered Students
  const filteredStudents = students.filter(s => {
    const matchesSearch =
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.usn.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDept = selectedDept === 'ALL' || s.department === selectedDept;
    return matchesSearch && matchesDept;
  });

  // Handle Student Form Submit
  const handleStudentSubmit = async (e) => {
    e.preventDefault();
    if (editingStudent) {
      await updateStudentProfile(editingStudent.usn, {
        usn: studentForm.usn,
        name: studentForm.name,
        email: studentForm.email,
        phone: studentForm.phone,
        department: studentForm.department,
        semester: Number(studentForm.semester),
        section: studentForm.section,
        skills: typeof studentForm.skills === 'string' ? studentForm.skills.split(',').map(s => s.trim()).filter(Boolean) : studentForm.skills,
        achievements: typeof studentForm.achievements === 'string' ? studentForm.achievements.split(',').map(s => s.trim()).filter(Boolean) : studentForm.achievements,
        gmailAlertsEnabled: Boolean(studentForm.gmailAlertsEnabled),
        ...(studentForm.newPassword?.trim() ? { newPassword: studentForm.newPassword.trim() } : {})
      });
      showToast(`✓ Updated student ${studentForm.name} (${studentForm.usn}).`);
      setEditingStudent(null);
      setIsAddStudentOpen(false);
    } else {
      await addStudent({
        usn: studentForm.usn,
        name: studentForm.name,
        email: studentForm.email,
        phone: studentForm.phone,
        department: studentForm.department,
        semester: Number(studentForm.semester),
        section: studentForm.section,
        skills: studentForm.skills ? studentForm.skills.split(',').map(s => s.trim()).filter(Boolean) : [],
        achievements: studentForm.achievements ? studentForm.achievements.split(',').map(s => s.trim()).filter(Boolean) : []
      });
      showToast(`✓ Enrolled student ${studentForm.name} (${studentForm.usn}).`);
      setIsAddStudentOpen(false);
    }

    setStudentForm({
      usn: '',
      name: '',
      email: '',
      phone: '',
      department: 'ISE',
      semester: 5,
      section: 'A',
      skills: '',
      achievements: '',
      gmailAlertsEnabled: true,
      newPassword: ''
    });
  };

  const handleEditClick = (student) => {
    setEditingStudent(student);
    setStudentForm({
      usn: student.usn,
      name: student.name,
      email: student.email,
      phone: student.phone || '',
      department: student.department || 'ISE',
      semester: student.semester || 5,
      section: student.section || 'A',
      skills: Array.isArray(student.skills) ? student.skills.join(', ') : '',
      achievements: Array.isArray(student.achievements) ? student.achievements.join(', ') : '',
      gmailAlertsEnabled: student.gmailAlertsEnabled !== false,
      newPassword: ''
    });
    setIsAddStudentOpen(true);
  };

  const handleEditFacultyClick = (fac) => {
    setEditingFaculty(fac);
    setFacultyForm({
      name: fac.name || '',
      email: fac.email || '',
      department: fac.department || 'ISE',
      designation: fac.designation || 'Assistant Professor',
      phone: fac.phone || '',
      subjects: Array.isArray(fac.subjects) ? fac.subjects.join(', ') : '',
      newPassword: ''
    });
    setIsAddFacultyOpen(true);
  };

  // Handle Faculty Submit (Create or Update)
  const handleFacultySubmit = async (e) => {
    e.preventDefault();
    const payload = {
      name: facultyForm.name,
      email: facultyForm.email,
      department: facultyForm.department,
      designation: facultyForm.designation,
      phone: facultyForm.phone,
      subjects: facultyForm.subjects ? facultyForm.subjects.split(',').map(s => s.trim().toUpperCase()).filter(Boolean) : [],
      ...(facultyForm.newPassword?.trim() ? { newPassword: facultyForm.newPassword.trim() } : {})
    };
    try {
      if (editingFaculty) {
        await updateTeacher(editingFaculty.id, payload);
        showToast(`✓ Updated faculty ${facultyForm.name}.`);
      } else {
        await addTeacher(payload);
        showToast(`✓ Appointed faculty ${facultyForm.name}.`);
      }
      setIsAddFacultyOpen(false);
      setEditingFaculty(null);
      setFacultyForm({
        name: '',
        email: '',
        department: 'ISE',
        designation: 'Assistant Professor',
        phone: '',
        subjects: '',
        newPassword: ''
      });
    } catch (err) {
      showToast(`⚠️ Faculty save failed: ${err?.message || 'Database error'}`);
    }
  };

  const handleEditSubjectClick = (sub) => {
    setEditingSubject(sub);
    const matchedTeacher = teachers.find(t => t.name === sub.faculty || t.email === sub.facultyEmail);
    setSubjectForm({
      code: sub.code || '',
      name: sub.name || '',
      credits: sub.credits || 4,
      department: sub.department || 'ISE',
      semester: sub.semester || 5,
      faculty: sub.faculty || '',
      teacherId: matchedTeacher?.id || ''
    });
    setIsAddSubjectOpen(true);
  };

  // Handle Subject Submit (Create or Update)
  const handleSubjectSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      code: subjectForm.code.toUpperCase(),
      name: subjectForm.name,
      credits: Number(subjectForm.credits),
      department: subjectForm.department,
      semester: Number(subjectForm.semester),
      teacherId: subjectForm.teacherId || undefined,
      faculty: subjectForm.faculty || 'Unassigned'
    };
    try {
      if (editingSubject) {
        await updateSubject(editingSubject.code, payload);
        showToast(`✓ Updated course ${payload.code} (${payload.name}).`);
      } else {
        await addSubject(payload);
        showToast(`✓ Created course ${payload.code} (${payload.name}).`);
      }
      setIsAddSubjectOpen(false);
      setEditingSubject(null);
      setSubjectForm({
        code: '',
        name: '',
        credits: 4,
        department: 'ISE',
        semester: 5,
        faculty: '',
        teacherId: ''
      });
    } catch (err) {
      showToast(`⚠️ Course save failed: ${err?.message || 'Database error'}`);
    }
  };

  // Chart Data: Live Per-Subject Cohort Attendance Comparison
  const barPalette = [
    { bg: 'rgba(0, 240, 255, 0.7)', border: '#00F0FF' },
    { bg: 'rgba(176, 38, 255, 0.7)', border: '#B026FF' },
    { bg: 'rgba(0, 255, 157, 0.7)', border: '#00FF9D' },
    { bg: 'rgba(56, 123, 255, 0.7)', border: '#387BFF' },
    { bg: 'rgba(255, 184, 0, 0.7)', border: '#FFB800' }
  ];

  const deptChartData = {
    labels: subjects.map(sub => sub.code),
    datasets: [
      {
        label: 'Live Subject Attendance %',
        data: subjects.map(sub => {
          const totals = students.reduce(
            (acc, s) => {
              const att = s.attendance?.[sub.code];
              if (att && att.total > 0) {
                acc.attended += att.attended || 0;
                acc.total += att.total || 0;
              }
              return acc;
            },
            { attended: 0, total: 0 }
          );
          return totals.total > 0 ? Number(((totals.attended / totals.total) * 100).toFixed(1)) : 0;
        }),
        backgroundColor: subjects.map((_, idx) => barPalette[idx % barPalette.length].bg),
        borderColor: subjects.map((_, idx) => barPalette[idx % barPalette.length].border),
        borderWidth: 1.5,
        borderRadius: 8
      }
    ]
  };

  // Chart Data: Attendance Status Breakdown (strictly guarding 0-session students)
  const pendingCount = students.filter(s => !(s.totalClasses > 0)).length;
  const eligibleCount = students.filter(s => s.totalClasses > 0 && s.overallAttendance >= 85).length;
  const warningCount = students.filter(s => s.totalClasses > 0 && s.overallAttendance >= 75 && s.overallAttendance < 85).length;
  const shortageCount = criticalShortageCount;

  const distributionChartData = {
    labels: ['Eligible (≥85%)', 'Warning (75-85%)', 'Critical Shortage (<75%)', 'No Sessions Yet'],
    datasets: [
      {
        data: [eligibleCount, warningCount, shortageCount, pendingCount],
        backgroundColor: [
          'rgba(0, 255, 157, 0.75)',
          'rgba(255, 184, 0, 0.75)',
          'rgba(255, 0, 85, 0.75)',
          'rgba(100, 116, 139, 0.5)'
        ],
        borderColor: ['#00FF9D', '#FFB800', '#FF0055', '#64748B'],
        borderWidth: 2
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: {
          color: '#94A3B8',
          font: { family: 'Plus Jakarta Sans', size: 11 }
        }
      }
    },
    scales: {
      y: {
        grid: { color: 'rgba(26, 35, 74, 0.6)' },
        ticks: { color: '#94A3B8' },
        min: 60,
        max: 100
      },
      x: {
        grid: { color: 'rgba(26, 35, 74, 0.4)' },
        ticks: { color: '#94A3B8' }
      }
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      
      {/* Page Title & Master Export Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#1A234A]">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-[#00FF9D]/15 text-[#00FF9D] border border-[#00FF9D]/30">
              Admin Governance Center
            </span>
            <span className="text-xs text-slate-400 font-mono">Academic Session 2026</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight mt-1">
            Institutional Control & Oversight Dashboard
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            Full-spectrum management of students, faculty rosters, course curriculums, and audit compliance.
          </p>
        </div>

        {/* Master Export Actions */}
        <div className="flex items-center gap-3">
          <button
            onClick={exportStudentsCSV}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-[#111836] hover:bg-[#1a2450] text-[#00F0FF] border border-[#00F0FF]/30 hover:border-[#00F0FF] shadow-neon-cyan transition-all"
          >
            <Download className="w-4 h-4" />
            <span>Master CSV</span>
          </button>

          <button
            onClick={() => setIsReportModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-[#00FF9D] hover:bg-[#20ffac] text-[#050814] shadow-neon-emerald transition-all"
          >
            <Printer className="w-4 h-4" />
            <span>Audit Dossier (PDF)</span>
          </button>
        </div>
      </div>

      {/* Full Admin Superuser Action Center */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-[#0B1026] via-[#111836] to-[#0B1026] border border-[#00FF9D]/40 shadow-[0_0_25px_rgba(0,255,157,0.12)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#00FF9D]/15 text-[#00FF9D] border border-[#00FF9D]/30">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-white uppercase tracking-wider font-mono">
                Admin Superuser Command Center — Full Permissions Enabled
              </h3>
              <p className="text-[11px] text-slate-400">
                Modify data, update &amp; delete records, manage Teacher &amp; Student sections, classrooms, marks, attendance, and global alerts.
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full text-[10px] font-black font-mono bg-[#00FF9D] text-[#050814] w-fit">
            ALL ACCESS ENABLED
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
          <button
            type="button"
            onClick={() => switchRole('teacher')}
            className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl font-bold bg-[#B026FF]/15 hover:bg-[#B026FF]/30 text-[#d99bff] border border-[#B026FF]/40 transition-all"
          >
            <CalendarCheck2 className="w-4 h-4" />
            <span>Modify Teacher Section</span>
          </button>
          <button
            type="button"
            onClick={() => switchRole('student')}
            className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl font-bold bg-[#00F0FF]/15 hover:bg-[#00F0FF]/30 text-[#00F0FF] border border-[#00F0FF]/40 transition-all"
          >
            <Users className="w-4 h-4" />
            <span>Modify Student Section</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/classroom')}
            className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl font-bold bg-[#111836] hover:bg-[#1a2450] text-white border border-[#1A234A] hover:border-[#B026FF]/50 transition-all"
          >
            <BookOpen className="w-4 h-4 text-[#B026FF]" />
            <span>Manage Classrooms</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/reminders')}
            className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl font-bold bg-[#111836] hover:bg-[#1a2450] text-white border border-[#1A234A] hover:border-[#FFB800]/50 transition-all"
          >
            <Bell className="w-4 h-4 text-[#FFB800]" />
            <span>Manage Alerts</span>
          </button>
          <button
            type="button"
            disabled={isRunningAction}
            onClick={handleAdminScanShortages}
            className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl font-bold bg-[#FF0055]/15 hover:bg-[#FF0055]/30 text-[#FF8A9E] border border-[#FF0055]/40 transition-all disabled:opacity-50"
          >
            <AlertOctagon className="w-4 h-4" />
            <span>Scan &lt;75% Alerts</span>
          </button>
          <button
            type="button"
            disabled={isRunningAction}
            onClick={handleAdminSyncDb}
            className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl font-bold bg-[#00FF9D]/15 hover:bg-[#00FF9D]/30 text-[#00FF9D] border border-[#00FF9D]/40 transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isRunningAction ? 'animate-spin' : ''}`} />
            <span>Sync Live DB</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            disabled={isRunningAction}
            onClick={handleAdminAiNotify}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold bg-[#00F0FF] text-[#050814] hover:bg-[#3af4ff] transition-all disabled:opacity-50"
          >
            <Table2 className="w-3.5 h-3.5" />
            <span>AI Auto-Mail Low Marks &amp; Shortage Students</span>
          </button>
        </div>

        {adminToast && (
          <div className="p-3 rounded-xl bg-[#00FF9D]/15 border border-[#00FF9D]/40 text-[#00FF9D] text-xs font-bold animate-fadeIn">
            {adminToast}
          </div>
        )}
      </div>

      {/* 4 Neon KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        
        {/* Card 1: Total Students */}
        <div className="relative p-5 rounded-2xl bg-[#0B1026] border border-[#00F0FF]/30 shadow-[0_0_20px_rgba(0,240,255,0.1)] hover:border-[#00F0FF] transition-all group overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Enrolled</span>
            <div className="p-2.5 rounded-xl bg-[#00F0FF]/10 text-[#00F0FF] border border-[#00F0FF]/20 group-hover:scale-110 transition-transform">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-black font-mono text-white tracking-tight">{totalStudents}</span>
            <span className="text-xs text-[#00F0FF] font-semibold flex items-center">
              Active Cohort <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="mt-2 text-[11px] text-slate-400">
            Across {subjects.length} Sem 5 ISE Courses
          </div>
          <div className="absolute -bottom-8 -right-8 w-24 h-24 rounded-full bg-[#00F0FF]/10 blur-xl" />
        </div>

        {/* Card 2: Total Faculty */}
        <div className="relative p-5 rounded-2xl bg-[#0B1026] border border-[#B026FF]/30 shadow-[0_0_20px_rgba(176,38,255,0.1)] hover:border-[#B026FF] transition-all group overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Faculty Mentors</span>
            <div className="p-2.5 rounded-xl bg-[#B026FF]/10 text-[#B026FF] border border-[#B026FF]/20 group-hover:scale-110 transition-transform">
              <GraduationCap className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-black font-mono text-white tracking-tight">{totalFaculty}</span>
            <span className="text-xs text-[#B026FF] font-semibold">
              Dept of ISE
            </span>
          </div>
          <div className="mt-2 text-[11px] text-slate-400">
            Assigned across Sem 5 ISE courses
          </div>
          <div className="absolute -bottom-8 -right-8 w-24 h-24 rounded-full bg-[#B026FF]/10 blur-xl" />
        </div>

        {/* Card 3: Institutional Attendance % */}
        <div className="relative p-5 rounded-2xl bg-[#0B1026] border border-[#00FF9D]/30 shadow-[0_0_20px_rgba(0,255,157,0.1)] hover:border-[#00FF9D] transition-all group overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Mean Attendance</span>
            <div className="p-2.5 rounded-xl bg-[#00FF9D]/10 text-[#00FF9D] border border-[#00FF9D]/20 group-hover:scale-110 transition-transform">
              <Percent className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-black font-mono text-[#00FF9D] tracking-tight">{avgAttendance}%</span>
            <span className="text-xs text-[#00FF9D] font-semibold flex items-center gap-0.5">
              <TrendingUp className="w-3.5 h-3.5" /> {studentsWithAtt.length > 0 ? `${studentsWithAtt.length} Active` : 'No Sessions'}
            </span>
          </div>
          <div className="mt-2 text-[11px] text-slate-400">
            Statutory VTU baseline: 75%
          </div>
          <div className="absolute -bottom-8 -right-8 w-24 h-24 rounded-full bg-[#00FF9D]/10 blur-xl" />
        </div>

        {/* Card 4: Critical Shortage Count */}
        <div className="relative p-5 rounded-2xl bg-[#0B1026] border border-[#FF0055]/30 shadow-[0_0_20px_rgba(255,0,85,0.1)] hover:border-[#FF0055] transition-all group overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Critical Shortages</span>
            <div className="p-2.5 rounded-xl bg-[#FF0055]/10 text-[#FF0055] border border-[#FF0055]/20 group-hover:scale-110 transition-transform">
              <AlertOctagon className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-black font-mono text-[#FF0055] tracking-tight">{criticalShortageCount}</span>
            <span className="text-xs text-[#FF0055] font-semibold animate-pulse">
              &lt; 75% Alert
            </span>
          </div>
          <div className="mt-2 text-[11px] text-slate-400">
            Require automated parent condone warnings
          </div>
          <div className="absolute -bottom-8 -right-8 w-24 h-24 rounded-full bg-[#FF0055]/10 blur-xl" />
        </div>

      </div>

      {/* AI Early-Warning At-Risk Detector Card */}
      <TeacherAtRiskDetectorCard students={students} />

      {/* Analytics Charts Section */}
      <div id="analytics-section" className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Department Bar Chart */}
        <div className="lg:col-span-2 p-6 rounded-2xl bg-[#0B1026] border border-[#1A234A] space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">Department Attendance Comparison</h3>
              <p className="text-xs text-slate-400">Real-time attendance telemetry across undergraduate branches</p>
            </div>
            <span className="text-xs font-mono px-2 py-1 rounded bg-[#111836] text-[#00F0FF] border border-[#1A234A]">
              VTU Norm: 75%
            </span>
          </div>
          <div className="h-64 w-full">
            <Bar data={deptChartData} options={chartOptions} />
          </div>
        </div>

        {/* Status Breakdown Doughnut */}
        <div className="p-6 rounded-2xl bg-[#0B1026] border border-[#1A234A] space-y-4">
          <div>
            <h3 className="text-base font-bold text-white">Attendance Distribution</h3>
            <p className="text-xs text-slate-400">Cohort compliance categorization</p>
          </div>
          <div className="h-56 relative flex items-center justify-center">
            <Doughnut
              data={distributionChartData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: {
                    position: 'bottom',
                    labels: { color: '#94A3B8', boxWidth: 12, font: { size: 10 } }
                  }
                }
              }}
            />
          </div>
          <div className="text-[11px] text-center text-slate-400">
            {eligibleCount} Students Fully Eligible | {shortageCount} Critical Shortage
          </div>
        </div>

      </div>

      {/* Full CRUD Management Directory */}
      <div className="p-6 rounded-2xl bg-[#0B1026] border border-[#1A234A] space-y-6">
        
        {/* Navigation Tabs & Directory Actions */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#1A234A] pb-4">
          
          {/* Tab Selector */}
          <div className="flex items-center gap-2 p-1 rounded-xl bg-[#050814] border border-[#1A234A]">
            <button
              onClick={() => setActiveTab('students')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
                activeTab === 'students'
                  ? 'bg-[#00F0FF] text-[#050814] shadow-neon-cyan'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Students Directory ({students.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('faculty')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
                activeTab === 'faculty'
                  ? 'bg-[#B026FF] text-white shadow-neon-purple'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              <span>Faculty Directory ({teachers.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('subjects')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
                activeTab === 'subjects'
                  ? 'bg-[#00FF9D] text-[#050814] shadow-neon-emerald'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Courses ({subjects.length})</span>
            </button>
          </div>

          {/* Search, Filter & Add Button */}
          <div className="flex items-center gap-3">
            {activeTab === 'students' && (
              <>
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search USN, Name..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 pr-3 py-1.5 rounded-xl bg-[#111836] border border-[#1A234A] text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#00F0FF]"
                  />
                </div>

                <button
                  onClick={() => {
                    setEditingStudent(null);
                    setStudentForm({
                      usn: '',
                      name: '',
                      email: '',
                      phone: '',
                      department: 'ISE',
                      semester: 5,
                      section: 'A',
                      skills: '',
                      achievements: ''
                    });
                    setIsAddStudentOpen(true);
                  }}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[#00F0FF] text-[#050814] hover:bg-[#3af3ff] shadow-neon-cyan transition-all"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Student</span>
                </button>
              </>
            )}

            {activeTab === 'faculty' && (
              <button
                onClick={() => {
                  setEditingFaculty(null);
                  setFacultyForm({
                    name: '',
                    email: '',
                    department: 'ISE',
                    designation: 'Assistant Professor',
                    phone: '',
                    subjects: '',
                    newPassword: ''
                  });
                  setIsAddFacultyOpen(true);
                }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[#B026FF] text-white hover:bg-[#c24aff] shadow-neon-purple transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Add Faculty</span>
              </button>
            )}

            {activeTab === 'subjects' && (
              <button
                onClick={() => {
                  setEditingSubject(null);
                  setSubjectForm({
                    code: '',
                    name: '',
                    credits: 4,
                    department: 'ISE',
                    semester: 5,
                    faculty: '',
                    teacherId: teachers[0]?.id || ''
                  });
                  setIsAddSubjectOpen(true);
                }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[#00FF9D] text-[#050814] hover:bg-[#3affb6] shadow-neon-emerald transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Add Course</span>
              </button>
            )}
          </div>

        </div>

        {/* Tab 1: Students Roster Table */}
        {activeTab === 'students' && (
          <div className="overflow-x-auto rounded-xl border border-[#1A234A]">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#111836] border-b border-[#1A234A] text-slate-300 font-semibold">
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">USN</th>
                  <th className="py-3 px-4">Dept / Sem</th>
                  <th className="py-3 px-4 text-center">Attendance %</th>
                  <th className="py-3 px-4 text-center">Eligibility</th>
                  <th className="py-3 px-4 text-center">SGPA</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A234A]">
                {filteredStudents.map((st) => (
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
                        <div className="text-[10px] text-slate-400">{st.email}</div>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-[#00F0FF]">{st.usn}</td>
                    <td className="py-3 px-4 text-slate-300">
                      {st.department} - Sem {st.semester} (Sec {st.section})
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-bold text-white">
                      {st.totalClasses > 0 ? `${st.overallAttendance}%` : 'No Sessions'}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {!(st.totalClasses > 0) ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#111836] text-slate-400 border border-[#1A234A]">
                          Pending
                        </span>
                      ) : st.overallAttendance < 75 ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FF0055]/15 text-[#FF0055] border border-[#FF0055]/30">
                          Critical Shortage
                        </span>
                      ) : st.overallAttendance < 85 ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FFB800]/15 text-[#FFB800] border border-[#FFB800]/30">
                          Warning
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#00FF9D]/15 text-[#00FF9D] border border-[#00FF9D]/30">
                          Eligible
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-bold text-[#00FF9D]">
                      {Number(st.sgpa) > 0 ? st.sgpa : '—'}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => {
                            setActiveStudentUSN(st.usn);
                            switchRole('student');
                          }}
                          className="p-1.5 rounded-lg bg-[#111836] text-slate-300 hover:text-[#00FF9D] hover:border-[#00FF9D]/40 border border-[#1A234A] transition-colors"
                          title="Open & Modify in Student View"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleEditClick(st)}
                          className="p-1.5 rounded-lg bg-[#111836] text-slate-300 hover:text-[#00F0FF] hover:border-[#00F0FF]/40 border border-[#1A234A] transition-colors"
                          title="Edit Student Profile"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm(`Permanently delete student ${st.name} (${st.usn})?`)) {
                              deleteStudent(st.usn);
                            }
                          }}
                          className="p-1.5 rounded-lg bg-[#111836] text-slate-300 hover:text-[#FF0055] hover:border-[#FF0055]/40 border border-[#1A234A] transition-colors"
                          title="Delete Student"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 2: Faculty Directory Table */}
        {activeTab === 'faculty' && (
          <div className="overflow-x-auto rounded-xl border border-[#1A234A]">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#111836] border-b border-[#1A234A] text-slate-300 font-semibold">
                  <th className="py-3 px-4">Faculty Member</th>
                  <th className="py-3 px-4">Faculty ID</th>
                  <th className="py-3 px-4">Designation</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Subjects Handled</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A234A]">
                {teachers.map((fac) => (
                  <tr key={fac.id} className="hover:bg-[#111836]/40 transition-colors">
                    <td className="py-3 px-4 flex items-center gap-3">
                      <UserAvatar
                        src={fac.avatar}
                        name={fac.name}
                        role="teacher"
                        size="sm"
                      />
                      <div>
                        <div className="font-bold text-white">{fac.name}</div>
                        <div className="text-[10px] text-slate-400">{fac.email}</div>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-[#B026FF]">{fac.id}</td>
                    <td className="py-3 px-4 text-slate-300">{fac.designation}</td>
                    <td className="py-3 px-4 text-slate-300">{fac.department}</td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1">
                        {fac.subjects.map(s => (
                          <span key={s} className="px-2 py-0.5 rounded text-[10px] font-mono bg-[#111836] text-[#00F0FF] border border-[#1A234A]">
                            {s}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => {
                            setActiveTeacherId(fac.id);
                            switchRole('teacher');
                          }}
                          className="p-1.5 rounded-lg bg-[#111836] text-slate-300 hover:text-[#00FF9D] hover:border-[#00FF9D]/40 border border-[#1A234A] transition-colors"
                          title="Open & Modify in Teacher View"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleEditFacultyClick(fac)}
                          className="p-1.5 rounded-lg bg-[#111836] text-slate-300 hover:text-[#B026FF] hover:border-[#B026FF]/40 border border-[#1A234A] transition-colors"
                          title="Edit Faculty"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm(`Permanently delete faculty ${fac.name} (${fac.id})?`)) {
                              deleteTeacher(fac.id);
                            }
                          }}
                          className="p-1.5 rounded-lg bg-[#111836] text-slate-300 hover:text-[#FF0055] border border-[#1A234A] transition-colors"
                          title="Remove Faculty"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 3: Subjects / Course Curriculum Table */}
        {activeTab === 'subjects' && (
          <div className="overflow-x-auto rounded-xl border border-[#1A234A]">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#111836] border-b border-[#1A234A] text-slate-300 font-semibold">
                  <th className="py-3 px-4">Subject Code</th>
                  <th className="py-3 px-4">Subject Title</th>
                  <th className="py-3 px-4 text-center">Credits</th>
                  <th className="py-3 px-4">Semester</th>
                  <th className="py-3 px-4">Assigned Faculty</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A234A]">
                {subjects.map((sub) => (
                  <tr key={sub.code} className="hover:bg-[#111836]/40 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-[#00FF9D]">{sub.code}</td>
                    <td className="py-3 px-4 font-semibold text-white">{sub.name}</td>
                    <td className="py-3 px-4 text-center font-mono font-bold">{sub.credits}</td>
                    <td className="py-3 px-4 text-slate-300">Sem {sub.semester} ({sub.department})</td>
                    <td className="py-3 px-4 text-slate-300">{sub.faculty}</td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => navigate(`/classroom/${sub.code}`)}
                          className="p-1.5 rounded-lg bg-[#111836] text-slate-300 hover:text-[#00F0FF] hover:border-[#00F0FF]/40 border border-[#1A234A] transition-colors"
                          title="Open Classroom"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleEditSubjectClick(sub)}
                          className="p-1.5 rounded-lg bg-[#111836] text-slate-300 hover:text-[#00FF9D] hover:border-[#00FF9D]/40 border border-[#1A234A] transition-colors"
                          title="Edit Course"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm(`Permanently remove course ${sub.code} (${sub.name})?`)) {
                              deleteSubject(sub.code);
                            }
                          }}
                          className="p-1.5 rounded-lg bg-[#111836] text-slate-300 hover:text-[#FF0055] border border-[#1A234A] transition-colors"
                          title="Remove Subject"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>

      {/* Add / Edit Student Modal */}
      {isAddStudentOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="relative w-full max-w-lg bg-[#0B1026] border border-[#00F0FF]/40 rounded-2xl shadow-2xl p-6 space-y-5">
            <h3 className="text-lg font-bold text-white">
              {editingStudent ? `Update Profile: ${editingStudent.usn}` : 'Enroll New Student'}
            </h3>
            <form onSubmit={handleStudentSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Student USN</label>
                  <input
                    type="text"
                    required
                    value={studentForm.usn}
                    onChange={(e) => setStudentForm({ ...studentForm, usn: e.target.value.toUpperCase() })}
                    placeholder="4SU24IS054"
                    className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#00F0FF]"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={studentForm.name}
                    onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })}
                    placeholder="Student Name"
                    className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#00F0FF]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Gmail Address (@sdmit.in)</label>
                  <input
                    type="email"
                    required
                    value={studentForm.email}
                    onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })}
                    placeholder="24c54@sdmit.in"
                    className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#00F0FF]"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Contact Phone</label>
                  <input
                    type="text"
                    required
                    value={studentForm.phone}
                    onChange={(e) => setStudentForm({ ...studentForm, phone: e.target.value })}
                    placeholder="+91 98765 00000"
                    className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#00F0FF]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Department</label>
                  <select
                    value={studentForm.department}
                    onChange={(e) => setStudentForm({ ...studentForm, department: e.target.value })}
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
                    value={studentForm.semester}
                    onChange={(e) => setStudentForm({ ...studentForm, semester: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#00F0FF]"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Section</label>
                  <input
                    type="text"
                    value={studentForm.section}
                    onChange={(e) => setStudentForm({ ...studentForm, section: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#00F0FF]"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Technical Skills (comma-separated)</label>
                <input
                  type="text"
                  value={studentForm.skills}
                  onChange={(e) => setStudentForm({ ...studentForm, skills: e.target.value })}
                  placeholder="React, Python, Cloud, SQL"
                  className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#00F0FF]"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Achievements & Honors (comma-separated)</label>
                <input
                  type="text"
                  value={studentForm.achievements}
                  onChange={(e) => setStudentForm({ ...studentForm, achievements: e.target.value })}
                  placeholder="Hackathon Winner, Dean's List"
                  className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#00F0FF]"
                />
              </div>

              {editingStudent && (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A]">
                    <input
                      type="checkbox"
                      id="adminStudentGmailAlerts"
                      checked={Boolean(studentForm.gmailAlertsEnabled)}
                      onChange={(e) => setStudentForm({ ...studentForm, gmailAlertsEnabled: e.target.checked })}
                      className="w-4 h-4 accent-[#00FF9D]"
                    />
                    <label htmlFor="adminStudentGmailAlerts" className="text-slate-200 cursor-pointer">
                      Gmail Alerts Enabled
                    </label>
                  </div>
                  <div>
                    <input
                      type="text"
                      value={studentForm.newPassword}
                      onChange={(e) => setStudentForm({ ...studentForm, newPassword: e.target.value })}
                      placeholder="Reset Password (optional)"
                      className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#00F0FF]"
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-3 border-t border-[#1A234A]">
                <button
                  type="button"
                  onClick={() => setIsAddStudentOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:text-white bg-[#111836]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl font-bold bg-[#00F0FF] text-[#050814] shadow-neon-cyan"
                >
                  {editingStudent ? 'Save Updates' : 'Enroll Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Faculty Modal */}
      {isAddFacultyOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="relative w-full max-w-md bg-[#0B1026] border border-[#B026FF]/40 rounded-2xl shadow-2xl p-6 space-y-4">
            <h3 className="text-lg font-bold text-white">
              {editingFaculty ? `Update Faculty: ${editingFaculty.id}` : 'Appoint New Faculty'}
            </h3>
            <form onSubmit={handleFacultySubmit} className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Faculty Name</label>
                <input
                  type="text"
                  required
                  value={facultyForm.name}
                  onChange={(e) => setFacultyForm({ ...facultyForm, name: e.target.value })}
                  placeholder="Dr. Rajesh Kumar"
                  className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#B026FF]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Official Email</label>
                  <input
                    type="email"
                    required
                    value={facultyForm.email}
                    onChange={(e) => setFacultyForm({ ...facultyForm, email: e.target.value })}
                    placeholder="faculty@sdmit.in"
                    className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#B026FF]"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Phone</label>
                  <input
                    type="text"
                    value={facultyForm.phone}
                    onChange={(e) => setFacultyForm({ ...facultyForm, phone: e.target.value })}
                    placeholder="+91 98765 00000"
                    className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#B026FF]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Designation</label>
                  <input
                    type="text"
                    required
                    value={facultyForm.designation}
                    onChange={(e) => setFacultyForm({ ...facultyForm, designation: e.target.value })}
                    placeholder="Associate Professor"
                    className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#B026FF]"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Department</label>
                  <select
                    value={facultyForm.department}
                    onChange={(e) => setFacultyForm({ ...facultyForm, department: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#B026FF]"
                  >
                    <option value="ISE">ISE</option>
                    <option value="ECE">ECE</option>
                    <option value="AI&DS">AI&DS</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Assigned Subjects (e.g. BCS501, BCS502)</label>
                <input
                  type="text"
                  value={facultyForm.subjects}
                  onChange={(e) => setFacultyForm({ ...facultyForm, subjects: e.target.value })}
                  placeholder="BCS501, BCS502"
                  className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#B026FF]"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1 flex items-center gap-1">
                  <KeyRound className="w-3 h-3 text-[#B026FF]" />
                  {editingFaculty ? 'Reset Password (optional)' : 'Initial Password (default: faculty2026)'}
                </label>
                <input
                  type="text"
                  value={facultyForm.newPassword}
                  onChange={(e) => setFacultyForm({ ...facultyForm, newPassword: e.target.value })}
                  placeholder={editingFaculty ? 'Leave blank to keep current password' : 'faculty2026'}
                  className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#B026FF]"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-[#1A234A]">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddFacultyOpen(false);
                    setEditingFaculty(null);
                  }}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:text-white bg-[#111836]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl font-bold bg-[#B026FF] text-white shadow-neon-purple"
                >
                  {editingFaculty ? 'Save Updates' : 'Appoint Faculty'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Subject Modal */}
      {isAddSubjectOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="relative w-full max-w-md bg-[#0B1026] border border-[#00FF9D]/40 rounded-2xl shadow-2xl p-6 space-y-4">
            <h3 className="text-lg font-bold text-white">
              {editingSubject ? `Edit Course: ${editingSubject.code}` : 'Add Curriculum Course'}
            </h3>
            <form onSubmit={handleSubjectSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Course Code</label>
                  <input
                    type="text"
                    required
                    value={subjectForm.code}
                    onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value.toUpperCase() })}
                    placeholder="BCS515C"
                    className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#00FF9D]"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Credits</label>
                  <input
                    type="number"
                    min="1"
                    max="6"
                    value={subjectForm.credits}
                    onChange={(e) => setSubjectForm({ ...subjectForm, credits: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#00FF9D]"
                  />
                </div>
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Course Title</label>
                <input
                  type="text"
                  required
                  value={subjectForm.name}
                  onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })}
                  placeholder="Embedded Systems & IoT"
                  className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#00FF9D]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Department</label>
                  <select
                    value={subjectForm.department}
                    onChange={(e) => setSubjectForm({ ...subjectForm, department: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#00FF9D]"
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
                    value={subjectForm.semester}
                    onChange={(e) => setSubjectForm({ ...subjectForm, semester: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#00FF9D]"
                  />
                </div>
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Assigned Faculty Instructor</label>
                <select
                  value={subjectForm.teacherId}
                  onChange={(e) => {
                    const selected = teachers.find(t => t.id === e.target.value);
                    setSubjectForm({
                      ...subjectForm,
                      teacherId: e.target.value,
                      faculty: selected?.name || ''
                    });
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#00FF9D]"
                >
                  <option value="">-- Select Faculty --</option>
                  {teachers.map(t => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.id} • {t.department})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-[#1A234A]">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddSubjectOpen(false);
                    setEditingSubject(null);
                  }}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:text-white bg-[#111836]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl font-bold bg-[#00FF9D] text-[#050814] shadow-neon-emerald"
                >
                  {editingSubject ? 'Save Updates' : 'Add Course'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Master Report Modal */}
      <MasterReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
      />

    </div>
  );
};

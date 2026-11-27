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
  FileSpreadsheet
} from 'lucide-react';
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
  const {
    students,
    teachers,
    subjects,
    addStudent,
    deleteStudent,
    updateStudentProfile,
    addTeacher,
    deleteTeacher,
    addSubject,
    deleteSubject,
    exportStudentsCSV
  } = useApp();

  const [activeTab, setActiveTab] = useState('students'); // 'students' | 'faculty' | 'subjects'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('ALL');
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  // Modal States
  const [isAddStudentOpen, setIsAddStudentOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [isAddFacultyOpen, setIsAddFacultyOpen] = useState(false);
  const [isAddSubjectOpen, setIsAddSubjectOpen] = useState(false);

  // Student Form State
  const [studentForm, setStudentForm] = useState({
    usn: '',
    name: '',
    email: '',
    phone: '',
    department: 'CSE',
    semester: 5,
    section: 'A',
    skills: '',
    achievements: ''
  });

  // Faculty Form State
  const [facultyForm, setFacultyForm] = useState({
    name: '',
    email: '',
    department: 'CSE',
    designation: 'Assistant Professor',
    phone: '',
    subjects: ''
  });

  // Subject Form State
  const [subjectForm, setSubjectForm] = useState({
    code: '',
    name: '',
    credits: 4,
    department: 'CSE',
    semester: 5,
    faculty: ''
  });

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
  const handleStudentSubmit = (e) => {
    e.preventDefault();
    if (editingStudent) {
      updateStudentProfile(editingStudent.usn, {
        name: studentForm.name,
        email: studentForm.email,
        phone: studentForm.phone,
        department: studentForm.department,
        semester: Number(studentForm.semester),
        section: studentForm.section,
        skills: typeof studentForm.skills === 'string' ? studentForm.skills.split(',').map(s => s.trim()).filter(Boolean) : studentForm.skills,
        achievements: typeof studentForm.achievements === 'string' ? studentForm.achievements.split(',').map(s => s.trim()).filter(Boolean) : studentForm.achievements
      });
      setEditingStudent(null);
    } else {
      addStudent({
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
      setIsAddStudentOpen(false);
    }

    setStudentForm({
      usn: '',
      name: '',
      email: '',
      phone: '',
      department: 'CSE',
      semester: 5,
      section: 'A',
      skills: '',
      achievements: ''
    });
  };

  const handleEditClick = (student) => {
    setEditingStudent(student);
    setStudentForm({
      usn: student.usn,
      name: student.name,
      email: student.email,
      phone: student.phone,
      department: student.department,
      semester: student.semester,
      section: student.section,
      skills: student.skills.join(', '),
      achievements: student.achievements.join(', ')
    });
    setIsAddStudentOpen(true);
  };

  // Handle Faculty Submit
  const handleFacultySubmit = (e) => {
    e.preventDefault();
    addTeacher({
      name: facultyForm.name,
      email: facultyForm.email,
      department: facultyForm.department,
      designation: facultyForm.designation,
      phone: facultyForm.phone,
      subjects: facultyForm.subjects ? facultyForm.subjects.split(',').map(s => s.trim()) : ['BCS501']
    });
    setIsAddFacultyOpen(false);
    setFacultyForm({
      name: '',
      email: '',
      department: 'CSE',
      designation: 'Assistant Professor',
      phone: '',
      subjects: ''
    });
  };

  // Handle Subject Submit
  const handleSubjectSubmit = (e) => {
    e.preventDefault();
    addSubject({
      code: subjectForm.code.toUpperCase(),
      name: subjectForm.name,
      credits: Number(subjectForm.credits),
      department: subjectForm.department,
      semester: Number(subjectForm.semester),
      faculty: subjectForm.faculty || 'Unassigned'
    });
    setIsAddSubjectOpen(false);
    setSubjectForm({
      code: '',
      name: '',
      credits: 4,
      department: 'CSE',
      semester: 5,
      faculty: ''
    });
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
            Across {subjects.length} Sem 5 CSE Courses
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
              Dept of CSE
            </span>
          </div>
          <div className="mt-2 text-[11px] text-slate-400">
            Assigned across Sem 5 CSE courses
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
                      department: 'CSE',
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
                onClick={() => setIsAddFacultyOpen(true)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[#B026FF] text-white hover:bg-[#c24aff] shadow-neon-purple transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Add Faculty</span>
              </button>
            )}

            {activeTab === 'subjects' && (
              <button
                onClick={() => setIsAddSubjectOpen(true)}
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
                          onClick={() => handleEditClick(st)}
                          className="p-1.5 rounded-lg bg-[#111836] text-slate-300 hover:text-[#00F0FF] hover:border-[#00F0FF]/40 border border-[#1A234A] transition-colors"
                          title="Edit Student Profile"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => deleteStudent(st.usn)}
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
                      <button
                        onClick={() => deleteTeacher(fac.id)}
                        className="p-1.5 rounded-lg bg-[#111836] text-slate-300 hover:text-[#FF0055] border border-[#1A234A] transition-colors"
                        title="Remove Faculty"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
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
                      <button
                        onClick={() => deleteSubject(sub.code)}
                        className="p-1.5 rounded-lg bg-[#111836] text-slate-300 hover:text-[#FF0055] border border-[#1A234A] transition-colors"
                        title="Remove Subject"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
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
                    disabled={!!editingStudent}
                    value={studentForm.usn}
                    onChange={(e) => setStudentForm({ ...studentForm, usn: e.target.value.toUpperCase() })}
                    placeholder="4SU24CS054"
                    className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#00F0FF] disabled:opacity-50"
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
                    <option value="CSE">CSE</option>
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

      {/* Add Faculty Modal */}
      {isAddFacultyOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="relative w-full max-w-md bg-[#0B1026] border border-[#B026FF]/40 rounded-2xl shadow-2xl p-6 space-y-4">
            <h3 className="text-lg font-bold text-white">Appoint New Faculty</h3>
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
              <div>
                <label className="text-slate-400 block mb-1">Official Email</label>
                <input
                  type="email"
                  required
                  value={facultyForm.email}
                  onChange={(e) => setFacultyForm({ ...facultyForm, email: e.target.value })}
                  placeholder="rajesh.k@college.edu"
                  className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#B026FF]"
                />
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
                    <option value="CSE">CSE</option>
                    <option value="ISE">ISE</option>
                    <option value="ECE">ECE</option>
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

              <div className="flex justify-end gap-3 pt-3 border-t border-[#1A234A]">
                <button
                  type="button"
                  onClick={() => setIsAddFacultyOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:text-white bg-[#111836]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl font-bold bg-[#B026FF] text-white shadow-neon-purple"
                >
                  Appoint Faculty
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Subject Modal */}
      {isAddSubjectOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="relative w-full max-w-md bg-[#0B1026] border border-[#00FF9D]/40 rounded-2xl shadow-2xl p-6 space-y-4">
            <h3 className="text-lg font-bold text-white">Add Curriculum Course</h3>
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
                    <option value="CSE">CSE</option>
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
                    value={subjectForm.semester}
                    onChange={(e) => setSubjectForm({ ...subjectForm, semester: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#00FF9D]"
                  />
                </div>
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Lead Faculty Instructor</label>
                <input
                  type="text"
                  value={subjectForm.faculty}
                  onChange={(e) => setSubjectForm({ ...subjectForm, faculty: e.target.value })}
                  placeholder="Prof. Rajesh Nair"
                  className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#00FF9D]"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-[#1A234A]">
                <button
                  type="button"
                  onClick={() => setIsAddSubjectOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:text-white bg-[#111836]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl font-bold bg-[#00FF9D] text-[#050814] shadow-neon-emerald"
                >
                  Add Course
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

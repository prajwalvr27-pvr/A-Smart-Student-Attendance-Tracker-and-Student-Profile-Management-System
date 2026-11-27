import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Cpu,
  Shield,
  GraduationCap,
  UserCheck,
  ArrowRight,
  Sparkles,
  Activity,
  Layers,
  CalendarCheck2,
  Award,
  BarChart3,
  CheckCircle2,
  Sliders,
  ChevronRight,
  TrendingUp,
  FileSpreadsheet,
  Zap,
  Globe2,
  Lock,
  ArrowUpRight
} from 'lucide-react';
import { Navbar } from '../components/layout/Navbar';
import { NeonGridBackground } from '../components/common/NeonGridBackground';
import { useApp } from '../context/AppContext';

export const LandingPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated, authRole, currentStudent, students, subjects, teachers, logout } = useApp();
  const isStudentLoggedIn = isAuthenticated && authRole === 'student';

  // Active step in the visual interactive pipeline
  const [activePipelineStep, setActivePipelineStep] = useState(0);

  // Interactive Live Attendance Risk Simulator State (starts cleanly at 0 unless adjusted)
  const [simAttended, setSimAttended] = useState(0);
  const [simTotal, setSimTotal] = useState(0);

  const simPercentage = simTotal > 0 ? Number(((simAttended / simTotal) * 100).toFixed(1)) : 0;
  const simShortageClasses = Math.max(0, Math.ceil((0.75 * simTotal - simAttended) / 0.25));

  // Pipeline Steps Configuration
  const pipelineSteps = [
    {
      id: 0,
      title: 'Authentication & Role Gate',
      short: 'Login',
      badge: 'Step 01',
      color: '#00F0FF',
      icon: Lock,
      desc: 'Encrypted single sign-on separating Admin governance, Faculty grading, and Student access.',
      detail: 'Multi-tenant auth with automatic role redirection and institutional RBAC policy compliance.'
    },
    {
      id: 1,
      title: 'Student Profile Management',
      short: 'Profile Dossier',
      badge: 'Step 02',
      color: '#B026FF',
      icon: UserCheck,
      desc: 'Real-time updating of personal dossier, department, semester, verified skillsets & honors.',
      detail: 'Central identity record synchronized across all college departments and academic audit cells.'
    },
    {
      id: 2,
      title: 'Attendance Management',
      short: 'Attendance Center',
      badge: 'Step 03',
      color: '#00FF9D',
      icon: CalendarCheck2,
      desc: 'Interactive session roster, 1-click toggling, and automated 75% VTU shortage threshold alerts.',
      detail: 'Live recalculation of cumulative percentages with predictive consecutive recovery count.'
    },
    {
      id: 3,
      title: 'Academic Records & Marks',
      short: 'CIE & SEE Grading',
      badge: 'Step 04',
      color: '#387BFF',
      icon: Award,
      desc: 'Autonomous Continuous Internal Evaluation (CIE 1 & 2), assignments, and SEE exam scores.',
      detail: 'Instant automated letter grading (O to F), grade point weights, and semester SGPA/CGPA updates.'
    },
    {
      id: 4,
      title: 'Analytics & Master Reports',
      short: 'Audit & Reports',
      badge: 'Step 05',
      color: '#FFB800',
      icon: BarChart3,
      desc: 'Institutional telemetry, department benchmarks, printable student dossiers & CSV master audit.',
      detail: 'Official digital audit trail with cryptographic verification seals for examination compliance.'
    }
  ];

  const currentStep = pipelineSteps[activePipelineStep];

  return (
    <NeonGridBackground intensity="high">
      
      {/* Top Glassmorphic Navbar */}
      <Navbar />

      {/* Main Container */}
      <div className="pt-24 pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-24">
        
        {/* ======================================================== */}
        {/* HERO SECTION                                             */}
        {/* ======================================================== */}
        <section className="relative pt-12 sm:pt-20 text-center space-y-8">
          
          {/* Glowing Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#111836]/90 border border-[#00F0FF]/40 text-xs font-mono font-bold text-[#00F0FF] shadow-neon-cyan animate-pulse">
            <Sparkles className="w-4 h-4 text-[#00F0FF]" />
            <span>Autonomous VTU Academic Compliance Architecture</span>
          </div>

          {/* Hero Typography with Colorful Animated Glow */}
          <div className="max-w-5xl mx-auto space-y-4">
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-tight">
              A Smart Student Tracker with{' '}
              <span className="neon-text-gradient-multi block mt-2 sm:inline">
                Intelligent Attendance Management
              </span>{' '}
              And Comprehensive Academic Profile System
            </h1>

            <p className="max-w-3xl mx-auto text-sm sm:text-base text-slate-300 leading-relaxed font-normal pt-2">
              An institutional next-generation digital portal bridging Administrators, Faculty Mentors, and Students with real-time biometric-accurate attendance telemetry, predictive 75% shortage risk engines, and autonomous CIE/SEE academic dossiers.
            </p>
          </div>

          {/* Hero Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
            <Link
              to={isAuthenticated ? '/dashboard' : '/login'}
              className="relative inline-flex items-center gap-2.5 px-8 py-4 rounded-2xl text-sm font-bold text-[#050814] bg-[#00F0FF] hover:bg-[#3af4ff] shadow-neon-cyan hover:shadow-neon-cyan-lg transition-all duration-300 transform hover:-translate-y-1"
            >
              <span>{isStudentLoggedIn ? 'Open My Student Dashboard' : 'Launch Interactive Dashboard'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            {!isStudentLoggedIn && (
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-7 py-4 rounded-2xl text-sm font-bold text-white bg-[#0B1026] hover:bg-[#111836] border border-[#1A234A] hover:border-[#00F0FF]/50 shadow-glass transition-all duration-300"
              >
                <Lock className="w-4 h-4 text-[#00FF9D]" />
                <span>Role Access Portals</span>
              </Link>
            )}

            <a
              href="#simulator"
              className="inline-flex items-center gap-2 px-6 py-4 rounded-2xl text-sm font-semibold text-slate-300 hover:text-white bg-[#111836]/60 border border-[#1A234A] hover:border-slate-600 rounded-2xl transition-all"
            >
              <Zap className="w-4 h-4 text-[#B026FF]" />
              <span>Test Risk Engine</span>
            </a>
          </div>

          {/* Metrics Pill Bar */}
          <div className="pt-8 max-w-4xl mx-auto grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-[#0B1026]/80 border border-[#1A234A] backdrop-blur-md">
              <div className="text-xl sm:text-2xl font-black font-mono text-[#00F0FF]">100%</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Real-Time Sync</div>
            </div>
            <div className="p-4 rounded-2xl bg-[#0B1026]/80 border border-[#1A234A] backdrop-blur-md">
              <div className="text-xl sm:text-2xl font-black font-mono text-[#00FF9D]">&lt; 75%</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Shortage Radar</div>
            </div>
            <div className="p-4 rounded-2xl bg-[#0B1026]/80 border border-[#1A234A] backdrop-blur-md">
              <div className="text-xl sm:text-2xl font-black font-mono text-[#B026FF]">CIE + SEE</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Auto Grade Engine</div>
            </div>
            <div className="p-4 rounded-2xl bg-[#0B1026]/80 border border-[#1A234A] backdrop-blur-md">
              <div className="text-xl sm:text-2xl font-black font-mono text-[#FFB800]">1-Click</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Master CSV & PDF</div>
            </div>
          </div>

        </section>

        {/* ======================================================== */}
        {/* ANIMATED INTERACTIVE SYSTEM PIPELINE                     */}
        {/* ======================================================== */}
        <section id="pipeline" className="relative p-6 sm:p-10 rounded-3xl bg-[#0B1026]/90 border border-[#1A234A] shadow-[0_0_40px_rgba(0,0,0,0.8)] backdrop-blur-2xl space-y-8">
          
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-[#00F0FF]/10 text-[#00F0FF] border border-[#00F0FF]/30">
                <Activity className="w-3.5 h-3.5" /> End-to-End Operational Pipeline
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight mt-2">
                Five-Stage Academic Data Lifecycle
              </h2>
              <p className="text-xs sm:text-sm text-slate-400">
                Click any node in the flow to inspect stage telemetry and automated data propagation.
              </p>
            </div>

            <div className="text-xs text-slate-400 font-mono flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#00FF9D] animate-ping" />
              <span>Pipeline Status: Active 60fps</span>
            </div>
          </div>

          {/* Interactive Pipeline Node Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {pipelineSteps.map((step, idx) => {
              const StepIcon = step.icon;
              const isSelected = activePipelineStep === idx;

              return (
                <button
                  key={step.id}
                  onClick={() => setActivePipelineStep(idx)}
                  className={`p-4 rounded-2xl border text-left transition-all duration-300 relative group overflow-hidden ${
                    isSelected
                      ? 'bg-[#111836] border-current shadow-lg scale-105 z-10'
                      : 'bg-[#111836]/40 border-[#1A234A] hover:border-slate-600 hover:bg-[#111836]/80'
                  }`}
                  style={{
                    color: isSelected ? step.color : '#94A3B8',
                    boxShadow: isSelected ? `0 0 25px ${step.color}35` : 'none'
                  }}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#050814] border border-[#1A234A]">
                      {step.badge}
                    </span>
                    <StepIcon className="w-4 h-4" />
                  </div>

                  <div className="font-bold text-xs text-white mb-1">
                    {step.short}
                  </div>

                  <p className="text-[10px] text-slate-400 line-clamp-2 leading-relaxed">
                    {step.desc}
                  </p>

                  {/* Connected pulse bar */}
                  <div
                    className="absolute bottom-0 left-0 right-0 h-1 transition-all"
                    style={{
                      backgroundColor: isSelected ? step.color : 'transparent'
                    }}
                  />
                </button>
              );
            })}
          </div>

          {/* Active Step Detailed Inspector Card */}
          <div className="p-6 rounded-2xl bg-[#111836]/60 border border-[#1A234A] flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span
                  className="px-2.5 py-0.5 rounded text-xs font-mono font-bold"
                  style={{
                    backgroundColor: `${currentStep.color}20`,
                    color: currentStep.color,
                    borderColor: `${currentStep.color}40`
                  }}
                >
                  Active Stage: {currentStep.badge}
                </span>
                <span className="text-sm font-bold text-white">{currentStep.title}</span>
              </div>
              <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
                {currentStep.detail}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setActivePipelineStep((activePipelineStep + 1) % pipelineSteps.length)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#111836] hover:bg-[#1a234a] text-slate-200 border border-[#1A234A] transition-all"
              >
                <span>Next Stage</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>

              <Link
                to="/dashboard"
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-[#050814] shadow-md transition-all"
                style={{
                  backgroundColor: currentStep.color,
                  boxShadow: `0 0 15px ${currentStep.color}50`
                }}
              >
                <span>Open in App</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

        </section>

        {/* ======================================================== */}
        {/* ROLE ENTRY SECTION (ONLY STUDENT DETAILS WHEN LOGGED IN) */}
        {/* ======================================================== */}
        <section id="roles" className="space-y-8">
          {isStudentLoggedIn ? (
            <div className="max-w-2xl mx-auto p-8 rounded-3xl bg-[#0B1026] border border-[#00F0FF]/50 shadow-neon-cyan space-y-5 text-center">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-bold bg-[#00F0FF]/15 text-[#00F0FF] border border-[#00F0FF]/30">
                <UserCheck className="w-4 h-4" /> Authenticated Student Session
              </div>
              <div>
                <h2 className="text-2xl font-black text-white">{currentStudent?.name}</h2>
                <p className="text-xs font-mono text-[#00F0FF] mt-1">
                  {currentStudent?.usn} • {currentStudent?.email}
                </p>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                You are signed in as a student. Only your personal profile, attendance records, activities, and test/IA marks (with SGPA &amp; CGPA) are enabled.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  onClick={() => navigate('/dashboard')}
                  className="px-6 py-3 rounded-xl text-xs font-bold bg-[#00F0FF] text-[#050814] shadow-neon-cyan hover:bg-[#3bf4ff] transition-all flex items-center gap-2"
                >
                  <span>Go to My Student Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => { logout(); navigate('/login'); }}
                  className="px-5 py-3 rounded-xl text-xs font-bold bg-[#111836] text-[#FF0055] border border-[#FF0055]/40 hover:bg-[#FF0055]/10 transition-all"
                >
                  Logout to Switch Account
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="text-center space-y-3">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-[#B026FF]/10 text-[#B026FF] border border-[#B026FF]/30">
                  <Layers className="w-3.5 h-3.5" /> Role-Based Access Control (RBAC)
                </div>
                <h2 className="text-3xl font-black text-white tracking-tight">
                  Three Dedicated Institutional Gateways
                </h2>
                <p className="text-xs sm:text-sm text-slate-400 max-w-2xl mx-auto">
                  Select any role card below to test its dedicated dashboard features and permissions.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Card 1: Admin Portal */}
            <div
              onClick={() => navigate('/login?role=admin')}
              className="relative p-8 rounded-3xl bg-[#0B1026] border border-[#00FF9D]/30 hover:border-[#00FF9D] shadow-[0_0_25px_rgba(0,255,157,0.1)] hover:shadow-neon-emerald-lg cursor-pointer transition-all duration-300 transform hover:-translate-y-2 group flex flex-col justify-between"
            >
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div className="p-3.5 rounded-2xl bg-[#00FF9D]/10 text-[#00FF9D] border border-[#00FF9D]/30 group-hover:scale-110 transition-transform">
                    <Shield className="w-7 h-7" />
                  </div>
                  <span className="text-[10px] font-mono font-bold uppercase tracking-widest px-2.5 py-1 rounded-full bg-[#00FF9D]/15 text-[#00FF9D] border border-[#00FF9D]/30">
                    Full Control
                  </span>
                </div>

                <div>
                  <h3 className="text-xl font-black text-white group-hover:text-[#00FF9D] transition-colors">
                    Institutional Admin
                  </h3>
                  <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                    Executive oversight with complete CRUD management across students, faculty rosters, departments, and course curriculums.
                  </p>
                </div>

                <div className="space-y-2 text-xs text-slate-300 pt-2 border-t border-[#1A234A]">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#00FF9D]" />
                    <span>4 Institutional KPI Cards & Live Roster</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#00FF9D]" />
                    <span>Department Attendance Comparison Chart</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#00FF9D]" />
                    <span>1-Click Master CSV & Printable PDF Dossier</span>
                  </div>
                </div>
              </div>

              <div className="pt-6 flex items-center justify-between text-xs font-bold text-[#00FF9D]">
                <span>Access Admin Portal</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>

            {/* Card 2: Teacher Portal */}
            <div
              onClick={() => navigate('/login?role=teacher')}
              className="relative p-8 rounded-3xl bg-[#0B1026] border border-[#B026FF]/30 hover:border-[#B026FF] shadow-[0_0_25px_rgba(176,38,255,0.1)] hover:shadow-neon-purple-lg cursor-pointer transition-all duration-300 transform hover:-translate-y-2 group flex flex-col justify-between"
            >
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div className="p-3.5 rounded-2xl bg-[#B026FF]/10 text-[#B026FF] border border-[#B026FF]/30 group-hover:scale-110 transition-transform">
                    <GraduationCap className="w-7 h-7" />
                  </div>
                  <span className="text-[10px] font-mono font-bold uppercase tracking-widest px-2.5 py-1 rounded-full bg-[#B026FF]/15 text-[#B026FF] border border-[#B026FF]/30">
                    Faculty Hub
                  </span>
                </div>

                <div>
                  <h3 className="text-xl font-black text-white group-hover:text-[#B026FF] transition-colors">
                    Faculty Instructor
                  </h3>
                  <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                    Student profile management, real-time classroom attendance roster marking with instant % feedback, and CIE/SEE grading.
                  </p>
                </div>

                <div className="space-y-2 text-xs text-slate-300 pt-2 border-t border-[#1A234A]">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#B026FF]" />
                    <span>Real-time Student Dossier & Skills Editor</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#B026FF]" />
                    <span>Interactive P/A Roster with Bulk Controls</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#B026FF]" />
                    <span>CIE 1, CIE 2, Assignment & SEE Marks Grid</span>
                  </div>
                </div>
              </div>

              <div className="pt-6 flex items-center justify-between text-xs font-bold text-[#B026FF]">
                <span>Access Faculty Portal</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>

            {/* Card 3: Student Portal */}
            <div
              onClick={() => navigate('/login?role=student')}
              className="relative p-8 rounded-3xl bg-[#0B1026] border border-[#00F0FF]/30 hover:border-[#00F0FF] shadow-[0_0_25px_rgba(0,240,255,0.1)] hover:shadow-neon-cyan-lg cursor-pointer transition-all duration-300 transform hover:-translate-y-2 group flex flex-col justify-between"
            >
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div className="p-3.5 rounded-2xl bg-[#00F0FF]/10 text-[#00F0FF] border border-[#00F0FF]/30 group-hover:scale-110 transition-transform">
                    <UserCheck className="w-7 h-7" />
                  </div>
                  <span className="text-[10px] font-mono font-bold uppercase tracking-widest px-2.5 py-1 rounded-full bg-[#00F0FF]/15 text-[#00F0FF] border border-[#00F0FF]/30">
                    Student Dossier
                  </span>
                </div>

                <div>
                  <h3 className="text-xl font-black text-white group-hover:text-[#00F0FF] transition-colors">
                    Student Scholar
                  </h3>
                  <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                    Personalized dashboard tracking overall and course attendance rings, automated shortage boundary alerts, and updated CIE/SEE grades.
                  </p>
                </div>

                <div className="space-y-2 text-xs text-slate-300 pt-2 border-t border-[#1A234A]">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#00F0FF]" />
                    <span>Circular SVG Neon Attendance Gauge Ring</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#00F0FF]" />
                    <span>Automated &lt;75% Shortage Exam Barring Alert</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#00F0FF]" />
                    <span>Domain Mastery Radar & Official Report PDF</span>
                  </div>
                </div>
              </div>

              <div className="pt-6 flex items-center justify-between text-xs font-bold text-[#00F0FF]">
                <span>Access Student Portal</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>

          </div>
            </>
          )}

        </section>

        {/* ======================================================== */}
        {/* INTERACTIVE ATTENDANCE RISK SIMULATOR ENGINE             */}
        {/* ======================================================== */}
        <section id="simulator" className="p-8 sm:p-10 rounded-3xl bg-[#0B1026] border border-[#1A234A] space-y-8">
          
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#1A234A] pb-6">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-[#FF0055]/10 text-[#FF0055] border border-[#FF0055]/30">
                <Sliders className="w-3.5 h-3.5" /> Interactive Risk Simulator
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight mt-2">
                VTU 75% Attendance Boundary Predictor
              </h2>
              <p className="text-xs sm:text-sm text-slate-400">
                Adjust the sliders below to test how the intelligent tracker classifies student eligibility in real-time.
              </p>
            </div>

            <div className="text-right">
              <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Simulated Overall</span>
              <div className={`text-4xl font-black font-mono ${
                simPercentage < 75 ? 'text-[#FF0055]' : simPercentage < 85 ? 'text-[#FFB800]' : 'text-[#00FF9D]'
              }`}>
                {simPercentage}%
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            
            {/* Left Controls */}
            <div className="space-y-6">
              
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-300">Total Scheduled Classes</span>
                  <span className="font-mono text-[#00F0FF]">{simTotal} Classes</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="60"
                  value={simTotal}
                  onChange={(e) => {
                    const newTot = Number(e.target.value);
                    setSimTotal(newTot);
                    if (simAttended > newTot) setSimAttended(newTot);
                  }}
                  className="w-full accent-[#00F0FF] cursor-pointer"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-300">Classes Attended by Student</span>
                  <span className="font-mono text-[#00FF9D]">{simAttended} Classes</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max={simTotal}
                  value={simAttended}
                  onChange={(e) => setSimAttended(Number(e.target.value))}
                  className="w-full accent-[#00FF9D] cursor-pointer"
                />
              </div>

              {/* Quick Preset Buttons */}
              <div className="flex flex-wrap gap-2 pt-2">
                <span className="text-[11px] text-slate-400 font-bold self-center">Test Presets:</span>
                <button
                  onClick={() => { setSimTotal(40); setSimAttended(36); }}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#00FF9D]/10 text-[#00FF9D] border border-[#00FF9D]/30"
                >
                  90% (Distinction)
                </button>
                <button
                  onClick={() => { setSimTotal(40); setSimAttended(32); }}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#FFB800]/10 text-[#FFB800] border border-[#FFB800]/30"
                >
                  80% (Warning)
                </button>
                <button
                  onClick={() => { setSimTotal(40); setSimAttended(27); }}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#FF0055]/10 text-[#FF0055] border border-[#FF0055]/30"
                >
                  67.5% (Critical Shortage)
                </button>
              </div>

            </div>

            {/* Right Live Visual Feedback */}
            <div className={`p-6 rounded-2xl border transition-all ${
              simTotal === 0
                ? 'bg-[#111836] border-[#1A234A]'
                : simPercentage < 75
                ? 'bg-[#FF0055]/10 border-[#FF0055] shadow-neon-crimson'
                : simPercentage < 85
                ? 'bg-[#FFB800]/10 border-[#FFB800]/50 shadow-[0_0_20px_rgba(255,184,0,0.2)]'
                : 'bg-[#00FF9D]/10 border-[#00FF9D]/50 shadow-neon-emerald'
            }`}>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-mono font-bold ${
                    simTotal === 0
                      ? 'bg-[#0B1026] text-slate-400 border border-[#1A234A]'
                      : simPercentage < 75
                      ? 'bg-[#FF0055] text-white'
                      : simPercentage < 85
                      ? 'bg-[#FFB800] text-[#050814]'
                      : 'bg-[#00FF9D] text-[#050814]'
                  }`}>
                    {simTotal === 0 ? 'STATUS: READY TO SIMULATE' : simPercentage < 75 ? 'STATUS: CRITICAL SHORTAGE' : simPercentage < 85 ? 'STATUS: WARNING BUFFER' : 'STATUS: EXCELLENT / ELIGIBLE'}
                  </span>
                  <span className="text-xs font-mono text-slate-300">Cutoff: 75%</span>
                </div>

                <h4 className="text-base font-bold text-white">
                  {simTotal === 0
                    ? 'Adjust sliders or click a preset scenario'
                    : simPercentage < 75
                    ? 'Examination Barring Notice Triggered'
                    : simPercentage < 85
                    ? 'Eligible, but within short-miss margin'
                    : 'Unconditional SEE Hall Ticket Clearance'}
                </h4>

                <p className="text-xs text-slate-300 leading-relaxed">
                  {simTotal === 0
                    ? 'Start with zero sessions and slide Total / Attended lectures to test VTU 75% statutory eligibility thresholds.'
                    : simPercentage < 75
                    ? `Student has missed ${simTotal - simAttended} classes. Current attendance is below the mandatory threshold. To regain 75% eligibility, student must attend next ${simShortageClasses} consecutive sessions without a single absence.`
                    : simPercentage < 85
                    ? 'Student is above 75%, but missing more than 2 upcoming classes will breach the critical shortage line.'
                    : 'Attendance is safely above 85%. Student qualifies for academic honors and unrestricted examination entry.'}
                </p>

                <div className="pt-2">
                  <Link
                    to="/dashboard"
                    className="inline-flex items-center gap-2 text-xs font-bold text-white underline hover:text-[#00F0FF] transition-colors"
                  >
                    <span>View this telemetry in live Student Dashboard</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>

          </div>

        </section>

        {/* ======================================================== */}
        {/* CORE CAPABILITIES FEATURE GRID                           */}
        {/* ======================================================== */}
        <section id="features" className="space-y-8">
          
          <div className="text-center space-y-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-[#00FF9D]/10 text-[#00FF9D] border border-[#00FF9D]/30">
              <Zap className="w-3.5 h-3.5" /> Enterprise Features
            </div>
            <h2 className="text-3xl font-black text-white tracking-tight">
              Architected for Engineering Excellence
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 max-w-2xl mx-auto">
              Every component is crafted to eliminate academic paperwork, detect attendance risk before exam week, and maintain verifiable records.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            
            <div className="p-6 rounded-2xl bg-[#0B1026] border border-[#1A234A] hover:border-[#00F0FF]/40 transition-all space-y-3">
              <div className="p-3 rounded-xl bg-[#00F0FF]/10 text-[#00F0FF] w-fit border border-[#00F0FF]/20">
                <CalendarCheck2 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-white">Live Attendance Roster</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Faculty can mark classroom attendance with instant Present/Absent toggles, auto-computing course-wise percentages and session tallies.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-[#0B1026] border border-[#1A234A] hover:border-[#B026FF]/40 transition-all space-y-3">
              <div className="p-3 rounded-xl bg-[#B026FF]/10 text-[#B026FF] w-fit border border-[#B026FF]/20">
                <Award className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-white">Automated CIE/SEE Grading</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Evaluates CIE 1, CIE 2, and assignment weights dynamically to generate official VTU letter grades (O to F) and semester SGPA.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-[#0B1026] border border-[#1A234A] hover:border-[#00FF9D]/40 transition-all space-y-3">
              <div className="p-3 rounded-xl bg-[#00FF9D]/10 text-[#00FF9D] w-fit border border-[#00FF9D]/20">
                <Shield className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-white">Shortage Alert Trigger</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Intelligently highlights &lt;75% attendance violations and prescribes the exact number of recovery classes required before examinations.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-[#0B1026] border border-[#1A234A] hover:border-[#387BFF]/40 transition-all space-y-3">
              <div className="p-3 rounded-xl bg-[#387BFF]/10 text-[#387BFF] w-fit border border-[#387BFF]/20">
                <FileSpreadsheet className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-white">1-Click Master Audit Export</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Download comprehensive CSV rosters and printable PDF academic transcripts with institutional letterheads, compliance seals, and signatures.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-[#0B1026] border border-[#1A234A] hover:border-[#FFB800]/40 transition-all space-y-3">
              <div className="p-3 rounded-xl bg-[#FFB800]/10 text-[#FFB800] w-fit border border-[#FFB800]/20">
                <BarChart3 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-white">Telemetry & Domain Radars</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Interactive Chart.js visualizations comparing department attendance and mapping student proficiency radar across technical disciplines.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-[#0B1026] border border-[#1A234A] hover:border-[#FF0055]/40 transition-all space-y-3">
              <div className="p-3 rounded-xl bg-[#FF0055]/10 text-[#FF0055] w-fit border border-[#FF0055]/20">
                <Globe2 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-white">Central Synchronized Store</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Faculty edits and attendance commitments update student and admin views immediately without manual refresh or synchronization lags.
              </p>
            </div>

          </div>

        </section>

        {/* ======================================================== */}
        {/* INSTITUTIONAL METRICS SECTION                            */}
        {/* ======================================================== */}
        <section id="stats" className="p-8 sm:p-12 rounded-3xl bg-gradient-to-r from-[#0B1026] via-[#111836] to-[#0B1026] border border-[#00F0FF]/30 shadow-neon-cyan text-center space-y-6">
          <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Institutional Deployment Metrics
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pt-4">
            <div>
              <div className="text-3xl sm:text-4xl font-black font-mono text-[#00F0FF]">{students.length}</div>
              <div className="text-xs text-slate-400 mt-1 font-semibold">Registered Students</div>
            </div>
            <div>
              <div className="text-3xl sm:text-4xl font-black font-mono text-[#00FF9D]">{subjects.length}</div>
              <div className="text-xs text-slate-400 mt-1 font-semibold">Sem 5 CSE Courses</div>
            </div>
            <div>
              <div className="text-3xl sm:text-4xl font-black font-mono text-[#B026FF]">{teachers.length}</div>
              <div className="text-xs text-slate-400 mt-1 font-semibold">Faculty Mentors</div>
            </div>
            <div>
              <div className="text-3xl sm:text-4xl font-black font-mono text-[#FFB800]">SQLite</div>
              <div className="text-xs text-slate-400 mt-1 font-semibold">Unified DB Sync</div>
            </div>
          </div>
        </section>

        {/* ======================================================== */}
        {/* FOOTER                                                   */}
        {/* ======================================================== */}
        <footer className="pt-12 border-t border-[#1A234A] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400 font-mono">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-[#00F0FF]" />
            <span>Smart Student Tracker System • Autonomous Session 2026</span>
          </div>
          <div className="flex items-center gap-4 text-slate-400">
            <Link to="/dashboard" className="hover:text-[#00F0FF] transition-colors">Dashboard</Link>
            {!isStudentLoggedIn && (
              <Link to="/login" className="hover:text-[#00FF9D] transition-colors">Login Portal</Link>
            )}
            <a href="#pipeline" className="hover:text-white transition-colors">Pipeline</a>
          </div>
        </footer>

      </div>
    </NeonGridBackground>
  );
};

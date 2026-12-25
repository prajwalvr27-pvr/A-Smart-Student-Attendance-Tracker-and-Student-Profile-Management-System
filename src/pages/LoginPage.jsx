import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  Shield,
  GraduationCap,
  UserCheck,
  Eye,
  EyeOff,
  ArrowRight,
  Cpu,
  Sparkles,
  CheckCircle,
  AlertCircle,
  Home,
  Mail,
  UserPlus,
  KeyRound
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { NeonGridBackground } from '../components/common/NeonGridBackground';
import { ThemeToggle } from '../components/common/ThemeToggle';

export const LoginPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login, loginWithGoogle, loginWithOtp, signup, isAuthenticated, authRole } = useApp();
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  // Gmail OAuth 2.0 OTP State
  const [useOtpLogin, setUseOtpLogin] = useState(false);
  const [otpStatus, setOtpStatus] = useState({ mode: 'SIMULATED_DEV', oauthConfigured: false });
  const [otpEmail, setOtpEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [otpDevHint, setOtpDevHint] = useState('');
  const [signupOtpSent, setSignupOtpSent] = useState(false);
  const [signupOtpCode, setSignupOtpCode] = useState('');
  const [signupGmailVerified, setSignupGmailVerified] = useState(false);

  useEffect(() => {
    api.getOtpStatus()
      .then((res) => {
        if (res?.data) setOtpStatus(res.data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const t = setTimeout(() => setOtpCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [otpCooldown]);

  const initialMode = searchParams.get('mode') === 'signup' ? 'signup' : 'login';
  const [authMode, setAuthMode] = useState(initialMode); // 'login' | 'signup'

  const initialRole = searchParams.get('role');
  const [selectedRole, setSelectedRole] = useState(
    initialRole === 'admin' || initialRole === 'teacher' || initialRole === 'student'
      ? initialRole
      : 'student'
  );

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Sign-Up with Gmail state
  const [signupForm, setSignupForm] = useState({
    name: '',
    email: '',
    identifier: '',
    department: 'ISE',
    semester: 5,
    section: 'A',
    phone: '',
    password: '',
    confirmPassword: ''
  });
  const [showSignupPassword, setShowSignupPassword] = useState(false);

  // If a student is already signed in, remove login portal options & redirect directly to their dashboard
  useEffect(() => {
    if (isAuthenticated && authRole === 'student') {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, authRole, navigate]);

  // Update selected role / mode if URL search parameter changes
  useEffect(() => {
    const r = searchParams.get('role');
    if (r === 'admin' || r === 'teacher' || r === 'student') {
      setSelectedRole(r);
    }
    if (searchParams.get('mode') === 'signup') {
      setAuthMode('signup');
    } else if (searchParams.get('mode') === 'login') {
      setAuthMode('login');
    }
  }, [searchParams]);

  // Configurations for each role
  const roleConfigs = {
    admin: {
      title: 'Administrator Portal',
      subtitle: 'Institutional Governance & Academic Audit Oversight',
      inputLabel: 'Admin Name / Username / Email',
      placeholder: 'Admin@123 or admin@college.edu',
      defaultId: 'Admin@123',
      defaultPass: 'Admin@123',
      accentColor: '#00FF9D',
      borderColor: 'border-[#00FF9D]/50 focus:border-[#00FF9D]',
      glowClass: 'shadow-neon-emerald',
      activeTabClass: 'bg-[#00FF9D] text-[#050814] shadow-neon-emerald',
      icon: Shield
    },
    teacher: {
      title: 'Faculty Subject & Classroom Portal',
      subtitle: 'Login with Subject Code (Username = Password) or College Gmail to access all subjects',
      inputLabel: 'Subject Code / College Gmail / Faculty ID',
      placeholder: 'BCS501 or faculty01@sdmit.in',
      defaultId: 'BCS501',
      defaultPass: 'BCS501',
      accentColor: '#B026FF',
      borderColor: 'border-[#B026FF]/50 focus:border-[#B026FF]',
      glowClass: 'shadow-neon-purple',
      activeTabClass: 'bg-[#B026FF] text-white shadow-neon-purple',
      icon: GraduationCap
    },
    student: {
      title: 'Student Academic Portal',
      subtitle: 'Sign in with your @sdmit.in Gmail to load your Attendance, Marks & Activities',
      inputLabel: 'Student Gmail / USN',
      placeholder: '24c01@sdmit.in or 4SU24IS001',
      defaultId: '24c01@sdmit.in',
      defaultPass: 'sdmit.in',
      accentColor: '#00F0FF',
      borderColor: 'border-[#00F0FF]/50 focus:border-[#00F0FF]',
      glowClass: 'shadow-neon-cyan',
      activeTabClass: 'bg-[#00F0FF] text-[#050814] shadow-neon-cyan',
      icon: UserCheck
    }
  };

  const currentConfig = roleConfigs[selectedRole];
  const CurrentIcon = currentConfig.icon;

  // Auto-fill demo credentials
  const handleAutoFill = (roleKey) => {
    setSelectedRole(roleKey);
    const target = roleConfigs[roleKey];
    setIdentifier(target.defaultId);
    setPassword(target.defaultPass);
    setErrorMessage('');
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage('');
    setSuccessMessage('');
    setIsGoogleLoading(true);
    try {
      const userData = await loginWithGoogle(selectedRole);
      setSuccessMessage(`Signed in with Google as ${userData.name} (${userData.email})!`);
      setTimeout(() => navigate('/dashboard'), 300);
    } catch (err) {
      setIsShaking(true);
      setErrorMessage(err?.message || 'Google Sign-In failed.');
      setTimeout(() => setIsShaking(false), 600);
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleSendOtp = async (targetEmail, purpose) => {
    const cleanEmail = String(targetEmail || '').trim().toLowerCase();
    if (!/^[^\s@]+@(gmail\.com|sdmit\.in)$/i.test(cleanEmail)) {
      setErrorMessage('Enter a valid Gmail address (@gmail.com or @sdmit.in) to receive an OTP.');
      return;
    }
    setErrorMessage('');
    setSuccessMessage('');
    setOtpDevHint('');
    setOtpSending(true);
    try {
      const res = await api.sendOtp({ email: cleanEmail, purpose });
      if (purpose === 'LOGIN') setOtpSent(true);
      if (purpose === 'SIGNUP') {
        setSignupOtpSent(true);
        setSignupGmailVerified(false);
      }
      setOtpCooldown(res?.data?.cooldownSeconds || 30);
      setSuccessMessage(res?.message || `OTP sent to ${cleanEmail}!`);
      if (res?.data?.devOtpPreview) {
        setOtpDevHint(`Dev preview OTP (OAuth 2.0 keys not set in .env yet): ${res.data.devOtpPreview}`);
      }
      if (res?.data?.mode) {
        setOtpStatus((prev) => ({ ...prev, mode: res.data.mode, oauthConfigured: res.data.mode === 'OAUTH2_LIVE' }));
      }
    } catch (err) {
      setIsShaking(true);
      setErrorMessage(err?.message || 'Failed to send OTP.');
      setTimeout(() => setIsShaking(false), 600);
    } finally {
      setOtpSending(false);
    }
  };

  const handleVerifySignupOtp = async () => {
    setErrorMessage('');
    try {
      await api.verifyOtp({ email: signupForm.email.trim().toLowerCase(), otp: signupOtpCode.trim(), purpose: 'SIGNUP' });
      setSignupGmailVerified(true);
      setSignupOtpSent(false);
      setOtpDevHint('');
      setSuccessMessage(`Gmail ${signupForm.email.trim().toLowerCase()} verified via OTP!`);
    } catch (err) {
      setErrorMessage(err?.message || 'Invalid OTP code.');
    }
  };

  const handleOtpLoginSubmit = async (e) => {
    e.preventDefault();
    if (!otpSent) {
      await handleSendOtp(otpEmail, 'LOGIN');
      return;
    }
    setErrorMessage('');
    setIsLoading(true);
    try {
      await loginWithOtp(otpEmail.trim().toLowerCase(), otpCode.trim());
      setSuccessMessage('OTP verified! Signing you in...');
      setTimeout(() => navigate('/dashboard'), 300);
    } catch (err) {
      setIsShaking(true);
      setErrorMessage(err?.message || 'OTP verification failed.');
      setTimeout(() => setIsShaking(false), 600);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!identifier.trim() || !password.trim()) {
      setIsShaking(true);
      setErrorMessage('Please fill in both your Gmail/ID and password.');
      setTimeout(() => setIsShaking(false), 600);
      return;
    }

    setIsLoading(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      await login(selectedRole, identifier.trim(), password);
      setIsLoading(false);
      navigate('/dashboard');
    } catch (err) {
      setIsLoading(false);
      setIsShaking(true);
      setErrorMessage(err.message || 'Authentication failed. Please check your credentials.');
      setTimeout(() => setIsShaking(false), 600);
    }
  };

  const handleSignupSubmit = async (e) => {
    e.preventDefault();
    const cleanEmail = signupForm.email.trim().toLowerCase();
    const signupRole = selectedRole === 'teacher' ? 'TEACHER' : 'STUDENT';

    if (!signupForm.name.trim() || signupForm.name.trim().length < 2) {
      setIsShaking(true);
      setErrorMessage('Please enter your full name.');
      setTimeout(() => setIsShaking(false), 600);
      return;
    }

    if (!/^[^\s@]+@(gmail\.com|sdmit\.in)$/i.test(cleanEmail)) {
      setIsShaking(true);
      setErrorMessage('Please enter a valid Gmail address (@gmail.com or @sdmit.in).');
      setTimeout(() => setIsShaking(false), 600);
      return;
    }

    if (!signupForm.password || signupForm.password.length < 6) {
      setIsShaking(true);
      setErrorMessage('Password must be at least 6 characters long.');
      setTimeout(() => setIsShaking(false), 600);
      return;
    }

    if (signupForm.password !== signupForm.confirmPassword) {
      setIsShaking(true);
      setErrorMessage('Passwords do not match.');
      setTimeout(() => setIsShaking(false), 600);
      return;
    }

    setIsLoading(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const created = await signup({
        name: signupForm.name.trim(),
        email: cleanEmail,
        identifier: signupForm.identifier.trim().toUpperCase(),
        role: signupRole,
        department: signupForm.department,
        semester: Number(signupForm.semester) || 5,
        section: signupForm.section.trim().toUpperCase() || 'A',
        phone: signupForm.phone.trim(),
        password: signupForm.password
      });
      setIsLoading(false);
      setSuccessMessage(`Account created for ${created.email}! Redirecting...`);
      setTimeout(() => navigate('/dashboard'), 400);
    } catch (err) {
      setIsLoading(false);
      setIsShaking(true);
      setErrorMessage(err.message || 'Sign-up failed. Please check your details.');
      setTimeout(() => setIsShaking(false), 600);
    }
  };

  return (
    <NeonGridBackground intensity="high">
      <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 lg:p-8">
        
        {/* Main Split-Screen Container */}
        <div className="w-full max-w-5xl rounded-3xl bg-[#0B1026]/90 backdrop-blur-2xl border border-[#1A234A] shadow-[0_0_50px_rgba(0,0,0,0.9)] overflow-hidden grid grid-cols-1 lg:grid-cols-12 transition-all">
          
          {/* Left Column: Cyber Hologram Info (Hidden on Mobile) */}
          <div className="hidden lg:flex lg:col-span-5 relative p-10 flex-col justify-between bg-gradient-to-br from-[#0B1026] via-[#111836] to-[#050814] border-r border-[#1A234A] overflow-hidden">
            
            {/* Ambient background orbs */}
            <div
              className="absolute top-1/4 -left-1/4 w-72 h-72 rounded-full blur-3xl opacity-20 pointer-events-none transition-all duration-700"
              style={{ backgroundColor: currentConfig.accentColor }}
            />

            {/* Top Brand Link */}
            <div>
              <Link to="/" className="flex items-center gap-3 group">
                <div className="w-10 h-10 rounded-xl bg-[#050814] border border-[#00F0FF]/40 flex items-center justify-center text-[#00F0FF] shadow-neon-cyan">
                  <Cpu className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-mono font-black text-white text-base tracking-tight">
                    SMART<span className="text-[#00F0FF]">TRACK</span>
                  </span>
                  <span className="text-[10px] text-slate-400 block font-normal leading-none mt-0.5">
                    SDMIT Academic Intelligence
                  </span>
                </div>
              </Link>

              {/* Dynamic Feature Highlights */}
              <div className="mt-12 space-y-6">
                <div>
                  <div
                    className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold font-mono border"
                    style={{
                      backgroundColor: `${currentConfig.accentColor}15`,
                      color: currentConfig.accentColor,
                      borderColor: `${currentConfig.accentColor}40`
                    }}
                  >
                    <CurrentIcon className="w-4 h-4" />
                    <span>{currentConfig.title}</span>
                  </div>
                  <h3 className="text-xl font-black text-white mt-3 leading-snug">
                    {currentConfig.subtitle}
                  </h3>
                </div>

                <div className="space-y-3 text-xs text-slate-300">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle className="w-4 h-4 flex-shrink-0" style={{ color: currentConfig.accentColor }} />
                    <span>Instant Gmail-verified personalized academic data fetch</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <CheckCircle className="w-4 h-4 flex-shrink-0" style={{ color: currentConfig.accentColor }} />
                    <span>VTU 75% Statutory Attendance Risk Detection</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <CheckCircle className="w-4 h-4 flex-shrink-0" style={{ color: currentConfig.accentColor }} />
                    <span>All Unit Tests, Assignments, IA-1/2/3 Marks, SGPA &amp; CGPA</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Status Ticker */}
            <div className="pt-8 border-t border-[#1A234A] flex items-center justify-between text-[11px] text-slate-400 font-mono">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#00FF9D] animate-ping" />
                <span>Protocol: SDMIT SSO</span>
              </div>
              <Link to="/" className="text-slate-400 hover:text-white flex items-center gap-1 transition-colors">
                <Home className="w-3.5 h-3.5" /> Back Home
              </Link>
            </div>

          </div>

          {/* Right Column: Interactive Login Form */}
          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
            
            {/* Mobile Header Brand */}
            <div className="lg:hidden flex items-center justify-between mb-6">
              <Link to="/" className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#111836] border border-[#00F0FF]/40 flex items-center justify-center text-[#00F0FF]">
                  <Cpu className="w-4 h-4" />
                </div>
                <span className="font-mono font-bold text-white text-sm">
                  SMART<span className="text-[#00F0FF]">TRACK</span>
                </span>
              </Link>
              <div className="flex items-center gap-2">
                <ThemeToggle />
                <Link to="/" className="text-xs text-slate-400 hover:text-white flex items-center gap-1">
                  <Home className="w-3.5 h-3.5" /> Home
                </Link>
              </div>
            </div>

            {/* Desktop Top Row with Theme Toggle & Header Titles */}
            <div className="flex items-start justify-between mb-4">
              <div className="space-y-1">
                <h2 className="text-2xl font-black text-white tracking-tight">
                  {authMode === 'signup' ? 'Create Account with Gmail' : 'Authentication Portal'}
                </h2>
                <p className="text-xs text-slate-400">
                  {authMode === 'signup'
                    ? 'Register your Student or Teacher account using your Gmail (@gmail.com or @sdmit.in).'
                    : 'Select your institutional role to sign in and access your portal.'}
                </p>
              </div>
              <div className="hidden lg:flex items-center gap-2">
                <ThemeToggle />
              </div>
            </div>

            {/* Sign In / Sign Up Mode Switcher */}
            <div className="p-1 rounded-2xl bg-[#050814] border border-[#1A234A] grid grid-cols-2 gap-1 mb-4">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setErrorMessage('');
                  setSuccessMessage('');
                }}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  authMode === 'login'
                    ? 'bg-[#111836] text-white border border-[#00F0FF]/40 shadow-[0_0_12px_rgba(0,240,255,0.2)]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <ArrowRight className="w-3.5 h-3.5 text-[#00F0FF]" />
                <span>Sign In</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('signup');
                  if (selectedRole === 'admin') setSelectedRole('student');
                  setErrorMessage('');
                  setSuccessMessage('');
                }}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  authMode === 'signup'
                    ? 'bg-[#00F0FF] text-[#050814] shadow-neon-cyan'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Sign Up with Gmail</span>
              </button>
            </div>

            {/* 3-Role Switcher (Login) or 2-Role Switcher (Sign Up) */}
            <div className={`p-1 rounded-2xl bg-[#050814] border border-[#1A234A] grid ${authMode === 'signup' ? 'grid-cols-2' : 'grid-cols-3'} gap-1 mb-5`}>
              {authMode === 'login' && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRole('admin');
                    setErrorMessage('');
                  }}
                  className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                    selectedRole === 'admin'
                      ? roleConfigs.admin.activeTabClass
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>Admin</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setSelectedRole('student');
                  setErrorMessage('');
                }}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  selectedRole === 'student'
                    ? roleConfigs.student.activeTabClass
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Student</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedRole('teacher');
                  setErrorMessage('');
                }}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  selectedRole === 'teacher'
                    ? roleConfigs.teacher.activeTabClass
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Teacher</span>
              </button>
            </div>

            {successMessage && (
              <div className="mb-4 p-3 rounded-xl bg-[#00FF9D]/15 border border-[#00FF9D]/40 text-[#00FF9D] text-xs font-semibold flex items-center gap-2">
                <CheckCircle className="w-4 h-4 flex-shrink-0" />
                <span>{successMessage}</span>
              </div>
            )}

            {/* Firebase Google Sign-In Button (Sign In & Sign Up) */}
            <div className="mb-4 space-y-3">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isGoogleLoading || isLoading}
                className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs sm:text-sm flex items-center justify-center gap-2.5 shadow-lg transition-all transform hover:-translate-y-0.5 disabled:opacity-60"
              >
                {isGoogleLoading ? (
                  <span className="w-4 h-4 rounded-full border-2 border-slate-700 border-t-transparent animate-spin" />
                ) : (
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z" />
                    <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z" />
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z" />
                  </svg>
                )}
                <span>
                  {isGoogleLoading
                    ? 'Connecting to Google...'
                    : authMode === 'signup'
                      ? `Sign up with Google (${selectedRole === 'teacher' ? 'Teacher' : 'Student'})`
                      : 'Continue with Google'}
                </span>
              </button>

              <div className="flex items-center gap-3 text-[10px] font-mono uppercase tracking-wider text-slate-500">
                <div className="flex-1 h-px bg-[#1A234A]" />
                <span>or continue with email / id</span>
                <div className="flex-1 h-px bg-[#1A234A]" />
              </div>
            </div>

            {/* SIGN UP WITH GMAIL FORM */}
            {authMode === 'signup' ? (
              <form
                onSubmit={handleSignupSubmit}
                className={`space-y-3.5 ${isShaking ? 'animate-shake' : ''}`}
              >
                <div className="px-3 py-2 rounded-xl bg-[#00F0FF]/10 border border-[#00F0FF]/30 text-[11px] text-[#00F0FF] flex items-center gap-2">
                  <Mail className="w-4 h-4 shrink-0" />
                  <span>Use your personal <strong>@gmail.com</strong> or institutional <strong>@sdmit.in</strong> Gmail address to register &amp; enable instant alerts.</span>
                </div>

                {errorMessage && (
                  <div className="p-3 rounded-xl bg-[#FF0055]/15 border border-[#FF0055]/40 text-[#FF0055] text-xs font-semibold flex items-center gap-2 animate-shake">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="text-slate-300 font-semibold block mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={signupForm.name}
                      onChange={(e) => setSignupForm({ ...signupForm, name: e.target.value })}
                      placeholder="Your Full Name"
                      className={`w-full px-3.5 py-2.5 rounded-xl bg-[#111836] border text-white placeholder-slate-500 focus:outline-none ${currentConfig.borderColor}`}
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-slate-300 font-semibold">Gmail Address *</label>
                      {signupGmailVerified && (
                        <span className="text-[10px] font-bold text-[#00FF9D] flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" /> Verified
                        </span>
                      )}
                    </div>
                    <div className="flex gap-1.5">
                      <input
                        type="email"
                        required
                        value={signupForm.email}
                        onChange={(e) => {
                          setSignupForm({ ...signupForm, email: e.target.value });
                          setSignupGmailVerified(false);
                        }}
                        placeholder="yourname@gmail.com"
                        className={`flex-1 min-w-0 px-3 py-2.5 rounded-xl bg-[#111836] border text-white placeholder-slate-500 focus:outline-none ${currentConfig.borderColor}`}
                      />
                      <button
                        type="button"
                        disabled={otpSending || otpCooldown > 0}
                        onClick={() => handleSendOtp(signupForm.email, 'SIGNUP')}
                        className="px-2.5 py-2 rounded-xl bg-[#00FF9D]/15 hover:bg-[#00FF9D]/30 border border-[#00FF9D]/40 text-[#00FF9D] text-[10px] font-bold whitespace-nowrap disabled:opacity-50"
                      >
                        {otpCooldown > 0 ? `${otpCooldown}s` : signupOtpSent ? 'Resend' : 'Send OTP'}
                      </button>
                    </div>
                  </div>
                </div>

                {signupOtpSent && !signupGmailVerified && (
                  <div className="p-3 rounded-xl bg-[#111836] border border-[#00FF9D]/40 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[#00FF9D] font-semibold flex items-center gap-1.5">
                        <KeyRound className="w-3.5 h-3.5" /> Enter 6-Digit Gmail OTP
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        {otpStatus.mode === 'OAUTH2_LIVE' ? 'OAuth 2.0 Live' : otpStatus.mode}
                      </span>
                    </div>
                    {otpDevHint && (
                      <div className="text-[10px] font-mono text-[#FFB800] bg-[#FFB800]/10 border border-[#FFB800]/30 px-2 py-1 rounded">
                        {otpDevHint}
                      </div>
                    )}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        maxLength={6}
                        value={signupOtpCode}
                        onChange={(e) => setSignupOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="000000"
                        className="flex-1 px-3 py-2 rounded-xl bg-[#050814] border border-[#1A234A] text-white font-mono tracking-[0.35em] text-center focus:outline-none focus:border-[#00FF9D]"
                      />
                      <button
                        type="button"
                        onClick={handleVerifySignupOtp}
                        className="px-4 py-2 rounded-xl bg-[#00FF9D] text-[#050814] font-bold hover:bg-[#31ffb0]"
                      >
                        Verify OTP
                      </button>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="text-slate-300 font-semibold block mb-1">
                      {selectedRole === 'teacher' ? 'Faculty ID (optional)' : 'USN (optional)'}
                    </label>
                    <input
                      type="text"
                      value={signupForm.identifier}
                      onChange={(e) => setSignupForm({ ...signupForm, identifier: e.target.value.toUpperCase() })}
                      placeholder={selectedRole === 'teacher' ? 'Auto: FAC-ISE-XXX' : 'Auto: 4SU24IS0XX'}
                      className={`w-full px-3.5 py-2.5 rounded-xl bg-[#111836] border text-white font-mono placeholder-slate-500 focus:outline-none ${currentConfig.borderColor}`}
                    />
                  </div>
                  <div>
                    <label className="text-slate-300 font-semibold block mb-1">Phone Number (optional)</label>
                    <input
                      type="tel"
                      value={signupForm.phone}
                      onChange={(e) => setSignupForm({ ...signupForm, phone: e.target.value })}
                      placeholder="+91 98765 00000"
                      className={`w-full px-3.5 py-2.5 rounded-xl bg-[#111836] border text-white placeholder-slate-500 focus:outline-none ${currentConfig.borderColor}`}
                    />
                  </div>
                </div>

                <div className={`grid ${selectedRole === 'student' ? 'grid-cols-3' : 'grid-cols-1'} gap-3 text-xs`}>
                  <div>
                    <label className="text-slate-300 font-semibold block mb-1">Department</label>
                    <select
                      value={signupForm.department}
                      onChange={(e) => setSignupForm({ ...signupForm, department: e.target.value })}
                      className={`w-full px-3 py-2.5 rounded-xl bg-[#111836] border text-white focus:outline-none ${currentConfig.borderColor}`}
                    >
                      <option value="ISE">ISE</option>
                      <option value="CSE">CSE</option>
                      <option value="ECE">ECE</option>
                      <option value="AI&DS">AI&amp;DS</option>
                    </select>
                  </div>
                  {selectedRole === 'student' && (
                    <>
                      <div>
                        <label className="text-slate-300 font-semibold block mb-1">Semester</label>
                        <input
                          type="number"
                          min="1"
                          max="8"
                          value={signupForm.semester}
                          onChange={(e) => setSignupForm({ ...signupForm, semester: e.target.value })}
                          className={`w-full px-3 py-2.5 rounded-xl bg-[#111836] border text-white focus:outline-none ${currentConfig.borderColor}`}
                        />
                      </div>
                      <div>
                        <label className="text-slate-300 font-semibold block mb-1">Section</label>
                        <input
                          type="text"
                          maxLength={2}
                          value={signupForm.section}
                          onChange={(e) => setSignupForm({ ...signupForm, section: e.target.value.toUpperCase() })}
                          className={`w-full px-3 py-2.5 rounded-xl bg-[#111836] border text-white focus:outline-none ${currentConfig.borderColor}`}
                        />
                      </div>
                    </>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="text-slate-300 font-semibold block mb-1">Password * (min 6 chars)</label>
                    <div className="relative">
                      <input
                        type={showSignupPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={signupForm.password}
                        onChange={(e) => setSignupForm({ ...signupForm, password: e.target.value })}
                        placeholder="Create password"
                        className={`w-full pl-3.5 pr-9 py-2.5 rounded-xl bg-[#111836] border text-white placeholder-slate-500 focus:outline-none ${currentConfig.borderColor}`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowSignupPassword(!showSignupPassword)}
                        className="absolute right-2.5 top-2.5 text-slate-400 hover:text-white"
                      >
                        {showSignupPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="text-slate-300 font-semibold block mb-1">Confirm Password *</label>
                    <input
                      type={showSignupPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={signupForm.confirmPassword}
                      onChange={(e) => setSignupForm({ ...signupForm, confirmPassword: e.target.value })}
                      placeholder="Re-enter password"
                      className={`w-full px-3.5 py-2.5 rounded-xl bg-[#111836] border text-white placeholder-slate-500 focus:outline-none ${currentConfig.borderColor}`}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full mt-2 py-3 px-6 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all duration-300 transform hover:-translate-y-0.5 disabled:opacity-50"
                  style={{
                    backgroundColor: currentConfig.accentColor,
                    color: selectedRole === 'teacher' ? '#ffffff' : '#050814',
                    boxShadow: `0 0 20px ${currentConfig.accentColor}60`
                  }}
                >
                  {isLoading ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
                      Creating Account...
                    </span>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4" />
                      <span>Sign Up as {selectedRole === 'teacher' ? 'Teacher' : 'Student'} with Gmail</span>
                    </>
                  )}
                </button>

                <div className="text-center text-xs text-slate-400 pt-1">
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('login');
                      setErrorMessage('');
                    }}
                    className="text-[#00F0FF] font-bold hover:underline"
                  >
                    Sign In
                  </button>
                </div>
              </form>
            ) : (
              <>

            {/* 1-Click Demo Auto-Fill Quick Pills */}
            <div className="mb-4 p-3 rounded-xl bg-[#111836]/60 border border-[#1A234A] flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-[#00F0FF]" /> Instant Demo Fill:
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleAutoFill('admin')}
                  className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-[#00FF9D]/10 hover:bg-[#00FF9D]/20 text-[#00FF9D] border border-[#00FF9D]/30 transition-colors"
                >
                  Demo Admin
                </button>
                <button
                  type="button"
                  onClick={() => handleAutoFill('teacher')}
                  className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-[#B026FF]/10 hover:bg-[#B026FF]/20 text-[#B026FF] border border-[#B026FF]/30 transition-colors"
                >
                  Demo Teacher
                </button>
                <button
                  type="button"
                  onClick={() => handleAutoFill('student')}
                  className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-[#00F0FF]/10 hover:bg-[#00F0FF]/20 text-[#00F0FF] border border-[#00F0FF]/30 transition-colors"
                >
                  Demo Student (24c01)
                </button>
              </div>
            </div>

            {selectedRole === 'teacher' && (
              <div className="mb-4 p-3 rounded-xl bg-[#B026FF]/10 border border-[#B026FF]/35 text-[11px] text-slate-200 space-y-2">
                <div className="font-mono text-[#d99bff]">
                  Teachers: Login with <span className="font-bold text-white">Username = Subject Code</span> &amp; <span className="font-bold text-white">Password = Subject Code</span> (or College Gmail <span className="font-bold text-white">faculty01@sdmit.in</span>):
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {['BCS501', 'BCS502', 'BCS503', 'BAIL504', 'BCS515B', 'BIS586', 'BRMK557', 'BCS508'].map(code => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => {
                        setIdentifier(code);
                        setPassword(code);
                        setErrorMessage('');
                      }}
                      className="px-2 py-0.5 rounded-md font-mono font-bold text-[10px] bg-[#050814] hover:bg-[#B026FF] text-[#d99bff] hover:text-white border border-[#B026FF]/40 transition-colors"
                    >
                      {code}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Error Message with Shake */}
            {errorMessage && (
              <div className="mb-4 p-3 rounded-xl bg-[#FF0055]/15 border border-[#FF0055]/40 text-[#FF0055] text-xs font-semibold flex items-center gap-2 animate-shake">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Password vs Gmail OAuth 2.0 OTP Sign-In Toggle */}
            <div className="mb-4 flex items-center justify-between gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  setUseOtpLogin((v) => !v);
                  setOtpSent(false);
                  setOtpCode('');
                  setOtpDevHint('');
                  setErrorMessage('');
                  setSuccessMessage('');
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold border transition-all ${
                  useOtpLogin
                    ? 'bg-[#00FF9D]/15 text-[#00FF9D] border-[#00FF9D]/40'
                    : 'bg-[#111836] text-slate-300 border-[#1A234A] hover:border-[#00FF9D]/40 hover:text-[#00FF9D]'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>{useOtpLogin ? 'Use Password Instead' : 'Sign In with Gmail OTP'}</span>
              </button>
              <span className="text-[10px] font-mono text-slate-400">
                OAuth 2.0: <strong className={otpStatus.oauthConfigured ? 'text-[#00FF9D]' : 'text-[#FFB800]'}>
                  {otpStatus.oauthConfigured ? 'LIVE' : 'DEV MODE'}
                </strong>
              </span>
            </div>

            {useOtpLogin ? (
              <form onSubmit={handleOtpLoginSubmit} className={`space-y-4 ${isShaking ? 'animate-shake' : ''}`}>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300 block">Registered Gmail Address</label>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      required
                      value={otpEmail}
                      onChange={(e) => {
                        setOtpEmail(e.target.value);
                        setOtpSent(false);
                      }}
                      placeholder="yourname@gmail.com or 24c01@sdmit.in"
                      className={`flex-1 px-4 py-3 rounded-xl bg-[#111836] border text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none ${currentConfig.borderColor}`}
                    />
                    <button
                      type="button"
                      disabled={otpSending || otpCooldown > 0}
                      onClick={() => handleSendOtp(otpEmail, 'LOGIN')}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-[#00FF9D]/15 hover:bg-[#00FF9D]/30 border border-[#00FF9D]/40 text-[#00FF9D] whitespace-nowrap disabled:opacity-50"
                    >
                      {otpSending ? 'Sending...' : otpCooldown > 0 ? `Resend (${otpCooldown}s)` : otpSent ? 'Resend OTP' : 'Send OTP'}
                    </button>
                  </div>
                </div>

                {otpDevHint && (
                  <div className="p-2.5 rounded-xl bg-[#FFB800]/10 border border-[#FFB800]/30 text-[#FFB800] text-[11px] font-mono">
                    {otpDevHint}
                  </div>
                )}

                {otpSent && (
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300 block">Enter 6-Digit OTP Code</label>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="000000"
                      className="w-full px-4 py-3 rounded-xl bg-[#111836] border border-[#00FF9D]/50 text-lg font-mono tracking-[0.5em] text-center text-[#00FF9D] placeholder-slate-600 focus:outline-none focus:border-[#00FF9D]"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isLoading || otpSending}
                  className="w-full py-3 px-6 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 bg-[#00FF9D] hover:bg-[#31ffb0] text-[#050814] shadow-neon-emerald transition-all disabled:opacity-50"
                >
                  <KeyRound className="w-4 h-4" />
                  <span>{isLoading ? 'Verifying...' : otpSent ? 'Verify OTP & Sign In' : 'Send 6-Digit OTP'}</span>
                </button>
              </form>
            ) : (
            /* Form */
            <form
              onSubmit={handleSubmit}
              className={`space-y-4 ${isShaking ? 'animate-shake' : ''}`}
            >
              {/* Dynamic Identifier Input */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
                  <span>{currentConfig.inputLabel}</span>
                  <span className="text-[10px] font-mono" style={{ color: currentConfig.accentColor }}>
                    Required
                  </span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={currentConfig.placeholder}
                    className={`w-full px-4 py-3 rounded-xl bg-[#111836] border text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none transition-all ${currentConfig.borderColor}`}
                    style={{
                      boxShadow: identifier ? `0 0 15px ${currentConfig.accentColor}25` : 'none'
                    }}
                  />
                </div>
              </div>

              {/* Password Input with Show/Hide toggle */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-300">
                    Access Password / Passkey
                  </label>
                  <a
                    href="#forgot"
                    onClick={(e) => {
                      e.preventDefault();
                      setErrorMessage(
                        selectedRole === 'student'
                          ? 'Student Password Hint: All registered @sdmit.in student accounts use password "sdmit.in".'
                          : 'Demo Mode: Click "Instant Demo Fill" buttons above to auto-fill verified credentials.'
                      );
                    }}
                    className="text-[10px] text-slate-400 hover:text-white transition-colors"
                  >
                    Password Hint?
                  </a>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={selectedRole === 'student' ? 'Enter password (sdmit.in)' : 'Enter password...'}
                    className={`w-full pl-4 pr-11 py-3 rounded-xl bg-[#111836] border text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none transition-all ${currentConfig.borderColor}`}
                    style={{
                      boxShadow: password ? `0 0 15px ${currentConfig.accentColor}25` : 'none'
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3 text-slate-400 hover:text-white p-0.5 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full mt-2 py-3 px-6 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all duration-300 transform hover:-translate-y-0.5 disabled:opacity-50"
                style={{
                  backgroundColor: currentConfig.accentColor,
                  color: selectedRole === 'teacher' ? '#ffffff' : '#050814',
                  boxShadow: `0 0 20px ${currentConfig.accentColor}60`
                }}
              >
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
                    Fetching Profile &amp; Telemetry...
                  </span>
                ) : (
                  <>
                    <span>Enter {currentConfig.title}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
            )}

            <div className="mt-4 text-center text-xs text-slate-400">
              New here?{' '}
              <button
                type="button"
                onClick={() => {
                  setAuthMode('signup');
                  if (selectedRole === 'admin') setSelectedRole('student');
                  setErrorMessage('');
                  setSuccessMessage('');
                }}
                className="text-[#00F0FF] font-bold hover:underline"
              >
                Sign Up using Gmail
              </button>
            </div>
            </>
            )}

            <div className="mt-5 text-center text-[11px] text-slate-400">
              SDMIT Autonomous Academic Session 2026 • Encrypted Single Sign-On
            </div>

          </div>

        </div>

      </div>
    </NeonGridBackground>
  );
};

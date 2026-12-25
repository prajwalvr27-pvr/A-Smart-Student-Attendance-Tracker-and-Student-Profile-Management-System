import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  CalendarCheck2,
  Award,
  BarChart3,
  Bell,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Database,
  Shield,
  UserCheck,
  CheckCircle2,
  Trash2,
  ExternalLink,
  SlidersHorizontal,
  Home,
  BookOpen,
  Calculator,
  Mail,
  Sparkles
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ThemeToggle } from '../common/ThemeToggle';
import { UserAvatar } from '../common/UserAvatar';

export const FrontendLayout = ({ children }) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const {
    theme,
    role,
    authRole,
    switchRole,
    logout,
    currentStudent,
    currentTeacher,
    lastSyncTime,
    isSyncing,
    notifications,
    markNotificationRead,
    clearNotifications
  } = useApp();

  const location = useLocation();
  const navigate = useNavigate();

  const unreadCount = notifications.filter(n => !n.read).length;

  const handleRoleChange = (newRole) => {
    // Only admin has the authority to switch/inspect/modify other roles
    if (authRole === 'admin' || newRole === authRole) {
      switchRole(newRole);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Dynamic role styling
  const roleStyles = {
    admin: {
      color: '#00FF9D',
      label: 'Admin Portal',
      badge: 'bg-[#00FF9D]/15 text-[#00FF9D] border-[#00FF9D]/30',
      glow: 'shadow-neon-emerald',
      icon: Shield
    },
    teacher: {
      color: '#B026FF',
      label: 'Faculty Portal',
      badge: 'bg-[#B026FF]/15 text-[#B026FF] border-[#B026FF]/30',
      glow: 'shadow-neon-purple',
      icon: GraduationCap
    },
    student: {
      color: '#00F0FF',
      label: 'Student Portal',
      badge: 'bg-[#00F0FF]/15 text-[#00F0FF] border-[#00F0FF]/30',
      glow: 'shadow-neon-cyan',
      icon: UserCheck
    }
  };

  const currentRoleConfig = roleStyles[role] || roleStyles.admin;
  const RoleIcon = currentRoleConfig.icon;

  // Strict Role-Based Navigation Items:
  // Students only see student options; Teachers only see teacher options; Admin has authority over all
  const navItemsByRole = {
    student: [
      { label: 'Student Dashboard', path: '/dashboard', icon: LayoutDashboard, color: '#00F0FF' },
      { label: 'My Classrooms & Notes', path: '/classroom', icon: BookOpen, color: '#B026FF' },
      { label: 'Attendance & SGPA Calculators', path: '/calculators', icon: Calculator, color: '#00FF9D' },
      { label: 'My Alerts & Preferences', path: '/reminders', icon: Bell, color: '#FFB800' }
    ],
    teacher: [
      { label: 'Teacher Dashboard', path: '/dashboard', icon: LayoutDashboard, color: '#B026FF' },
      { label: 'Classroom & Notes Hub', path: '/classroom', icon: BookOpen, color: '#00F0FF' },
      { label: 'Broadcast Reminders', path: '/reminders', icon: Bell, color: '#FFB800' }
    ],
    admin: [
      { label: 'Admin Governance Dashboard', path: '/dashboard', icon: LayoutDashboard, color: '#00FF9D' },
      { label: 'Classrooms Oversight', path: '/classroom', icon: BookOpen, color: '#B026FF' },
      { label: 'Calculator Studio', path: '/calculators', icon: Calculator, color: '#00F0FF' },
      { label: 'System Reminders & Alerts', path: '/reminders', icon: Bell, color: '#FFB800' }
    ]
  };

  const navItems = authRole === 'admin' ? navItemsByRole.admin : (navItemsByRole[role] || navItemsByRole.student);

  return (
    <div className="min-h-screen bg-[#050814] text-slate-100 flex flex-col antialiased selection:bg-[#00F0FF]/30 selection:text-[#00F0FF]">
      
      {/* Top Header */}
      <header className="sticky top-0 z-30 h-16 bg-[#0B1026]/90 backdrop-blur-xl border-b border-[#1A234A] px-4 sm:px-6 flex items-center justify-between">
        
        {/* Left: Brand Logo & Navigation */}
        <div className="flex items-center gap-4">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-[#111836] border border-[#00F0FF]/40 flex items-center justify-center text-[#00F0FF] group-hover:scale-105 transition-all shadow-neon-cyan">
              <span className="font-mono font-black text-sm">ST</span>
            </div>
            <div className="hidden sm:block">
              <span className="font-mono font-bold tracking-tight text-white text-sm">
                SMART<span className="text-[#00F0FF]">TRACK</span>
              </span>
              <span className="text-[10px] text-slate-400 block font-normal leading-none mt-0.5">
                Intelligent Tracker System
              </span>
            </div>
          </Link>

          {authRole !== 'student' && (
            <Link
              to="/"
              className="hidden md:flex items-center gap-1 text-xs text-slate-400 hover:text-white px-2.5 py-1 rounded-lg bg-[#111836]/60 border border-[#1A234A] hover:border-slate-600 transition-all ml-2"
            >
              <Home className="w-3.5 h-3.5 text-[#00F0FF]" />
              <span>Landing Page</span>
            </Link>
          )}

          <Link
            to="/classroom"
            className="hidden xl:flex items-center gap-1 text-xs text-slate-400 hover:text-white px-2.5 py-1 rounded-lg bg-[#111836]/60 border border-[#1A234A] hover:border-[#B026FF]/40 transition-all"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#B026FF]" />
            <span>Classroom Hub</span>
          </Link>
        </div>

        {/* Center: Live Central DB Sync & Instant Role Switcher */}
        <div className="flex items-center gap-3 md:gap-6">
          
          {/* Live Central Database Sync Indicator */}
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#111836]/80 border border-[#1A234A] text-xs">
            <span className="relative flex h-2.5 w-2.5">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${isSyncing ? 'bg-[#00F0FF]' : 'bg-[#00FF9D]'} opacity-75`} />
              <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${isSyncing ? 'bg-[#00F0FF]' : 'bg-[#00FF9D]'}`} />
            </span>
            <Database className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-mono text-[11px] text-slate-300">
              Sync: <span className="text-[#00FF9D] font-semibold">{lastSyncTime}</span>
            </span>
          </div>

          {/* ONLY Admin has authority over all options; Students and Teachers have role-locked badges */}
          {authRole === 'admin' ? (
            <div className="flex items-center p-1 rounded-xl bg-[#050814] border border-[#00FF9D]/40 shadow-neon-emerald">
              <span className="hidden xl:inline text-[10px] font-bold uppercase tracking-wider text-[#00FF9D] px-2 flex items-center gap-1 font-mono">
                <Shield className="w-3.5 h-3.5 text-[#00FF9D]" /> Admin View Control:
              </span>
              <button
                onClick={() => handleRoleChange('admin')}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all ${
                  role === 'admin'
                    ? 'bg-[#00FF9D] text-[#050814] shadow-neon-emerald'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Admin (All Access)
              </button>
              <button
                onClick={() => handleRoleChange('teacher')}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all ${
                  role === 'teacher'
                    ? 'bg-[#B026FF] text-white shadow-neon-purple'
                    : 'text-slate-400 hover:text-[#B026FF]'
                }`}
                title="Inspect Teacher Dashboard View"
              >
                Teacher View
              </button>
              <button
                onClick={() => handleRoleChange('student')}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all ${
                  role === 'student'
                    ? 'bg-[#00F0FF] text-[#050814] shadow-neon-cyan'
                    : 'text-slate-400 hover:text-[#00F0FF]'
                }`}
                title="Inspect Student Dashboard View"
              >
                Student View
              </button>
            </div>
          ) : role === 'teacher' ? (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#111836] border border-[#B026FF]/40 text-xs shadow-[0_0_15px_rgba(176,38,255,0.15)]">
              <GraduationCap className="w-4 h-4 text-[#B026FF]" />
              <span className="font-mono text-xs text-slate-300">
                Faculty Portal: <span className="text-[#B026FF] font-bold">{currentTeacher?.id || 'FAC-ISE-101'}</span>
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#111836] border border-[#00F0FF]/40 text-xs shadow-[0_0_15px_rgba(0,240,255,0.15)]">
              <UserCheck className="w-4 h-4 text-[#00F0FF]" />
              <span className="font-mono text-xs text-slate-300">
                <span className="text-[#00F0FF] font-bold">{currentStudent?.usn || 'Student Portal'}</span>
                {currentStudent?.email && (
                  <span className="hidden md:inline text-slate-400"> • {currentStudent.email}</span>
                )}
              </span>
            </div>
          )}

        </div>

        {/* Right: Theme Toggle, Notifications, User Avatar & Logout */}
        <div className="flex items-center gap-3">
          
          {/* Quick Theme Switcher */}
          <ThemeToggle />

          {/* Notification Bell */}
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative p-2 rounded-xl bg-[#111836] border border-[#1A234A] text-slate-300 hover:text-white hover:border-[#00F0FF]/40 transition-colors"
              title="System Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#FF0055] text-white text-[10px] font-black flex items-center justify-center animate-pulse">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Notification Dropdown Panel */}
            {showNotifications && (
              <div className="absolute right-0 mt-3 w-80 sm:w-96 rounded-2xl bg-[#0B1026] border border-[#1A234A] shadow-2xl z-50 p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-[#1A234A] pb-3">
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-[#00F0FF]" />
                    <span className="font-bold text-sm text-white">Live System Events</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      to="/reminders"
                      onClick={() => setShowNotifications(false)}
                      className="text-[11px] text-[#00F0FF] hover:underline"
                    >
                      View All
                    </Link>
                    {notifications.length > 0 && (
                      <button
                        onClick={clearNotifications}
                        className="text-[11px] text-slate-400 hover:text-[#FF0055] flex items-center gap-1 transition-colors"
                      >
                        <Trash2 className="w-3 h-3" /> Clear
                      </button>
                    )}
                  </div>
                </div>

                <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                  {notifications.length === 0 ? (
                    <div className="text-center py-6 text-xs text-slate-400">
                      No new events recorded.
                    </div>
                  ) : (
                    notifications.map(n => (
                      <div
                        key={n.id}
                        onClick={() => markNotificationRead(n.id)}
                        className={`p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                          n.read
                            ? 'bg-[#111836]/40 border-[#1A234A] text-slate-400'
                            : 'bg-[#111836] border-[#00F0FF]/30 text-slate-200 shadow-[0_0_15px_rgba(0,240,255,0.08)]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className={`font-semibold ${n.read ? 'text-slate-300' : 'text-white'}`}>
                            {n.title}
                          </span>
                          <span className="text-[10px] text-slate-500 font-mono whitespace-nowrap">{n.time}</span>
                        </div>
                        <p className="mt-1 text-[11px] text-slate-400 leading-relaxed">{n.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Active User Avatar & Logout */}
          <div className="flex items-center gap-2.5 pl-2 border-l border-[#1A234A]">
            <UserAvatar
              src={role === 'student' ? currentStudent?.avatar : role === 'teacher' ? currentTeacher?.avatar : null}
              name={role === 'student' ? currentStudent?.name : role === 'teacher' ? currentTeacher?.name : 'Admin@123'}
              role={role}
              size="sm"
            />
            <div className="hidden lg:block text-left">
              <div className="text-xs font-bold text-white leading-tight">
                {role === 'student' ? currentStudent?.name : role === 'teacher' ? currentTeacher?.name : 'Admin@123'}
              </div>
              <div className="text-[10px] text-slate-400 font-mono">
                {role === 'student' ? currentStudent?.usn : role === 'teacher' ? currentTeacher?.id : 'Full Institutional Oversight'}
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="p-2 rounded-xl text-slate-400 hover:text-[#FF0055] hover:bg-[#FF0055]/10 border border-transparent hover:border-[#FF0055]/30 transition-all ml-1"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

        </div>
      </header>

      {/* Main Workspace with Desktop Sidebar + Main Content */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Collapsible Desktop Neon Sidebar */}
        <aside
          className={`hidden lg:flex flex-col bg-[#0B1026] border-r border-[#1A234A] transition-all duration-300 relative ${
            sidebarCollapsed ? 'w-20' : 'w-64'
          }`}
        >
          {/* Active Role Indicator Card */}
          <div className="p-4 border-b border-[#1A234A]">
            <div className={`p-3 rounded-xl border flex items-center gap-3 ${currentRoleConfig.badge}`}>
              <RoleIcon className="w-5 h-5 flex-shrink-0" />
              {!sidebarCollapsed && (
                <div className="overflow-hidden">
                  <div className="text-xs font-black uppercase tracking-wider">{currentRoleConfig.label}</div>
                  <div className="text-[10px] text-slate-400 truncate">
                    {role === 'admin' ? 'Institutional Oversight' : role === 'teacher' ? 'Faculty & Grading' : 'Academic Profile'}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                    isActive
                      ? 'bg-[#111836] text-[#00F0FF] border border-[#00F0FF]/30 shadow-[0_0_15px_rgba(0,240,255,0.1)]'
                      : 'text-slate-400 hover:text-white hover:bg-[#111836]/60 border border-transparent'
                  }`}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" style={{ color: item.color }} />
                  {!sidebarCollapsed && <span>{item.label}</span>}
                </Link>
              );
            })}
          </nav>

          {/* Sidebar Collapse Toggle Button */}
          <div className="p-3 border-t border-[#1A234A] flex justify-end">
            <button
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-[#111836] border border-[#1A234A] transition-colors"
            >
              {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>
        </aside>

        {/* Content Area */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8">
          <div className="max-w-7xl mx-auto space-y-8">
            {authRole === 'admin' && role !== 'admin' && (
              <div className="px-4 py-3 rounded-2xl bg-[#00FF9D]/10 border border-[#00FF9D]/40 flex flex-wrap items-center justify-between gap-3 shadow-[0_0_20px_rgba(0,255,157,0.12)]">
                <div className="flex items-center gap-2.5 text-xs">
                  <Shield className="w-4 h-4 text-[#00FF9D] shrink-0" />
                  <span className="font-bold text-[#00FF9D] uppercase tracking-wider font-mono">
                    Admin Full Access Active
                  </span>
                  <span className="text-slate-200">
                    You are modifying the <strong className="capitalize text-white">{role}</strong> section with full edit, update, delete &amp; action permissions.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleRoleChange('admin')}
                  className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-[#00FF9D] text-[#050814] hover:bg-[#31ffb0] transition-all"
                >
                  Back to Admin Governance
                </button>
              </div>
            )}
            {children}
          </div>
        </main>

      </div>

      {/* Floating Bottom Navigation Bar on Mobile (lg:hidden) */}
      <div className="lg:hidden fixed bottom-3 left-4 right-4 z-40 bg-[#0B1026]/95 backdrop-blur-2xl border border-[#00F0FF]/30 rounded-2xl shadow-[0_0_30px_rgba(0,0,0,0.8)] px-3 py-2 flex items-center justify-around">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center text-[10px] font-semibold transition-colors ${
                isActive ? 'text-[#00F0FF] font-bold' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-5 h-5 mb-0.5" style={{ color: isActive ? item.color : undefined }} />
              <span className="truncate max-w-[70px]">{item.label.split(' ')[0]}</span>
            </Link>
          );
        })}

        {/* Only Admin has the authority to switch/inspect/modify all roles */}
        {authRole === 'admin' && (
          <button
            onClick={() => {
              const nextRole = role === 'admin' ? 'teacher' : role === 'teacher' ? 'student' : 'admin';
              handleRoleChange(nextRole);
            }}
            className="flex flex-col items-center text-[10px] font-bold text-[#00FF9D]"
            title="Admin View Switcher"
          >
            <SlidersHorizontal className="w-5 h-5 mb-0.5 text-[#00FF9D]" />
            <span className="capitalize">{role}</span>
          </button>
        )}
      </div>

    </div>
  );
};

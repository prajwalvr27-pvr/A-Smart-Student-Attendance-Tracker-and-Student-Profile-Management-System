import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Cpu, GraduationCap, ArrowRight, Menu, X, Activity, BookOpen, Calculator, Bell, LogOut, UserCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ThemeToggle } from '../common/ThemeToggle';

export const Navbar = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isAuthenticated, authRole, currentStudent, logout } = useApp();
  const navigate = useNavigate();

  const isStudentLoggedIn = isAuthenticated && authRole === 'student';

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    navigate('/login');
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-40 bg-[#050814]/85 backdrop-blur-xl border-b border-[#1A234A]/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          
          {/* Glowing Brand Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="relative flex items-center justify-center w-11 h-11 rounded-xl bg-[#0B1026] border border-[#00F0FF]/40 shadow-neon-cyan group-hover:scale-105 transition-all duration-300">
              <Cpu className="w-6 h-6 text-[#00F0FF] group-hover:rotate-45 transition-transform duration-500" />
              <div className="absolute inset-0 rounded-xl bg-[#00F0FF]/20 blur-md -z-10 group-hover:blur-lg" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xl font-black tracking-tight text-white font-mono">
                  SMART<span className="text-[#00F0FF]">TRACK</span>
                </span>
                <span className="text-[10px] uppercase font-bold tracking-widest px-1.5 py-0.5 rounded bg-[#00F0FF]/15 text-[#00F0FF] border border-[#00F0FF]/30">
                  AI v2.6
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-medium tracking-wide">
                Intelligent Attendance & Academic Profile System
              </p>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-6 text-xs font-semibold text-slate-300">
            <a href="#pipeline" className="hover:text-[#00F0FF] transition-colors flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-[#00F0FF]" />
              Pipeline
            </a>
            {!isStudentLoggedIn && (
              <a href="#roles" className="hover:text-[#B026FF] transition-colors flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5 text-[#B026FF]" />
                Role Portals
              </a>
            )}
            <Link to="/classroom" className="hover:text-[#00FF9D] transition-colors flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-[#00FF9D]" />
              Classroom & Notes
            </Link>
            <Link to="/calculators" className="hover:text-[#00F0FF] transition-colors flex items-center gap-1.5">
              <Calculator className="w-3.5 h-3.5 text-[#00F0FF]" />
              Calculators Studio
            </Link>
            <Link to="/reminders" className="hover:text-[#FFB800] transition-colors flex items-center gap-1.5">
              <Bell className="w-3.5 h-3.5 text-[#FFB800]" />
              Smart Reminders
            </Link>
          </nav>

          {/* Right Action CTA Buttons */}
          <div className="hidden sm:flex items-center gap-3">
            <ThemeToggle />
            {isStudentLoggedIn ? (
              <>
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-[#050814] bg-[#00F0FF] hover:bg-[#3bf4ff] shadow-neon-cyan transition-all"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>{currentStudent?.name} ({currentStudent?.usn})</span>
                </Link>
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-xl text-slate-300 hover:text-[#FF0055] bg-[#0B1026] border border-[#1A234A] hover:border-[#FF0055]/40 transition-all"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/dashboard"
                  className="px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white bg-[#0B1026] hover:bg-[#111836] border border-[#1A234A] hover:border-[#00F0FF]/40 rounded-xl transition-all"
                >
                  Dashboard
                </Link>
                <Link
                  to="/login?mode=signup"
                  className="px-4 py-2 text-xs font-bold text-[#00FF9D] hover:text-white bg-[#0B1026] hover:bg-[#111836] border border-[#00FF9D]/40 hover:border-[#00FF9D] rounded-xl transition-all"
                >
                  Sign Up
                </Link>
                <Link
                  to="/login"
                  className="relative inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-[#050814] bg-[#00F0FF] hover:bg-[#3bf4ff] shadow-neon-cyan hover:shadow-neon-cyan-lg transition-all duration-300 transform hover:-translate-y-0.5"
                >
                  <span>Login Portal</span>
                  <ArrowRight className="w-4 h-4" />
                  <div className="absolute inset-0 rounded-xl bg-white/20 opacity-0 hover:opacity-100 transition-opacity" />
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button & Quick Theme Toggle */}
          <div className="flex lg:hidden items-center gap-2">
            <ThemeToggle />
            {isStudentLoggedIn ? (
              <Link
                to="/dashboard"
                className="px-3 py-1.5 rounded-lg text-xs font-bold text-[#050814] bg-[#00F0FF]"
              >
                My Profile
              </Link>
            ) : (
              <Link
                to="/login"
                className="px-3 py-1.5 rounded-lg text-xs font-bold text-[#050814] bg-[#00F0FF]"
              >
                Login
              </Link>
            )}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl text-slate-300 hover:text-white bg-[#0B1026] border border-[#1A234A]"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#0B1026]/95 backdrop-blur-2xl border-b border-[#1A234A] px-4 pt-3 pb-6 space-y-3">
          <a
            href="#pipeline"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-200 hover:bg-[#111836] hover:text-[#00F0FF]"
          >
            System Pipeline
          </a>
          {!isStudentLoggedIn && (
            <a
              href="#roles"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-200 hover:bg-[#111836] hover:text-[#B026FF]"
            >
              Role Portals
            </a>
          )}
          <Link
            to="/classroom"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-200 hover:bg-[#111836] hover:text-[#00FF9D]"
          >
            Classroom & Notes Hub
          </Link>
          <Link
            to="/calculators"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-200 hover:bg-[#111836] hover:text-[#00F0FF]"
          >
            Attendance & SGPA Calculators
          </Link>
          <Link
            to="/reminders"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-200 hover:bg-[#111836] hover:text-[#FFB800]"
          >
            Smart Reminders & Gmail Alerts
          </Link>
          <div className="pt-2 flex flex-col gap-2">
            {isStudentLoggedIn ? (
              <>
                <Link
                  to="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2.5 rounded-xl text-sm font-bold bg-[#00F0FF] text-[#050814] shadow-neon-cyan"
                >
                  Open My Student Details
                </Link>
                <button
                  onClick={handleLogout}
                  className="w-full text-center py-2.5 rounded-xl text-sm font-semibold bg-[#111836] text-[#FF0055] border border-[#FF0055]/30"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2.5 rounded-xl text-sm font-semibold bg-[#111836] text-white border border-[#1A234A]"
                >
                  Explore Dashboard
                </Link>
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2.5 rounded-xl text-sm font-bold bg-[#00F0FF] text-[#050814] shadow-neon-cyan"
                >
                  Access Login Portal
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

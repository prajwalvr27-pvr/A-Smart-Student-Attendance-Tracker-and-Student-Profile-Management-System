import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const ThemeToggle = ({ className = '', showLabel = false }) => {
  const { theme, toggleTheme } = useApp();
  const isDark = theme === 'dark';

  return (
    <button
      onClick={toggleTheme}
      type="button"
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      title={`Switch to ${isDark ? 'Light' : 'Dark'} mode`}
      className={`relative inline-flex items-center gap-2 p-2 rounded-xl transition-all duration-300 group ${
        isDark
          ? 'bg-[#111836] hover:bg-[#1a234a] text-[#00F0FF] border border-[#00F0FF]/30 shadow-[0_0_12px_rgba(0,240,255,0.2)]'
          : 'bg-white hover:bg-slate-100 text-amber-500 border border-slate-200 shadow-sm'
      } ${className}`}
    >
      <div className="relative w-5 h-5 flex items-center justify-center">
        {isDark ? (
          <Moon className="w-4 h-4 text-[#00F0FF] group-hover:rotate-12 transition-transform duration-300" />
        ) : (
          <Sun className="w-4 h-4 text-amber-500 group-hover:rotate-45 transition-transform duration-300" />
        )}
      </div>

      {showLabel && (
        <span className="text-xs font-semibold font-mono tracking-wider uppercase">
          {isDark ? 'Dark' : 'Light'}
        </span>
      )}
      
      {/* Subtle indicator dot */}
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          isDark ? 'bg-[#00F0FF] shadow-[0_0_6px_#00F0FF]' : 'bg-amber-500'
        }`}
      />
    </button>
  );
};

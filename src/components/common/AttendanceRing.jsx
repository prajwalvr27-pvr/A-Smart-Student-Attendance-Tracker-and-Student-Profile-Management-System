import React from 'react';

export const AttendanceRing = ({ percentage = 0, size = 120, strokeWidth = 10, label = "Attendance" }) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, percentage));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  // Determine neon color scheme based on attendance threshold
  let strokeColor = '#00FF9D'; // >= 85% Neon Emerald
  let glowColor = 'rgba(0, 255, 157, 0.4)';
  let statusText = 'Eligible';
  let badgeBg = 'bg-[#00FF9D]/10 text-[#00FF9D] border-[#00FF9D]/30';

  if (clamped < 75) {
    strokeColor = '#FF0055'; // < 75% Neon Crimson
    glowColor = 'rgba(255, 0, 85, 0.5)';
    statusText = 'Critical Shortage';
    badgeBg = 'bg-[#FF0055]/10 text-[#FF0055] border-[#FF0055]/30 animate-pulse';
  } else if (clamped < 85) {
    strokeColor = '#FFB800'; // 75-84.9% Amber Warning
    glowColor = 'rgba(255, 184, 0, 0.5)';
    statusText = 'Warning Boundary';
    badgeBg = 'bg-[#FFB800]/10 text-[#FFB800] border-[#FFB800]/30';
  }

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="transform -rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#1A234A"
            strokeWidth={strokeWidth}
            fill="transparent"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="transparent"
            style={{
              transition: 'stroke-dashoffset 1s cubic-bezier(0.4, 0, 0.2, 1)',
              filter: `drop-shadow(0 0 8px ${glowColor})`
            }}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-2xl font-black tracking-tight font-mono text-white">
            {clamped}%
          </span>
          <span className="text-[10px] uppercase font-semibold text-slate-400 tracking-wider">
            {label}
          </span>
        </div>
      </div>

      <div className={`mt-2 text-xs font-semibold px-2.5 py-0.5 rounded-full border ${badgeBg}`}>
        {statusText}
      </div>
    </div>
  );
};

import React from 'react';
import { UserCheck, GraduationCap, Shield, User } from 'lucide-react';

export const UserAvatar = ({
  src,
  name = '',
  role = 'student',
  size = 'md',
  className = '',
  showRoleBadge = false
}) => {
  // Size mapping
  const sizeClasses = {
    xs: 'w-6 h-6 text-[10px]',
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-14 h-14 text-lg',
    xl: 'w-24 h-24 sm:w-28 sm:h-28 text-2xl font-black'
  };

  const iconSizes = {
    xs: 'w-3 h-3',
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-7 h-7',
    xl: 'w-12 h-12'
  };

  // Derive clean 2-letter initials from name
  const getInitials = (n) => {
    if (!n || typeof n !== 'string') return role === 'admin' ? 'AD' : role === 'teacher' ? 'FC' : 'ST';
    const parts = n.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const initials = getInitials(name);

  // Role styling themes
  const roleStyles = {
    admin: {
      border: 'border-[#00FF9D]/60',
      bg: 'bg-gradient-to-br from-[#0B1026] via-[#111836] to-[#00FF9D]/20',
      text: 'text-[#00FF9D]',
      glow: 'shadow-[0_0_15px_rgba(0,255,157,0.3)]',
      Icon: Shield,
      badgeBg: 'bg-[#00FF9D] text-[#050814]'
    },
    teacher: {
      border: 'border-[#B026FF]/60',
      bg: 'bg-gradient-to-br from-[#0B1026] via-[#111836] to-[#B026FF]/20',
      text: 'text-[#B026FF]',
      glow: 'shadow-[0_0_15px_rgba(176,38,255,0.3)]',
      Icon: GraduationCap,
      badgeBg: 'bg-[#B026FF] text-white'
    },
    student: {
      border: 'border-[#00F0FF]/60',
      bg: 'bg-gradient-to-br from-[#0B1026] via-[#111836] to-[#00F0FF]/20',
      text: 'text-[#00F0FF]',
      glow: 'shadow-[0_0_15px_rgba(0,240,255,0.3)]',
      Icon: UserCheck,
      badgeBg: 'bg-[#00F0FF] text-[#050814]'
    }
  };

  const style = roleStyles[role] || roleStyles.student;
  const RoleIcon = style.Icon;

  // If a valid image URL is passed (and not an old mock placeholder)
  const hasValidImage = src && typeof src === 'string' && src.startsWith('http') && !src.includes('unsplash.com');

  return (
    <div className={`relative inline-flex items-center justify-center flex-shrink-0 ${className}`}>
      {hasValidImage ? (
        <img
          src={src}
          alt={name || 'User'}
          className={`${sizeClasses[size] || sizeClasses.md} rounded-2xl object-cover border-2 ${style.border} ${style.glow}`}
        />
      ) : (
        <div
          className={`${sizeClasses[size] || sizeClasses.md} rounded-2xl flex items-center justify-center border-2 ${style.border} ${style.bg} ${style.text} ${style.glow} font-mono font-bold tracking-wider select-none`}
          title={name || role}
        >
          {size === 'xl' || size === 'lg' ? (
            <div className="flex flex-col items-center justify-center gap-1">
              <RoleIcon className={iconSizes[size]} />
              <span className="text-xs font-mono font-black">{initials}</span>
            </div>
          ) : (
            <span>{initials}</span>
          )}
        </div>
      )}

      {showRoleBadge && (
        <div
          className={`absolute -bottom-1 -right-1 px-1.5 py-0.2 rounded-full text-[9px] font-black uppercase ${style.badgeBg} border border-[#050814] shadow-sm`}
        >
          {role === 'admin' ? 'Admin' : role === 'teacher' ? 'Faculty' : 'Student'}
        </div>
      )}
    </div>
  );
};

import React, { useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';

export const NeonGridBackground = ({ children, intensity = 'normal' }) => {
  const canvasRef = useRef(null);
  const { theme } = useApp();
  const isLight = theme === 'light';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationFrameId;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    window.addEventListener('resize', handleResize);

    // Particle nodes for floating cyber network
    const particleCount = intensity === 'high' ? 45 : 30;
    const particles = [];
    const colors = isLight
      ? ['#0284C7', '#8B5CF6', '#10B981', '#3B82F6']
      : ['#00F0FF', '#B026FF', '#00FF9D', '#387BFF'];

    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.7,
        vy: (Math.random() - 0.5) * 0.7,
        radius: Math.random() * 2 + 1,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: isLight ? Math.random() * 0.4 + 0.15 : Math.random() * 0.5 + 0.2
      });
    }

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // Draw subtle connecting cyber lines
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < 140) {
            const lineAlpha = (1 - dist / 140) * (isLight ? 0.15 : 0.22);
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.strokeStyle = isLight ? `rgba(2, 132, 199, ${lineAlpha})` : `rgba(0, 240, 255, ${lineAlpha})`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }
      }

      // Update & draw particles
      particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.shadowBlur = isLight ? 6 : 12;
        ctx.shadowColor = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.fill();
        ctx.globalAlpha = 1.0;
        ctx.shadowBlur = 0;
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [intensity, isLight]);

  return (
    <div className={`relative min-h-screen w-full transition-colors duration-300 ${isLight ? 'bg-[#F8FAFC]' : 'bg-[#050814]'} overflow-hidden`}>
      {/* 3D Perspective Cyber Grid Plane */}
      <div 
        className={`absolute inset-0 pointer-events-none transition-opacity duration-300 ${isLight ? 'opacity-35' : 'opacity-25'} z-0`}
        style={{
          backgroundImage: isLight
            ? `
                linear-gradient(to right, rgba(2, 132, 199, 0.1) 1px, transparent 1px),
                linear-gradient(to bottom, rgba(139, 92, 246, 0.1) 1px, transparent 1px)
              `
            : `
                linear-gradient(to right, rgba(0, 240, 255, 0.12) 1px, transparent 1px),
                linear-gradient(to bottom, rgba(176, 38, 255, 0.12) 1px, transparent 1px)
              `,
          backgroundSize: '55px 55px',
          maskImage: 'radial-gradient(ellipse at center, rgba(0,0,0,1) 30%, rgba(0,0,0,0) 80%)',
          WebkitMaskImage: 'radial-gradient(ellipse at center, rgba(0,0,0,1) 30%, rgba(0,0,0,0) 80%)'
        }}
      />

      {/* Floating Radial Neon Orbs */}
      <div className={`absolute top-[-10%] left-[-5%] w-[550px] h-[550px] rounded-full ${isLight ? 'bg-cyan-400/10' : 'bg-[#00F0FF]/15'} blur-[120px] pointer-events-none animate-pulse-glow`} />
      <div className={`absolute bottom-[5%] right-[-5%] w-[600px] h-[600px] rounded-full ${isLight ? 'bg-purple-400/10' : 'bg-[#B026FF]/15'} blur-[140px] pointer-events-none animate-pulse-glow`} style={{ animationDelay: '1.5s' }} />
      <div className={`absolute top-[35%] right-[20%] w-[400px] h-[400px] rounded-full ${isLight ? 'bg-emerald-400/10' : 'bg-[#00FF9D]/10'} blur-[110px] pointer-events-none animate-float`} />
      <div className={`absolute bottom-[25%] left-[15%] w-[350px] h-[350px] rounded-full ${isLight ? 'bg-blue-400/10' : 'bg-[#387BFF]/12'} blur-[100px] pointer-events-none animate-float`} style={{ animationDelay: '2.5s' }} />

      {/* Dynamic Cyber Particle Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none z-0" />

      {/* Content wrapper */}
      <div className="relative z-10 w-full">
        {children}
      </div>
    </div>
  );
};

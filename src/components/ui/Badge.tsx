import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'accent' | 'neutral' | 'warning' | 'danger' | 'info' | 'violet';
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({ children, variant = 'neutral', className = '' }) => {
  const styles: Record<NonNullable<BadgeProps['variant']>, string> = {
    accent: 'bg-accent/15 text-accent-bright border-accent/35',
    neutral: 'bg-white/5 text-zinc-300 border-white/10',
    warning: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    danger: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
    info: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35',
    violet: 'bg-violet-500/15 text-violet-300 border-violet-500/35',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${styles[variant]} ${className}`}
    >
      {children}
    </span>
  );
};

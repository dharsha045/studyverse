import React from 'react';

interface ProgressBarProps {
  value: number; // 0..100
  color?: string;
  height?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
  showGlow?: boolean;
  label?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  color,
  height = 'sm',
  className = '',
  showGlow = true,
  label,
}) => {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  const hClass = {
    xs: 'h-1',
    sm: 'h-2',
    md: 'h-2.5',
    lg: 'h-3.5',
  }[height];

  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={`w-full overflow-hidden rounded-full bg-white/[0.06] border border-white/[0.05] ${hClass} ${className}`}
    >
      <div
        className="h-full rounded-full transition-all duration-500 ease-out"
        style={{
          width: `${clamped}%`,
          background: color
            ? `linear-gradient(90deg, ${color}cc, ${color})`
            : 'linear-gradient(90deg, rgb(var(--accent-dim-rgb)), rgb(var(--accent-bright-rgb)))',
          boxShadow: showGlow
            ? color
              ? `0 0 12px ${color}80`
              : '0 0 14px rgb(var(--accent-rgb) / 0.55)'
            : undefined,
        }}
      />
    </div>
  );
};

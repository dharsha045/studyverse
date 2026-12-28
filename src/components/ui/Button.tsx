import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
  size?: 'sm' | 'md' | 'lg' | 'icon';
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}) => {
  const variantClasses: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary: 'btn-hud-primary',
    secondary:
      'bg-zinc-900/90 text-zinc-100 border border-white/10 hover:border-accent/40 hover:bg-zinc-800/90 active:scale-[0.985]',
    outline:
      'bg-transparent text-accent-bright border border-accent/40 hover:bg-accent/10 hover:border-accent/70 active:scale-[0.985]',
    ghost: 'bg-transparent text-zinc-300 border border-transparent hover:text-zinc-100 hover:bg-white/5',
    danger:
      'bg-rose-500/15 text-rose-300 border border-rose-500/35 hover:bg-rose-500/25 hover:border-rose-400/60 active:scale-[0.985]',
  };

  const sizeClasses: Record<NonNullable<ButtonProps['size']>, string> = {
    sm: 'px-3 py-1.5 text-xs rounded-lg gap-1.5',
    md: 'px-4 py-2 text-sm rounded-xl gap-2',
    lg: 'px-5 py-2.5 text-sm rounded-xl gap-2 font-semibold',
    icon: 'h-9 w-9 rounded-xl p-0',
  };

  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center font-medium transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 disabled:opacity-45 disabled:cursor-not-allowed ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...props}
    />
  );
};

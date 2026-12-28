import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  glow?: boolean;
  interactive?: boolean;
  corner?: boolean;
  padded?: boolean;
}

export const Card: React.FC<CardProps> = ({
  glow = false,
  interactive = false,
  corner = false,
  padded = true,
  className = '',
  children,
  ...props
}) => {
  return (
    <div
      className={`hud-panel ${glow ? 'hud-panel-glow' : ''} ${interactive ? 'hud-panel-interactive' : ''} ${corner ? 'hud-corner' : ''} ${padded ? 'p-4 sm:p-5' : ''} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

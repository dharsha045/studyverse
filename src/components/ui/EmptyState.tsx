import React from 'react';
import { Button } from './Button';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  compact = false,
}) => {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center ${compact ? 'py-7 px-4' : 'py-12 px-6'} rounded-2xl border border-dashed border-accent/20 bg-black/25`}
    >
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/10 border border-accent/25 text-accent-bright">
        {icon}
      </div>
      <h3 className="text-sm sm:text-base font-semibold text-zinc-100">{title}</h3>
      <p className="mt-1 max-w-sm text-xs sm:text-sm text-zinc-400 leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <Button variant="primary" size="sm" onClick={onAction} className="mt-4">
          {actionLabel}
        </Button>
      )}
    </div>
  );
};

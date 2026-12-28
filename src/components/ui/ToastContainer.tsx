import React from 'react';
import { AlertTriangle, CheckCircle2, Info, Sparkles, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant?: 'success' | 'info' | 'warning' | 'error' | 'xp';
}

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed right-3 top-3 sm:right-5 sm:top-5 z-[60] flex w-[calc(100vw-1.5rem)] max-w-sm flex-col gap-2 pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((t) => {
        const variant = t.variant ?? 'info';
        const styles = {
          success: 'border-accent/45 bg-obsidian-900/95 text-emerald-100',
          xp: 'border-accent-bright/60 bg-obsidian-900/95 text-accent-bright shadow-glow',
          info: 'border-cyan-500/40 bg-obsidian-900/95 text-cyan-100',
          warning: 'border-amber-500/45 bg-obsidian-900/95 text-amber-100',
          error: 'border-rose-500/50 bg-obsidian-900/95 text-rose-100',
        }[variant];
        const Icon = {
          success: CheckCircle2,
          xp: Sparkles,
          info: Info,
          warning: AlertTriangle,
          error: AlertTriangle,
        }[variant];

        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 backdrop-blur-md shadow-2xl animate-slide-up ${styles}`}
          >
            <Icon className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold leading-snug">{t.title}</div>
              {t.description && (
                <div className="mt-0.5 text-xs text-zinc-300 leading-snug">{t.description}</div>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              aria-label="Dismiss notification"
              className="rounded-md p-0.5 text-zinc-400 hover:bg-white/10 hover:text-white transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

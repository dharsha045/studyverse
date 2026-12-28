import React from 'react';
import { Award, Sparkles } from 'lucide-react';
import { getRankTitle } from '../../lib/progression';
import { Button } from './Button';

interface LevelUpOverlayProps {
  level: number | null;
  onClose: () => void;
}

export const LevelUpOverlay: React.FC<LevelUpOverlayProps> = ({ level, onClose }) => {
  if (level === null) return null;
  const rank = getRankTitle(level);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={`Level up to Level ${level}`}
    >
      <div className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={onClose} />
      <div className="relative z-10 w-full max-w-sm rounded-3xl border border-accent-bright/60 bg-gradient-to-b from-[#0b1f18] to-[#040807] p-7 text-center shadow-glow-strong animate-level-pop overflow-hidden">
        <div
          className="pointer-events-none absolute -inset-24 opacity-25"
          style={{
            background:
              'radial-gradient(circle at center, rgb(var(--accent-bright-rgb)), transparent 55%)',
          }}
        />
        <div className="relative">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-accent-bright/60 bg-accent/20 text-accent-bright shadow-glow">
            <Award className="h-9 w-9" />
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/15 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-accent-bright">
            <Sparkles className="h-3.5 w-3.5" />
            Level Up
          </div>
          <div className="mt-3 font-mono text-6xl font-black tracking-tighter text-white text-accent-glow">
            {level}
          </div>
          <p className="mt-2 text-sm text-zinc-300">
            Rank unlocked: <span className="font-semibold text-accent-bright">{rank}</span>
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            Your consistency is forging real mastery. Keep pushing forward.
          </p>
          <Button variant="primary" size="lg" onClick={onClose} className="mt-6 w-full">
            Continue Mission
          </Button>
        </div>
      </div>
    </div>
  );
};

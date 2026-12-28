import React, { useMemo, useState } from 'react';
import { Award, Flame, Lock, Sparkles, Trophy, Zap } from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { ProgressBar } from '../components/ui/ProgressBar';
import { SubjectIcon } from '../components/ui/SubjectIcon';
import { useStudyverse } from '../context/StudyverseContext';
import { formatShortDate } from '../lib/dates';
import { totalXpForLevel } from '../lib/progression';

const RANK_MILESTONES = [
  { level: 1, title: 'Initiate' },
  { level: 4, title: 'Apprentice' },
  { level: 8, title: 'Tactician' },
  { level: 12, title: 'Architect' },
  { level: 18, title: 'Vanguard' },
  { level: 25, title: 'Ascendant' },
  { level: 35, title: 'Mythic Scholar' },
  { level: 50, title: 'Grandmaster' },
];

const RARITY_STYLES = {
  common: { border: 'border-zinc-500/30', text: 'text-zinc-300', badge: 'neutral' as const },
  rare: { border: 'border-cyan-500/40', text: 'text-cyan-300', badge: 'info' as const },
  epic: { border: 'border-violet-500/45', text: 'text-violet-300', badge: 'violet' as const },
  legendary: { border: 'border-amber-500/50', text: 'text-amber-300', badge: 'warning' as const },
};

export const ProgressionPage: React.FC = () => {
  const { progression, achievementProgress, xpLedger, profile } = useStudyverse();
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const unlockedCount = useMemo(() => achievementProgress.filter((a) => a.unlocked).length, [achievementProgress]);
  const filteredBadges = useMemo(
    () =>
      categoryFilter === 'all'
        ? achievementProgress
        : achievementProgress.filter((a) => a.definition.category === categoryFilter),
    [achievementProgress, categoryFilter],
  );

  const recentXp = useMemo(() => xpLedger.slice(0, 20), [xpLedger]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">RPG Progression</h1>
        <p className="text-xs sm:text-sm text-zinc-400">
          Level curve, unlockable rank milestones, achievement badges, and verifiable XP ledger.
        </p>
      </div>

      {/* Rank Banner */}
      <Card glow corner className="p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-accent-bright/50 bg-accent/15 text-accent-bright shadow-glow">
              <span className="font-mono text-2xl font-black">{progression.level}</span>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-black text-white">{profile.username}</h2>
                <Badge variant="accent">
                  <Sparkles className="h-3 w-3" />
                  {progression.title}
                </Badge>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-zinc-400 tabular-nums">
                <span className="text-accent-bright font-bold">
                  {progression.totalXp.toLocaleString()} total XP
                </span>
                <span className="inline-flex items-center gap-1 text-amber-300">
                  <Flame className="h-3.5 w-3.5" />
                  {progression.currentStreak}d streak (best {progression.longestStreak}d)
                </span>
                <span className="inline-flex items-center gap-1 text-violet-300">
                  <Trophy className="h-3.5 w-3.5" />
                  {unlockedCount}/{achievementProgress.length} badges
                </span>
              </div>
            </div>
          </div>
          <div className="md:w-80 space-y-1.5">
            <div className="flex justify-between font-mono text-xs tabular-nums">
              <span className="text-zinc-400">Level {progression.level + 1} progress</span>
              <span className="text-accent-bright font-bold">{progression.progressPercent}%</span>
            </div>
            <ProgressBar value={progression.progressPercent} height="md" />
            <div className="text-[11px] font-mono text-zinc-500 text-right tabular-nums">
              {progression.nextLevelXp - progression.currentLevelXp} XP remaining
            </div>
          </div>
        </div>
      </Card>

      {/* Rank Milestones */}
      <Card>
        <h2 className="flex items-center gap-2 text-base font-bold text-zinc-100 mb-4">
          <Award className="h-5 w-5 text-accent-bright" />
          Rank Milestones
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {RANK_MILESTONES.map((m) => {
            const reached = progression.level >= m.level;
            return (
              <div
                key={m.level}
                className={`rounded-xl border p-3 text-center transition-all ${
                  reached
                    ? 'border-accent/45 bg-accent/10 shadow-[0_0_16px_-8px_rgb(var(--accent-rgb))]'
                    : 'border-white/[0.06] bg-black/25 opacity-55'
                }`}
              >
                <div className="font-mono text-sm font-black text-white">LV {m.level}</div>
                <div className={`mt-0.5 text-[11px] font-semibold truncate ${reached ? 'text-accent-bright' : 'text-zinc-400'}`}>
                  {m.title}
                </div>
                <div className="mt-1 font-mono text-[10px] text-zinc-500 tabular-nums">
                  {totalXpForLevel(m.level).toLocaleString()} XP
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Achievements */}
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h2 className="flex items-center gap-2 text-base font-bold text-zinc-100">
            <Trophy className="h-5 w-5 text-amber-400" />
            Achievement Badges ({unlockedCount}/{achievementProgress.length})
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {['all', 'focus', 'missions', 'streaks', 'subjects', 'levels'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold capitalize transition-all ${
                  categoryFilter === cat
                    ? 'border-accent/50 bg-accent/15 text-accent-bright'
                    : 'border-white/10 bg-white/[0.02] text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {filteredBadges.map(({ definition, current, percent, unlocked, unlockedAt }) => {
            const style = RARITY_STYLES[definition.rarity];
            return (
              <div
                key={definition.id}
                className={`rounded-2xl border p-4 flex flex-col gap-3 transition-all ${
                  unlocked ? `${style.border} bg-white/[0.03]` : 'border-white/[0.06] bg-black/30 opacity-65'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl border ${
                      unlocked
                        ? `${style.border} bg-accent/15 ${style.text}`
                        : 'border-white/10 bg-white/5 text-zinc-500'
                    }`}
                  >
                    {unlocked ? <SubjectIcon name={definition.icon} className="h-5 w-5" /> : <Lock className="h-4 w-4" />}
                  </div>
                  <Badge variant={style.badge}>{definition.rarity}</Badge>
                </div>
                <div>
                  <div className="text-sm font-bold text-zinc-100">{definition.name}</div>
                  <p className="mt-0.5 text-xs text-zinc-400 leading-snug">{definition.description}</p>
                </div>
                <div className="mt-auto space-y-1.5">
                  <ProgressBar value={percent} height="xs" showGlow={unlocked} />
                  <div className="flex items-center justify-between font-mono text-[10px] tabular-nums">
                    <span className="text-zinc-400">
                      {unlocked
                        ? unlockedAt
                          ? `Unlocked ${formatShortDate(unlockedAt.slice(0, 10))}`
                          : 'Unlocked'
                        : `${current} / ${definition.target}`}
                    </span>
                    <span className="text-accent-bright font-bold">+{definition.xpReward} XP</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* XP Ledger Audit Log */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <h2 className="flex items-center gap-2 text-base font-bold text-zinc-100">
            <Zap className="h-5 w-5 text-accent-bright" />
            XP Ledger (Audit Log)
          </h2>
          <Badge variant="neutral">{xpLedger.length} entries</Badge>
        </div>
        {recentXp.length === 0 ? (
          <p className="text-xs text-zinc-500 rounded-xl border border-dashed border-white/10 p-5 text-center">
            No XP transactions recorded yet. Every focus session, mission, streak bonus, and badge is logged here with duplicate protection.
          </p>
        ) : (
          <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
            {recentXp.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.05] bg-white/[0.015] px-3 py-2 text-xs"
              >
                <div className="min-w-0 flex items-center gap-2">
                  <Badge
                    variant={
                      entry.sourceType === 'mission'
                        ? 'accent'
                        : entry.sourceType === 'session'
                          ? 'info'
                          : entry.sourceType === 'achievement'
                            ? 'violet'
                            : 'warning'
                    }
                  >
                    {entry.sourceType}
                  </Badge>
                  <span className="text-zinc-200 truncate">{entry.label}</span>
                </div>
                <div className="shrink-0 flex items-center gap-3 font-mono tabular-nums">
                  <span className="text-[11px] text-zinc-500">{formatShortDate(entry.localDate)}</span>
                  <span className="font-bold text-accent-bright">+{entry.amount} XP</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

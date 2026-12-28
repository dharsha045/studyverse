import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  Check,
  Clock,
  Flame,
  Gamepad2,
  Pencil,
  Plus,
  Sparkles,
  Swords,
  Target,
  Timer,
  Trophy,
  Zap,
} from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { ProgressBar } from '../components/ui/ProgressBar';
import { SubjectIcon } from '../components/ui/SubjectIcon';
import { useStudyverse } from '../context/StudyverseContext';
import { formatMinutes, formatRelativeDate, formatTime12h } from '../lib/dates';
import { isMissionCompletedInCurrentCycle } from '../lib/recurrence';

const PRIORITY_BADGE = {
  low: 'neutral',
  medium: 'info',
  high: 'warning',
  critical: 'danger',
} as const;

export const DashboardPage: React.FC = () => {
  const {
    profile,
    updateProfile,
    progression,
    studyTotals,
    subjects,
    subjectStats,
    missions,
    missionCompletions,
    calendarEvents,
    gamingSessions,
    todayKey,
    setRoute,
    completeMission,
    achievementProgress,
  } = useStudyverse();

  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(profile.username);
  const [goalInput, setGoalInput] = useState(String(profile.dailyGoalMinutes));
  const [completingId, setCompletingId] = useState<string | null>(null);

  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);

  const activeMissions = useMemo(
    () =>
      missions
        .filter((m) => !m.archived && !isMissionCompletedInCurrentCycle(m, todayKey))
        .sort((a, b) => {
          const rank = { critical: 0, high: 1, medium: 2, low: 3 };
          if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate);
          if (a.dueDate && !b.dueDate) return -1;
          if (!a.dueDate && b.dueDate) return 1;
          return rank[a.priority] - rank[b.priority];
        }),
    [missions, todayKey],
  );

  const upcomingDeadlines = useMemo(() => {
    const items: {
      id: string;
      title: string;
      date: string;
      time: string | null;
      kind: 'mission' | 'event';
      meta: string;
      urgent: boolean;
    }[] = [];

    for (const m of activeMissions) {
      if (!m.dueDate) continue;
      items.push({
        id: `m-${m.id}`,
        title: m.title,
        date: m.dueDate,
        time: m.dueTime,
        kind: 'mission',
        meta: `+${m.xpReward} XP`,
        urgent: m.dueDate <= todayKey,
      });
    }
    for (const e of calendarEvents) {
      if (e.date < todayKey) continue;
      items.push({
        id: `e-${e.id}`,
        title: e.title,
        date: e.date,
        time: e.startTime,
        kind: 'event',
        meta: e.type,
        urgent: e.date === todayKey,
      });
    }
    return items.sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? '').localeCompare(b.time ?? '')).slice(0, 5);
  }, [activeMissions, calendarEvents, todayKey]);

  const dailyGoalPct =
    profile.dailyGoalMinutes > 0
      ? Math.min(100, Math.round((studyTotals.todayMinutes / profile.dailyGoalMinutes) * 100))
      : 0;

  const todayGamingMins = useMemo(
    () => gamingSessions.filter((g) => g.date === todayKey).reduce((s, g) => s + g.durationMinutes, 0),
    [gamingSessions, todayKey],
  );

  const unlockedCount = useMemo(() => achievementProgress.filter((a) => a.unlocked).length, [achievementProgress]);
  const todayCompletedMissions = useMemo(
    () => missionCompletions.filter((c) => c.localDate === todayKey).length,
    [missionCompletions, todayKey],
  );

  const handleSaveProfileQuick = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim();
    const goal = Math.max(5, Math.min(1440, Number.parseInt(goalInput, 10) || 120));
    if (!cleaned) return;
    await updateProfile({ username: cleaned, dailyGoalMinutes: goal });
    setEditingName(false);
  };

  const handleQuickComplete = async (id: string) => {
    setCompletingId(id);
    try {
      await completeMission(id);
    } finally {
      setCompletingId(null);
    }
  };

  const topSubjects = useMemo(
    () => [...subjectStats].sort((a, b) => b.totalMinutes - a.totalMinutes).slice(0, 4),
    [subjectStats],
  );

  return (
    <div className="space-y-5">
      {/* Hero Operator Card */}
      <Card glow corner className="p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <div
              className="flex h-14 w-14 sm:h-16 sm:w-16 shrink-0 items-center justify-center rounded-2xl border shadow-glow"
              style={{
                borderColor: `${profile.avatarColor}88`,
                backgroundColor: `${profile.avatarColor}1f`,
                color: profile.avatarColor,
              }}
            >
              <SubjectIcon name={profile.avatarIcon} className="h-7 w-7 sm:h-8 sm:w-8" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white truncate">
                  {profile.username}
                </h1>
                <button
                  type="button"
                  onClick={() => {
                    setNameInput(profile.username);
                    setGoalInput(String(profile.dailyGoalMinutes));
                    setEditingName(true);
                  }}
                  aria-label="Edit username and daily goal"
                  className="rounded-lg p-1 text-zinc-500 hover:text-accent-bright hover:bg-accent/10 transition-colors"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <Badge variant="accent">
                  <Sparkles className="h-3 w-3" />
                  LV {progression.level} • {progression.title}
                </Badge>
              </div>
              <p className="mt-1 text-xs sm:text-sm text-zinc-400 truncate">{profile.bio}</p>
              <div className="mt-3 max-w-md space-y-1.5">
                <div className="flex items-center justify-between font-mono text-[11px] tabular-nums">
                  <span className="text-accent-bright font-semibold">
                    {progression.currentLevelXp} / {progression.nextLevelXp} XP
                  </span>
                  <span className="text-zinc-500">
                    Total: {progression.totalXp.toLocaleString()} XP ({progression.progressPercent}%)
                  </span>
                </div>
                <ProgressBar value={progression.progressPercent} height="md" label="XP progress to next level" />
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 shrink-0">
            <Button variant="primary" size="md" onClick={() => setRoute('focus')}>
              <Timer className="h-4 w-4" />
              Start Focus
            </Button>
            <Button variant="secondary" size="md" onClick={() => setRoute('missions')}>
              <Plus className="h-4 w-4" />
              Mission
            </Button>
            <Button variant="secondary" size="md" onClick={() => setRoute('subjects')}>
              <BookOpen className="h-4 w-4" />
              Subject
            </Button>
            <Button variant="secondary" size="md" onClick={() => setRoute('gaming')}>
              <Gamepad2 className="h-4 w-4" />
              Log Game
            </Button>
          </div>
        </div>
      </Card>

      {/* Core KPI Grid */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <Card interactive className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-400 uppercase tracking-wider">Daily Goal</span>
            <Target className="h-4 w-4 text-accent-bright" />
          </div>
          <div className="flex items-baseline gap-1.5 font-mono tabular-nums">
            <span className="text-2xl sm:text-3xl font-black text-white">
              {formatMinutes(studyTotals.todayMinutes)}
            </span>
            <span className="text-xs text-zinc-500">/ {formatMinutes(profile.dailyGoalMinutes)}</span>
          </div>
          <ProgressBar value={dailyGoalPct} height="xs" label="Daily study goal progress" />
          <div className="text-[11px] font-mono text-zinc-500 tabular-nums">{dailyGoalPct}% complete today</div>
        </Card>

        <Card interactive className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-400 uppercase tracking-wider">Current Streak</span>
            <Flame className="h-4 w-4 text-amber-400" />
          </div>
          <div className="flex items-baseline gap-1.5 font-mono tabular-nums">
            <span className="text-2xl sm:text-3xl font-black text-white">{progression.currentStreak}</span>
            <span className="text-xs text-zinc-500">days</span>
          </div>
          <div className="text-[11px] text-zinc-400">
            Best streak:{' '}
            <span className="font-mono font-semibold text-amber-300 tabular-nums">
              {progression.longestStreak}d
            </span>
          </div>
          <div className="text-[11px] font-mono text-zinc-500 tabular-nums">
            {todayCompletedMissions} mission{todayCompletedMissions === 1 ? '' : 's'} done today
          </div>
        </Card>

        <Card interactive className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-400 uppercase tracking-wider">Study Time</span>
            <Clock className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="flex items-baseline gap-1.5 font-mono tabular-nums">
            <span className="text-2xl sm:text-3xl font-black text-white">
              {formatMinutes(studyTotals.weekMinutes)}
            </span>
            <span className="text-xs text-zinc-500">this week</span>
          </div>
          <div className="text-[11px] text-zinc-400">
            All-time:{' '}
            <span className="font-mono font-semibold text-cyan-300 tabular-nums">
              {formatMinutes(studyTotals.totalMinutes)}
            </span>
          </div>
          <div className="text-[11px] font-mono text-zinc-500 tabular-nums">
            {studyTotals.totalSessions} session{studyTotals.totalSessions === 1 ? '' : 's'} logged
          </div>
        </Card>

        <Card interactive className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-400 uppercase tracking-wider">Achievements</span>
            <Trophy className="h-4 w-4 text-violet-400" />
          </div>
          <div className="flex items-baseline gap-1.5 font-mono tabular-nums">
            <span className="text-2xl sm:text-3xl font-black text-white">{unlockedCount}</span>
            <span className="text-xs text-zinc-500">/ {achievementProgress.length}</span>
          </div>
          <div className="text-[11px] text-zinc-400">
            Gaming today:{' '}
            <span className="font-mono font-semibold text-zinc-200 tabular-nums">
              {formatMinutes(todayGamingMins)}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setRoute('progression')}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent-bright hover:underline"
          >
            View badges <ArrowRight className="h-3 w-3" />
          </button>
        </Card>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
        {/* Active Missions */}
        <Card className="lg:col-span-2 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Swords className="h-5 w-5 text-accent-bright" />
              <h2 className="text-base font-bold text-zinc-100">Active Missions</h2>
              <Badge variant="neutral">{activeMissions.length}</Badge>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setRoute('missions')}>
              Manage <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>

          {activeMissions.length === 0 ? (
            <EmptyState
              compact
              icon={<Swords className="h-5 w-5" />}
              title="No active missions"
              description="Deploy your first daily, weekly, or custom mission to earn XP and build momentum."
              actionLabel="Create Mission"
              onAction={() => setRoute('missions')}
            />
          ) : (
            <div className="space-y-2.5">
              {activeMissions.slice(0, 6).map((mission) => {
                const sub = mission.subjectId ? subjectMap.get(mission.subjectId) : undefined;
                const overdue = mission.dueDate && mission.dueDate < todayKey;
                return (
                  <div
                    key={mission.id}
                    className="group flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3 hover:border-accent/35 transition-colors"
                  >
                    <button
                      type="button"
                      disabled={completingId === mission.id}
                      onClick={() => handleQuickComplete(mission.id)}
                      aria-label={`Complete mission ${mission.title}`}
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-accent/45 bg-accent/5 text-transparent hover:bg-accent/20 hover:text-accent-bright transition-colors"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-zinc-100 truncate">{mission.title}</span>
                        <Badge variant={PRIORITY_BADGE[mission.priority]}>{mission.priority}</Badge>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-zinc-400">
                        {sub && (
                          <span className="inline-flex items-center gap-1">
                            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: sub.color }} />
                            {sub.name}
                          </span>
                        )}
                        <span className="capitalize">{mission.type}</span>
                        {mission.dueDate && (
                          <span className={overdue ? 'text-rose-400 font-semibold' : ''}>
                            {formatRelativeDate(mission.dueDate)}
                            {mission.dueTime ? ` • ${formatTime12h(mission.dueTime)}` : ''}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="shrink-0 flex items-center gap-1 rounded-lg border border-accent/30 bg-accent/10 px-2 py-1 font-mono text-xs font-bold text-accent-bright tabular-nums">
                      <Zap className="h-3 w-3" />+{mission.xpReward}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Upcoming Deadlines */}
        <Card className="flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-5 w-5 text-cyan-400" />
              <h2 className="text-base font-bold text-zinc-100">Upcoming</h2>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setRoute('calendar')}>
              Calendar <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>

          {upcomingDeadlines.length === 0 ? (
            <EmptyState
              compact
              icon={<CalendarClock className="h-5 w-5" />}
              title="Clear horizon"
              description="Add deadlines to missions or schedule study blocks in Calendar."
              actionLabel="Open Calendar"
              onAction={() => setRoute('calendar')}
            />
          ) : (
            <div className="space-y-2.5">
              {upcomingDeadlines.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-zinc-100 truncate">{item.title}</div>
                    <div className="mt-0.5 flex items-center gap-2 text-[11px] text-zinc-400">
                      <span className={item.urgent ? 'text-amber-300 font-semibold' : ''}>
                        {formatRelativeDate(item.date)}
                      </span>
                      {item.time && <span>{formatTime12h(item.time)}</span>}
                    </div>
                  </div>
                  <Badge variant={item.kind === 'mission' ? 'accent' : 'info'}>{item.meta}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Subjects Snapshot */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-accent-bright" />
            <h2 className="text-base font-bold text-zinc-100">Subject Mastery</h2>
          </div>
          <Button variant="ghost" size="sm" onClick={() => setRoute('subjects')}>
            All Subjects <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>

        {topSubjects.length === 0 ? (
          <EmptyState
            compact
            icon={<BookOpen className="h-5 w-5" />}
            title="No subjects tracked yet"
            description="Add your subjects with custom colors and icons to track individual XP and study time."
            actionLabel="Add Subject"
            onAction={() => setRoute('subjects')}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {topSubjects.map((stat) => (
              <div
                key={stat.subject.id}
                className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5 space-y-2.5 hover:border-accent/35 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
                    style={{
                      borderColor: `${stat.subject.color}55`,
                      backgroundColor: `${stat.subject.color}18`,
                      color: stat.subject.color,
                    }}
                  >
                    <SubjectIcon name={stat.subject.icon} className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-zinc-100 truncate">{stat.subject.name}</div>
                    <div className="font-mono text-[11px] text-zinc-400 tabular-nums">
                      LV {stat.level} • {formatMinutes(stat.totalMinutes)}
                    </div>
                  </div>
                </div>
                <ProgressBar value={stat.progressPercent} color={stat.subject.color} height="xs" />
                <div className="flex justify-between font-mono text-[10px] text-zinc-500 tabular-nums">
                  <span>{stat.xp} XP</span>
                  <span>{stat.sessionCount} sessions</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Quick Edit Operator Modal */}
      <Modal
        open={editingName}
        onClose={() => setEditingName(false)}
        title="Edit Operator Profile"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditingName(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSaveProfileQuick}>
              Save Profile
            </Button>
          </>
        }
      >
        <form onSubmit={handleSaveProfileQuick} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Username</label>
            <input
              type="text"
              className="hud-input"
              maxLength={60}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              required
              autoFocus
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Daily Study Goal (minutes)</label>
            <input
              type="number"
              min={5}
              max={1440}
              className="hud-input font-mono"
              value={goalInput}
              onChange={(e) => setGoalInput(e.target.value)}
              required
            />
          </div>
        </form>
      </Modal>
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Pause,
  Play,
  RotateCcw,
  Save,
  SkipForward,
  Sliders,
  Timer,
  Trash2,
  Zap,
} from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { useStudyverse } from '../context/StudyverseContext';
import { formatMinutes, formatSecondsClock, formatShortDate } from '../lib/dates';
import { calculateFocusXp } from '../lib/progression';
import { isMissionCompletedInCurrentCycle } from '../lib/recurrence';
import { getPhaseLabel } from '../lib/timer';
import type { PomodoroPhase } from '../types/models';

export const FocusPage: React.FC = () => {
  const {
    timerState,
    timerDisplay,
    settings,
    updateSettings,
    subjects,
    missions,
    focusSessions,
    todayKey,
    timerStart,
    timerPause,
    timerReset,
    timerSetMode,
    timerSetPhase,
    timerUpdateMeta,
    timerFinishAndSave,
    timerSkipPhase,
    removeFocusSession,
  } = useStudyverse();

  const [durationsOpen, setDurationsOpen] = useState(false);
  const [focusMins, setFocusMins] = useState(String(settings.pomodoroFocusMinutes));
  const [shortMins, setShortMins] = useState(String(settings.pomodoroShortBreakMinutes));
  const [longMins, setLongMins] = useState(String(settings.pomodoroLongBreakMinutes));
  const [rounds, setRounds] = useState(String(settings.pomodoroRoundsBeforeLongBreak));
  const [deleteSessionId, setDeleteSessionId] = useState<string | null>(null);
  const [historyFilter, setHistoryFilter] = useState<string>('all');

  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);
  const activeMissions = useMemo(
    () => missions.filter((m) => !m.archived && !isMissionCompletedInCurrentCycle(m, todayKey)),
    [missions, todayKey],
  );

  const selectedSubject = timerState.subjectId ? subjectMap.get(timerState.subjectId) : undefined;
  const ringColor =
    timerState.mode === 'pomodoro' && timerState.phase !== 'focus'
      ? '#38bdf8'
      : selectedSubject?.color ?? 'rgb(var(--accent-bright-rgb))';

  const displaySeconds =
    timerState.mode === 'stopwatch'
      ? Math.floor(timerDisplay.elapsedMs / 1000)
      : Math.ceil(timerDisplay.remainingMs / 1000);

  const elapsedSeconds = Math.floor(timerDisplay.elapsedMs / 1000);
  const projectedXp =
    timerState.mode === 'pomodoro' && timerState.phase !== 'focus'
      ? 0
      : calculateFocusXp(elapsedSeconds, settings.xpPerFocusMinute);

  const fullPomodoroXp = calculateFocusXp(
    Math.round(timerState.durationMs / 1000),
    settings.xpPerFocusMinute,
  );

  const radius = 112;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - Math.max(0, Math.min(1, timerDisplay.progress)));

  const todaySessions = useMemo(
    () => focusSessions.filter((s) => s.localDate === todayKey),
    [focusSessions, todayKey],
  );
  const todayMinutes = useMemo(
    () => Math.round(todaySessions.reduce((sum, s) => sum + s.durationSeconds, 0) / 60),
    [todaySessions],
  );

  const filteredHistory = useMemo(() => {
    if (historyFilter === 'all') return focusSessions.slice(0, 40);
    if (historyFilter === '__none__') return focusSessions.filter((s) => !s.subjectId).slice(0, 40);
    return focusSessions.filter((s) => s.subjectId === historyFilter).slice(0, 40);
  }, [focusSessions, historyFilter]);

  const handleSaveDurations = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const f = Math.max(1, Math.min(180, Number.parseInt(focusMins, 10) || 25));
    const s = Math.max(1, Math.min(60, Number.parseInt(shortMins, 10) || 5));
    const l = Math.max(1, Math.min(90, Number.parseInt(longMins, 10) || 15));
    const r = Math.max(1, Math.min(12, Number.parseInt(rounds, 10) || 4));
    updateSettings({
      pomodoroFocusMinutes: f,
      pomodoroShortBreakMinutes: s,
      pomodoroLongBreakMinutes: l,
      pomodoroRoundsBeforeLongBreak: r,
    });
    setDurationsOpen(false);
    // Apply immediately if timer is idle
    if (timerState.status === 'idle' && timerState.mode === 'pomodoro') {
      await timerSetPhase(timerState.phase);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">Focus System</h1>
          <p className="text-xs sm:text-sm text-zinc-400">
            Pomodoro & stopwatch with wall-clock persistence across refreshes and restarts.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="accent">
            <Clock className="h-3 w-3" />
            Today: {formatMinutes(todayMinutes)}
          </Badge>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setFocusMins(String(settings.pomodoroFocusMinutes));
              setShortMins(String(settings.pomodoroShortBreakMinutes));
              setLongMins(String(settings.pomodoroLongBreakMinutes));
              setRounds(String(settings.pomodoroRoundsBeforeLongBreak));
              setDurationsOpen(true);
            }}
          >
            <Sliders className="h-3.5 w-3.5" />
            Durations
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Main Timer Console */}
        <Card glow corner className="lg:col-span-3 flex flex-col items-center p-5 sm:p-8">
          {/* Mode Switch */}
          <div className="inline-flex rounded-xl border border-white/10 bg-black/40 p-1 mb-5">
            {(['pomodoro', 'stopwatch'] as const).map((m) => (
              <button
                key={m}
                type="button"
                disabled={timerState.status === 'running'}
                onClick={() => timerSetMode(m)}
                className={`rounded-lg px-4 py-1.5 text-xs font-bold uppercase tracking-wider transition-all disabled:opacity-50 ${
                  timerState.mode === m
                    ? 'bg-accent text-obsidian-950 shadow-glow'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          {/* Pomodoro Phase Tabs */}
          {timerState.mode === 'pomodoro' && (
            <div className="flex flex-wrap justify-center gap-2 mb-6">
              {(
                [
                  { id: 'focus', label: `Focus (${settings.pomodoroFocusMinutes}m)` },
                  { id: 'shortBreak', label: `Short (${settings.pomodoroShortBreakMinutes}m)` },
                  { id: 'longBreak', label: `Long (${settings.pomodoroLongBreakMinutes}m)` },
                ] as { id: PomodoroPhase; label: string }[]
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  disabled={timerState.status === 'running'}
                  onClick={() => timerSetPhase(p.id)}
                  className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition-all disabled:opacity-50 ${
                    timerState.phase === p.id
                      ? p.id === 'focus'
                        ? 'border-accent/55 bg-accent/15 text-accent-bright'
                        : 'border-cyan-500/55 bg-cyan-500/15 text-cyan-300'
                      : 'border-white/10 bg-white/[0.02] text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}

          {/* Circular HUD Dial */}
          <div className="relative flex h-64 w-64 sm:h-72 sm:w-72 items-center justify-center my-2">
            <svg className="absolute inset-0 -rotate-90" viewBox="0 0 260 260">
              <circle
                cx="130"
                cy="130"
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.06)"
                strokeWidth="12"
              />
              <circle
                cx="130"
                cy="130"
                r={radius}
                fill="none"
                stroke={ringColor}
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                style={{
                  transition: 'stroke-dashoffset 220ms linear',
                  filter: settings.glowEffects ? `drop-shadow(0 0 10px ${ringColor})` : undefined,
                }}
              />
            </svg>
            <div className="relative text-center space-y-1.5">
              <div className="text-[11px] font-mono uppercase tracking-[0.22em] text-zinc-400">
                {timerState.mode === 'stopwatch' ? 'Stopwatch' : getPhaseLabel(timerState.phase)}
              </div>
              <div className="font-mono text-5xl sm:text-6xl font-black tracking-tight text-white tabular-nums">
                {formatSecondsClock(displaySeconds)}
              </div>
              <div className="flex items-center justify-center gap-2 text-xs font-mono">
                <span
                  className={`inline-block h-2 w-2 rounded-full ${
                    timerState.status === 'running'
                      ? 'bg-accent-bright animate-pulse'
                      : timerState.status === 'paused'
                        ? 'bg-amber-400'
                        : 'bg-zinc-600'
                  }`}
                />
                <span className="uppercase tracking-wider text-zinc-400">{timerState.status}</span>
                {timerState.mode === 'pomodoro' && timerState.phase === 'focus' && (
                  <span className="text-accent-bright">• Round {timerState.pomodoroCycle + 1}</span>
                )}
              </div>
              {(projectedXp > 0 || (timerState.mode === 'pomodoro' && timerState.phase === 'focus')) && (
                <div className="inline-flex items-center gap-1 rounded-full border border-accent/30 bg-accent/10 px-2.5 py-0.5 font-mono text-[11px] font-bold text-accent-bright">
                  <Zap className="h-3 w-3" />
                  {elapsedSeconds >= 60
                    ? `+${projectedXp} XP earned`
                    : `Up to +${fullPomodoroXp} XP`}
                </div>
              )}
            </div>
          </div>

          {/* Primary Controls */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {timerState.status === 'running' ? (
              <Button variant="primary" size="lg" onClick={timerPause} className="min-w-[140px]">
                <Pause className="h-4 w-4" />
                Pause
              </Button>
            ) : (
              <Button variant="primary" size="lg" onClick={timerStart} className="min-w-[140px]">
                <Play className="h-4 w-4" />
                {timerState.status === 'paused' ? 'Resume' : 'Start'}
              </Button>
            )}
            <Button
              variant="secondary"
              size="lg"
              onClick={timerFinishAndSave}
              disabled={elapsedSeconds < 60}
              title={elapsedSeconds < 60 ? 'Focus at least 1 minute to save' : 'Finish and save session'}
            >
              <Save className="h-4 w-4" />
              Finish & Save
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={timerReset}
              disabled={timerState.status === 'idle' && elapsedSeconds === 0}
              aria-label="Reset timer"
              title="Reset timer"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </Button>
            {timerState.mode === 'pomodoro' && (
              <Button
                variant="ghost"
                size="icon"
                onClick={timerSkipPhase}
                aria-label="Skip to next phase"
                title="Skip phase"
              >
                <SkipForward className="h-4 w-4" />
              </Button>
            )}
          </div>
          {timerState.status === 'idle' && (
            <p className="mt-4 text-[11px] text-zinc-500 text-center">
              Timer state auto-saves to IndexedDB so you can switch tabs or restart the app safely.
            </p>
          )}
        </Card>

        {/* Session Context Panel */}
        <Card className="lg:col-span-2 flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <Timer className="h-5 w-5 text-accent-bright" />
            <h2 className="text-base font-bold text-zinc-100">Session Link & Notes</h2>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Subject</label>
            <select
              value={timerState.subjectId ?? ''}
              onChange={(e) => timerUpdateMeta({ subjectId: e.target.value || null })}
              className="hud-input"
            >
              <option value="">General Focus (No Subject)</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Linked Mission (optional)</label>
            <select
              value={timerState.missionId ?? ''}
              onChange={(e) => timerUpdateMeta({ missionId: e.target.value || null })}
              className="hud-input"
            >
              <option value="">None</option>
              {activeMissions.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title} (+{m.xpReward} XP)
                </option>
              ))}
            </select>
          </div>

          <div className="flex-1">
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Session Notes</label>
            <textarea
              className="hud-input min-h-[110px] resize-y"
              maxLength={1000}
              value={timerState.notes}
              onChange={(e) => timerUpdateMeta({ notes: e.target.value })}
              placeholder="What are you focusing on this session?"
            />
          </div>

          <div className="rounded-xl border border-accent/20 bg-accent/5 p-3.5 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-zinc-400">XP Rate</span>
              <span className="font-mono font-bold text-accent-bright">
                {settings.xpPerFocusMinute} XP / min
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-400">Completed Today</span>
              <span className="font-mono font-bold text-zinc-100 tabular-nums">
                {todaySessions.length} sessions • {formatMinutes(todayMinutes)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-400">Auto-start Breaks</span>
              <button
                type="button"
                onClick={() => updateSettings({ autoStartBreaks: !settings.autoStartBreaks })}
                className="font-mono font-bold text-accent-bright hover:underline"
              >
                {settings.autoStartBreaks ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>
        </Card>
      </div>

      {/* Focus Session History */}
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-accent-bright" />
            <h2 className="text-base font-bold text-zinc-100">Session History</h2>
            <Badge variant="neutral">{focusSessions.length}</Badge>
          </div>
          <select
            value={historyFilter}
            onChange={(e) => setHistoryFilter(e.target.value)}
            className="hud-input sm:w-52"
            aria-label="Filter session history by subject"
          >
            <option value="all">All Subjects</option>
            <option value="__none__">Unassigned</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        {filteredHistory.length === 0 ? (
          <EmptyState
            compact
            icon={<Timer className="h-5 w-5" />}
            title="No sessions recorded yet"
            description="Complete a Pomodoro round or save a stopwatch session of 1+ minute to build your log."
          />
        ) : (
          <div className="space-y-2">
            {filteredHistory.map((s) => {
              const sub = s.subjectId ? subjectMap.get(s.subjectId) : undefined;
              return (
                <div
                  key={s.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-white tabular-nums">
                        {formatMinutes(Math.round(s.durationSeconds / 60))}
                      </span>
                      <Badge variant={s.mode === 'pomodoro' ? 'accent' : 'info'}>{s.mode}</Badge>
                      {sub ? (
                        <span className="inline-flex items-center gap-1.5 text-xs text-zinc-300">
                          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: sub.color }} />
                          {sub.name}
                        </span>
                      ) : (
                        <span className="text-xs text-zinc-500">Unassigned</span>
                      )}
                    </div>
                    {s.notes && <p className="mt-0.5 text-xs text-zinc-400 truncate">{s.notes}</p>}
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <div className="text-right font-mono tabular-nums">
                      <div className="text-xs font-bold text-accent-bright">+{s.xpAwarded} XP</div>
                      <div className="text-[10px] text-zinc-500">{formatShortDate(s.localDate)}</div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeleteSessionId(s.id)}
                      aria-label="Delete session"
                    >
                      <Trash2 className="h-4 w-4 text-rose-400" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Durations Modal */}
      <Modal
        open={durationsOpen}
        onClose={() => setDurationsOpen(false)}
        title="Customize Timer Durations"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDurationsOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={() => handleSaveDurations()}>
              Save Durations
            </Button>
          </>
        }
      >
        <form onSubmit={handleSaveDurations} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Focus Duration (minutes)</label>
            <input
              type="number"
              min={1}
              max={180}
              className="hud-input font-mono"
              value={focusMins}
              onChange={(e) => setFocusMins(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Short Break (m)</label>
              <input
                type="number"
                min={1}
                max={60}
                className="hud-input font-mono"
                value={shortMins}
                onChange={(e) => setShortMins(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Long Break (m)</label>
              <input
                type="number"
                min={1}
                max={90}
                className="hud-input font-mono"
                value={longMins}
                onChange={(e) => setLongMins(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Rounds before Long Break</label>
            <input
              type="number"
              min={1}
              max={12}
              className="hud-input font-mono"
              value={rounds}
              onChange={(e) => setRounds(e.target.value)}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteSessionId)}
        onClose={() => setDeleteSessionId(null)}
        onConfirm={async () => {
          if (deleteSessionId) await removeFocusSession(deleteSessionId);
        }}
        title="Delete Focus Session"
        message="Remove this focus session? Its associated XP ledger entry will also be removed so your stats stay accurate."
        confirmLabel="Delete Session"
      />
    </div>
  );
};

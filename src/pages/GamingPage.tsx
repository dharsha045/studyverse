import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, Gamepad2, Pencil, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { ProgressBar } from '../components/ui/ProgressBar';
import { useStudyverse } from '../context/StudyverseContext';
import { addDays, formatMinutes, formatShortDate, formatWeekdayShort, getStartOfWeek } from '../lib/dates';
import type { GamingSession } from '../types/models';

const TAG_OPTIONS: GamingSession['tag'][] = ['solo', 'multiplayer', 'ranked', 'casual', 'story'];

export const GamingPage: React.FC = () => {
  const {
    gamingSessions,
    studyTotals,
    settings,
    updateSettings,
    todayKey,
    saveGamingSession,
    removeGamingSession,
  } = useStudyverse();

  const [modalOpen, setModalOpen] = useState(false);
  const [limitsOpen, setLimitsOpen] = useState(false);
  const [editing, setEditing] = useState<GamingSession | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<GamingSession | null>(null);

  const [gameTitle, setGameTitle] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('60');
  const [date, setDate] = useState(todayKey);
  const [tag, setTag] = useState<GamingSession['tag']>('casual');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  const [dailyLimitInput, setDailyLimitInput] = useState(
    settings.gamingDailyLimitMinutes ? String(settings.gamingDailyLimitMinutes) : '',
  );
  const [weeklyLimitInput, setWeeklyLimitInput] = useState(
    settings.gamingWeeklyLimitMinutes ? String(settings.gamingWeeklyLimitMinutes) : '',
  );

  const weekStart = getStartOfWeek(todayKey);
  const todayMinutes = useMemo(
    () => gamingSessions.filter((g) => g.date === todayKey).reduce((s, g) => s + g.durationMinutes, 0),
    [gamingSessions, todayKey],
  );
  const weekMinutes = useMemo(
    () =>
      gamingSessions
        .filter((g) => g.date >= weekStart && g.date <= todayKey)
        .reduce((s, g) => s + g.durationMinutes, 0),
    [gamingSessions, weekStart, todayKey],
  );
  const totalMinutes = useMemo(
    () => gamingSessions.reduce((s, g) => s + g.durationMinutes, 0),
    [gamingSessions],
  );

  const weeklyChart = useMemo(() => {
    const out: { label: string; minutes: number; key: string }[] = [];
    for (let i = 6; i >= 0; i--) {
      const k = addDays(todayKey, -i);
      const mins = gamingSessions.filter((g) => g.date === k).reduce((s, g) => s + g.durationMinutes, 0);
      out.push({ key: k, label: formatWeekdayShort(k), minutes: mins });
    }
    return out;
  }, [gamingSessions, todayKey]);

  const dailyPct =
    settings.gamingDailyLimitMinutes && settings.gamingDailyLimitMinutes > 0
      ? Math.min(100, Math.round((todayMinutes / settings.gamingDailyLimitMinutes) * 100))
      : null;
  const weeklyPct =
    settings.gamingWeeklyLimitMinutes && settings.gamingWeeklyLimitMinutes > 0
      ? Math.min(100, Math.round((weekMinutes / settings.gamingWeeklyLimitMinutes) * 100))
      : null;

  const dailyOver = Boolean(settings.gamingDailyLimitMinutes && todayMinutes > settings.gamingDailyLimitMinutes);
  const weeklyOver = Boolean(settings.gamingWeeklyLimitMinutes && weekMinutes > settings.gamingWeeklyLimitMinutes);

  const openCreate = () => {
    setEditing(null);
    setGameTitle('');
    setDurationMinutes('60');
    setDate(todayKey);
    setTag('casual');
    setNotes('');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (g: GamingSession) => {
    setEditing(g);
    setGameTitle(g.gameTitle);
    setDurationMinutes(String(g.durationMinutes));
    setDate(g.date);
    setTag(g.tag);
    setNotes(g.notes);
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const dur = Math.round(Number.parseFloat(durationMinutes) || 0);
    if (!gameTitle.trim()) {
      setFormError('Game title is required.');
      return;
    }
    if (dur < 1) {
      setFormError('Duration must be at least 1 minute.');
      return;
    }
    await saveGamingSession({
      id: editing?.id,
      gameTitle: gameTitle.trim(),
      durationMinutes: dur,
      date,
      tag,
      notes: notes.trim(),
    });
    setModalOpen(false);
  };

  const handleSaveLimits = (e?: React.FormEvent) => {
    e?.preventDefault();
    const dVal = dailyLimitInput.trim() ? Math.max(1, Math.min(1440, Number.parseInt(dailyLimitInput, 10) || 0)) : null;
    const wVal = weeklyLimitInput.trim() ? Math.max(1, Math.min(10080, Number.parseInt(weeklyLimitInput, 10) || 0)) : null;
    updateSettings({ gamingDailyLimitMinutes: dVal, gamingWeeklyLimitMinutes: wVal });
    setLimitsOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">Gaming Tracker</h1>
          <p className="text-xs sm:text-sm text-zinc-400">
            Log gaming sessions manually, monitor balance, and enforce optional time limits.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setDailyLimitInput(settings.gamingDailyLimitMinutes ? String(settings.gamingDailyLimitMinutes) : '');
              setWeeklyLimitInput(settings.gamingWeeklyLimitMinutes ? String(settings.gamingWeeklyLimitMinutes) : '');
              setLimitsOpen(true);
            }}
          >
            <ShieldCheck className="h-4 w-4" />
            Limits
          </Button>
          <Button variant="primary" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Log Session
          </Button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className={`space-y-2 ${dailyOver ? 'border-rose-500/50' : ''}`}>
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Today</span>
            {dailyOver && <AlertTriangle className="h-4 w-4 text-rose-400" />}
          </div>
          <div className="font-mono text-2xl font-black text-white tabular-nums">
            {formatMinutes(todayMinutes)}
          </div>
          {dailyPct !== null ? (
            <>
              <ProgressBar
                value={dailyPct}
                color={dailyOver ? '#f43f5e' : '#10b981'}
                height="xs"
              />
              <div className={`text-[11px] font-mono ${dailyOver ? 'text-rose-400' : 'text-zinc-500'}`}>
                Limit: {formatMinutes(settings.gamingDailyLimitMinutes!)} ({dailyPct}%)
              </div>
            </>
          ) : (
            <div className="text-[11px] text-zinc-500">No daily limit set</div>
          )}
        </Card>

        <Card className={`space-y-2 ${weeklyOver ? 'border-rose-500/50' : ''}`}>
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>This Week</span>
            {weeklyOver && <AlertTriangle className="h-4 w-4 text-rose-400" />}
          </div>
          <div className="font-mono text-2xl font-black text-white tabular-nums">
            {formatMinutes(weekMinutes)}
          </div>
          {weeklyPct !== null ? (
            <>
              <ProgressBar
                value={weeklyPct}
                color={weeklyOver ? '#f43f5e' : '#38bdf8'}
                height="xs"
              />
              <div className={`text-[11px] font-mono ${weeklyOver ? 'text-rose-400' : 'text-zinc-500'}`}>
                Limit: {formatMinutes(settings.gamingWeeklyLimitMinutes!)} ({weeklyPct}%)
              </div>
            </>
          ) : (
            <div className="text-[11px] text-zinc-500">No weekly limit set</div>
          )}
        </Card>

        <Card className="space-y-2">
          <div className="text-xs text-zinc-400">All-Time Total</div>
          <div className="font-mono text-2xl font-black text-white tabular-nums">
            {formatMinutes(totalMinutes)}
          </div>
          <div className="text-[11px] font-mono text-zinc-500">
            Study today: {formatMinutes(studyTotals.todayMinutes)} • {gamingSessions.length} logs
          </div>
        </Card>
      </div>

      {/* 7-Day Chart */}
      <Card>
        <h2 className="text-base font-bold text-zinc-100 mb-4">Last 7 Days Gaming Activity</h2>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weeklyChart} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
              <XAxis dataKey="label" stroke="#71717a" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke="#71717a" fontSize={11} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#060c0a',
                  border: '1px solid rgba(244,63,94,0.35)',
                  borderRadius: '12px',
                  color: '#f4f4f5',
                  fontSize: '12px',
                }}
                formatter={(val: unknown) => [formatMinutes(Number(val) || 0), 'Gaming']}
              />
              <Bar dataKey="minutes" fill="#f43f5e" radius={[6, 6, 0, 0]} maxBarSize={38} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Session Log */}
      <Card>
        <h2 className="text-base font-bold text-zinc-100 mb-4">Gaming Sessions ({gamingSessions.length})</h2>
        {gamingSessions.length === 0 ? (
          <EmptyState
            compact
            icon={<Gamepad2 className="h-5 w-5" />}
            title="No gaming sessions logged"
            description="Track your downtime honestly to keep study and play balanced."
            actionLabel="Log First Session"
            onAction={openCreate}
          />
        ) : (
          <div className="space-y-2.5">
            {gamingSessions.map((g) => (
              <div
                key={g.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-zinc-100">{g.gameTitle}</span>
                    <Badge variant="violet">{g.tag}</Badge>
                  </div>
                  <div className="mt-0.5 text-xs text-zinc-400">
                    {formatShortDate(g.date)}
                    {g.notes ? ` • ${g.notes}` : ''}
                  </div>
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                  <span className="font-mono text-sm font-bold text-rose-300 tabular-nums mr-1">
                    {formatMinutes(g.durationMinutes)}
                  </span>
                  <Button variant="ghost" size="icon" onClick={() => openEdit(g)} aria-label="Edit session">
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setDeleteTarget(g)}
                    aria-label="Delete session"
                  >
                    <Trash2 className="h-4 w-4 text-rose-400" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Add/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Gaming Session' : 'Log Gaming Session'}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={() => handleSubmit()}>
              {editing ? 'Save Changes' : 'Log Session'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {formError}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Game Title *</label>
            <input
              type="text"
              className="hud-input"
              maxLength={120}
              value={gameTitle}
              onChange={(e) => setGameTitle(e.target.value)}
              placeholder="e.g., Valorant, Elden Ring, Chess..."
              autoFocus
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Duration (minutes)</label>
              <input
                type="number"
                min={1}
                max={1440}
                className="hud-input font-mono"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Date</label>
              <input
                type="date"
                className="hud-input font-mono"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Mode / Tag</label>
            <select
              value={tag}
              onChange={(e) => setTag(e.target.value as GamingSession['tag'])}
              className="hud-input capitalize"
            >
              {TAG_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Notes</label>
            <textarea
              className="hud-input min-h-[64px] resize-y"
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional notes..."
            />
          </div>
        </form>
      </Modal>

      {/* Time Limits Modal */}
      <Modal
        open={limitsOpen}
        onClose={() => setLimitsOpen(false)}
        title="Gaming Time Limits"
        subtitle="Leave blank to disable a limit."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setLimitsOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={() => handleSaveLimits()}>
              Save Limits
            </Button>
          </>
        }
      >
        <form onSubmit={handleSaveLimits} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Daily Limit (minutes)</label>
            <input
              type="number"
              min={1}
              max={1440}
              placeholder="Disabled"
              className="hud-input font-mono"
              value={dailyLimitInput}
              onChange={(e) => setDailyLimitInput(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Weekly Limit (minutes)</label>
            <input
              type="number"
              min={1}
              max={10080}
              placeholder="Disabled"
              className="hud-input font-mono"
              value={weeklyLimitInput}
              onChange={(e) => setWeeklyLimitInput(e.target.value)}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) await removeGamingSession(deleteTarget.id);
        }}
        title="Delete Gaming Log"
        message={`Delete the gaming session for "${deleteTarget?.gameTitle}"?`}
        confirmLabel="Delete Log"
      />
    </div>
  );
};

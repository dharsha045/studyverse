import React, { useMemo, useState } from 'react';
import {
  Check,
  History,
  Pencil,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  Search,
  Swords,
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
import { formatRelativeDate, formatShortDate, formatTime12h } from '../lib/dates';
import { getRecurrenceLabel, isMissionCompletedInCurrentCycle } from '../lib/recurrence';
import type {
  Mission,
  MissionPriority,
  MissionType,
  RecurrencePattern,
} from '../types/models';

const PRIORITY_BADGE = {
  low: 'neutral',
  medium: 'info',
  high: 'warning',
  critical: 'danger',
} as const;

type FilterTab = 'active' | 'completed' | 'history' | 'all';

export const MissionsPage: React.FC = () => {
  const {
    missions,
    missionCompletions,
    subjects,
    settings,
    todayKey,
    saveMission,
    removeMission,
    completeMission,
    undoMissionCompletion,
    startFocusForSubject,
  } = useStudyverse();

  const [tab, setTab] = useState<FilterTab>('active');
  const [typeFilter, setTypeFilter] = useState<'all' | MissionType>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | MissionPriority>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Mission | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Mission | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Form fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<MissionType>('daily');
  const [priority, setPriority] = useState<MissionPriority>('medium');
  const [xpReward, setXpReward] = useState(String(settings.defaultDailyMissionXp));
  const [subjectId, setSubjectId] = useState('');
  const [dueDate, setDueDate] = useState(todayKey);
  const [dueTime, setDueTime] = useState('');
  const [recurrence, setRecurrence] = useState<RecurrencePattern>('daily');
  const [intervalDays, setIntervalDays] = useState('2');
  const [reminderMins, setReminderMins] = useState('');
  const [formError, setFormError] = useState('');

  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);

  const defaultXpForType = (t: MissionType) => {
    if (t === 'daily') return settings.defaultDailyMissionXp;
    if (t === 'weekly') return settings.defaultWeeklyMissionXp;
    return settings.defaultCustomMissionXp;
  };

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setType('daily');
    setPriority('medium');
    setXpReward(String(settings.defaultDailyMissionXp));
    setSubjectId('');
    setDueDate(todayKey);
    setDueTime('');
    setRecurrence('daily');
    setIntervalDays('2');
    setReminderMins('');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (m: Mission) => {
    setEditing(m);
    setTitle(m.title);
    setDescription(m.description);
    setType(m.type);
    setPriority(m.priority);
    setXpReward(String(m.xpReward));
    setSubjectId(m.subjectId ?? '');
    setDueDate(m.dueDate ?? '');
    setDueTime(m.dueTime ?? '');
    setRecurrence(m.recurrence);
    setIntervalDays(String(m.recurrenceIntervalDays || 2));
    setReminderMins(m.reminderMinutesBefore !== null ? String(m.reminderMinutesBefore) : '');
    setFormError('');
    setModalOpen(true);
  };

  const handleTypeChange = (nextType: MissionType) => {
    setType(nextType);
    if (!editing) {
      setXpReward(String(defaultXpForType(nextType)));
      setRecurrence(nextType === 'daily' ? 'daily' : nextType === 'weekly' ? 'weekly' : 'none');
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!title.trim()) {
      setFormError('Mission title is required.');
      return;
    }
    const xp = Math.max(0, Math.round(Number.parseFloat(xpReward) || 0));
    await saveMission({
      id: editing?.id,
      title: title.trim(),
      description: description.trim(),
      type,
      priority,
      xpReward: xp,
      subjectId: subjectId || null,
      dueDate: dueDate || null,
      dueTime: dueTime || null,
      recurrence,
      recurrenceIntervalDays: Math.max(1, Number.parseInt(intervalDays, 10) || 1),
      reminderMinutesBefore: reminderMins !== '' ? Math.max(0, Number.parseInt(reminderMins, 10) || 0) : null,
    });
    setModalOpen(false);
  };

  const filteredMissions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return missions
      .filter((m) => {
        if (m.archived) return false;
        const done = isMissionCompletedInCurrentCycle(m, todayKey);
        if (tab === 'active' && done) return false;
        if (tab === 'completed' && !done) return false;
        if (typeFilter !== 'all' && m.type !== typeFilter) return false;
        if (priorityFilter !== 'all' && m.priority !== priorityFilter) return false;
        if (subjectFilter !== 'all' && (m.subjectId ?? '__none__') !== subjectFilter) return false;
        if (q && !`${m.title} ${m.description}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        const aDone = isMissionCompletedInCurrentCycle(a, todayKey) ? 1 : 0;
        const bDone = isMissionCompletedInCurrentCycle(b, todayKey) ? 1 : 0;
        if (aDone !== bDone) return aDone - bDone;
        const rank = { critical: 0, high: 1, medium: 2, low: 3 };
        if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate);
        return rank[a.priority] - rank[b.priority];
      });
  }, [missions, tab, typeFilter, priorityFilter, subjectFilter, search, todayKey]);

  const activeCount = useMemo(
    () => missions.filter((m) => !m.archived && !isMissionCompletedInCurrentCycle(m, todayKey)).length,
    [missions, todayKey],
  );
  const completedCount = useMemo(
    () => missions.filter((m) => !m.archived && isMissionCompletedInCurrentCycle(m, todayKey)).length,
    [missions, todayKey],
  );

  const handleToggleComplete = async (m: Mission) => {
    if (busyId) return;
    setBusyId(m.id);
    try {
      const done = isMissionCompletedInCurrentCycle(m, todayKey);
      if (done && m.completedCycleKey) {
        await undoMissionCompletion(m.id, m.completedCycleKey);
      } else {
        await completeMission(m.id);
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">Missions</h1>
          <p className="text-xs sm:text-sm text-zinc-400">
            Daily, weekly, and recurring quests with duplicate-proof XP rewards and full history.
          </p>
        </div>
        <Button variant="primary" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          New Mission
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'active', label: `Active (${activeCount})` },
            { id: 'completed', label: `Completed (${completedCount})` },
            { id: 'all', label: `All (${missions.filter((m) => !m.archived).length})` },
            { id: 'history', label: `History (${missionCompletions.length})`, icon: History },
          ] as { id: FilterTab; label: string; icon?: React.ComponentType<{ className?: string }> }[]
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                active
                  ? 'border-accent/45 bg-accent/15 text-accent-bright'
                  : 'border-white/10 bg-white/[0.02] text-zinc-400 hover:text-zinc-200 hover:border-white/20'
              }`}
            >
              {Icon && <Icon className="h-3.5 w-3.5" />}
              {item.label}
            </button>
          );
        })}
      </div>

      {tab !== 'history' && (
        <Card className="p-3 sm:p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search missions..."
                className="hud-input pl-9"
              />
            </div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | MissionType)}
              className="hud-input"
              aria-label="Filter by mission type"
            >
              <option value="all">All Types</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="custom">Custom</option>
            </select>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as 'all' | MissionPriority)}
              className="hud-input"
              aria-label="Filter by priority"
            >
              <option value="all">All Priorities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="hud-input"
              aria-label="Filter by subject"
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
        </Card>
      )}

      {/* History Tab */}
      {tab === 'history' ? (
        missionCompletions.length === 0 ? (
          <EmptyState
            icon={<History className="h-6 w-6" />}
            title="No mission history yet"
            description="Completed missions and their exact XP rewards are recorded here automatically."
          />
        ) : (
          <Card className="space-y-2.5">
            {missionCompletions.map((entry) => {
              const sub = entry.subjectId ? subjectMap.get(entry.subjectId) : undefined;
              return (
                <div
                  key={entry.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-zinc-100">{entry.missionTitle}</span>
                      <Badge variant={PRIORITY_BADGE[entry.priority]}>{entry.priority}</Badge>
                      <Badge variant="neutral">{entry.missionType}</Badge>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 text-[11px] text-zinc-400">
                      {sub && (
                        <span className="inline-flex items-center gap-1">
                          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: sub.color }} />
                          {sub.name}
                        </span>
                      )}
                      <span>{formatShortDate(entry.localDate)}</span>
                      <span className="font-mono text-zinc-500">{entry.cycleKey}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-xs font-bold text-accent-bright">+{entry.xpAwarded} XP</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => undoMissionCompletion(entry.missionId, entry.cycleKey)}
                      title="Undo completion and reverse XP"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Undo
                    </Button>
                  </div>
                </div>
              );
            })}
          </Card>
        )
      ) : filteredMissions.length === 0 ? (
        <EmptyState
          icon={<Swords className="h-6 w-6" />}
          title={missions.length === 0 ? 'No missions deployed' : 'No missions match these filters'}
          description={
            missions.length === 0
              ? 'Create daily habits, weekly objectives, or one-time tasks with custom XP rewards and deadlines.'
              : 'Try adjusting your search or filter selections.'
          }
          actionLabel={missions.length === 0 ? 'Create First Mission' : undefined}
          onAction={missions.length === 0 ? openCreate : undefined}
        />
      ) : (
        <div className="space-y-3">
          {filteredMissions.map((m) => {
            const done = isMissionCompletedInCurrentCycle(m, todayKey);
            const sub = m.subjectId ? subjectMap.get(m.subjectId) : undefined;
            const overdue = !done && m.dueDate && m.dueDate < todayKey;
            return (
              <Card
                key={m.id}
                interactive
                className={`flex flex-col sm:flex-row sm:items-center gap-3 p-4 ${
                  done ? 'opacity-70 border-accent/25' : ''
                }`}
              >
                <button
                  type="button"
                  disabled={busyId === m.id}
                  onClick={() => handleToggleComplete(m)}
                  aria-label={done ? `Undo completion for ${m.title}` : `Complete ${m.title}`}
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border transition-all ${
                    done
                      ? 'border-accent bg-accent text-obsidian-950 shadow-glow'
                      : 'border-accent/45 bg-accent/5 text-transparent hover:bg-accent/20 hover:text-accent-bright'
                  }`}
                >
                  <Check className="h-4 w-4 stroke-[3]" />
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3
                      className={`text-sm sm:text-base font-bold ${
                        done ? 'line-through text-zinc-400' : 'text-zinc-100'
                      }`}
                    >
                      {m.title}
                    </h3>
                    <Badge variant={PRIORITY_BADGE[m.priority]}>{m.priority}</Badge>
                    <Badge variant="neutral">{m.type}</Badge>
                    {m.recurrence !== 'none' && (
                      <Badge variant="info">
                        <Repeat className="h-3 w-3" />
                        {getRecurrenceLabel(m.recurrence, m.recurrenceIntervalDays)}
                      </Badge>
                    )}
                  </div>
                  {m.description && (
                    <p className="mt-1 text-xs text-zinc-400 line-clamp-2">{m.description}</p>
                  )}
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-zinc-400">
                    {sub && (
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: sub.color }} />
                        {sub.name}
                      </span>
                    )}
                    {m.dueDate && (
                      <span className={overdue ? 'text-rose-400 font-semibold' : ''}>
                        Due: {formatRelativeDate(m.dueDate)}
                        {m.dueTime ? ` at ${formatTime12h(m.dueTime)}` : ''}
                      </span>
                    )}
                    {m.reminderMinutesBefore !== null && (
                      <span className="text-zinc-500">Reminder: {m.reminderMinutesBefore}m prior</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/[0.06]">
                  <div className="inline-flex items-center gap-1 rounded-lg border border-accent/35 bg-accent/10 px-2.5 py-1 font-mono text-xs font-bold text-accent-bright tabular-nums">
                    <Zap className="h-3.5 w-3.5" />+{m.xpReward} XP
                  </div>
                  <div className="flex items-center gap-1">
                    {!done && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => startFocusForSubject(m.subjectId, m.id)}
                        title="Focus on this mission"
                        aria-label={`Focus on ${m.title}`}
                      >
                        <Play className="h-4 w-4 text-accent-bright" />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEdit(m)}
                      aria-label={`Edit ${m.title}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeleteTarget(m)}
                      aria-label={`Delete ${m.title}`}
                    >
                      <Trash2 className="h-4 w-4 text-rose-400" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create / Edit Mission Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Mission' : 'Deploy Mission'}
        subtitle="Configure XP reward, recurrence schedule, deadline, and linked subject."
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={() => handleSubmit()}>
              {editing ? 'Save Mission' : 'Create Mission'}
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
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Mission Title *</label>
            <input
              type="text"
              className="hud-input"
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Complete Chapter 4 Problem Set"
              autoFocus
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Notes / Briefing</label>
            <textarea
              className="hud-input min-h-[70px] resize-y"
              maxLength={1000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Objectives, deliverables, or links..."
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Mission Type</label>
              <select
                value={type}
                onChange={(e) => handleTypeChange(e.target.value as MissionType)}
                className="hud-input"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="custom">Custom</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as MissionPriority)}
                className="hud-input"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">XP Reward</label>
              <input
                type="number"
                min={0}
                max={10000}
                className="hud-input font-mono"
                value={xpReward}
                onChange={(e) => setXpReward(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Linked Subject</label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="hud-input"
              >
                <option value="">None (General)</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Recurrence</label>
              <select
                value={recurrence}
                onChange={(e) => setRecurrence(e.target.value as RecurrencePattern)}
                className="hud-input"
              >
                <option value="none">One-time</option>
                <option value="daily">Daily</option>
                <option value="weekdays">Weekdays (Mon–Fri)</option>
                <option value="weekly">Weekly</option>
                <option value="custom">Custom interval (days)</option>
              </select>
            </div>
          </div>

          {recurrence === 'custom' && (
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Repeat Every (days)</label>
              <input
                type="number"
                min={1}
                max={365}
                className="hud-input font-mono"
                value={intervalDays}
                onChange={(e) => setIntervalDays(e.target.value)}
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Due Date</label>
              <input
                type="date"
                className="hud-input font-mono"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Due Time</label>
              <input
                type="time"
                className="hud-input font-mono"
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Reminder (mins before)</label>
              <input
                type="number"
                min={0}
                max={1440}
                placeholder="Optional"
                className="hud-input font-mono"
                value={reminderMins}
                onChange={(e) => setReminderMins(e.target.value)}
              />
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) await removeMission(deleteTarget.id);
        }}
        title="Delete Mission"
        message={`Delete "${deleteTarget?.title}"? Previous completion history and already-earned XP will remain intact.`}
        confirmLabel="Delete Mission"
      />
    </div>
  );
};

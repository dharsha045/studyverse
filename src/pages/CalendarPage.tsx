import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Modal } from '../components/ui/Modal';
import { useStudyverse } from '../context/StudyverseContext';
import {
  addDays,
  formatMonthYear,
  formatShortDate,
  formatTime12h,
  formatWeekdayShort,
  getMonthGridDays,
  getStartOfWeek,
  getWeekDaysFrom,
  parseLocalDateKey,
} from '../lib/dates';
import { isMissionCompletedInCurrentCycle } from '../lib/recurrence';
import type { CalendarEvent, CalendarEventType } from '../types/models';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const JS_WEEKDAY_LABELS = [
  { id: 1, label: 'M' },
  { id: 2, label: 'T' },
  { id: 3, label: 'W' },
  { id: 4, label: 'T' },
  { id: 5, label: 'F' },
  { id: 6, label: 'S' },
  { id: 0, label: 'S' },
];

const EVENT_COLOR: Record<CalendarEventType, string> = {
  study: '#10b981',
  exam: '#f43f5e',
  deadline: '#f59e0b',
  review: '#38bdf8',
  event: '#a855f7',
};

interface DayEntry {
  id: string;
  kind: 'event' | 'mission';
  title: string;
  time: string | null;
  color: string;
  meta: string;
  completed?: boolean;
  rawEvent?: CalendarEvent;
}

export const CalendarPage: React.FC = () => {
  const {
    calendarEvents,
    missions,
    subjects,
    todayKey,
    saveCalendarEvent,
    removeCalendarEvent,
    completeMission,
  } = useStudyverse();

  const todayDate = parseLocalDateKey(todayKey);
  const [view, setView] = useState<'month' | 'week'>('month');
  const [cursorYear, setCursorYear] = useState(todayDate.getFullYear());
  const [cursorMonth, setCursorMonth] = useState(todayDate.getMonth());
  const [weekStart, setWeekStart] = useState(() => getStartOfWeek(todayKey));
  const [selectedDate, setSelectedDate] = useState(todayKey);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CalendarEvent | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CalendarEvent | null>(null);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(todayKey);
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [type, setType] = useState<CalendarEventType>('study');
  const [subjectId, setSubjectId] = useState('');
  const [reminderMins, setReminderMins] = useState('15');
  const [recurringWeekdays, setRecurringWeekdays] = useState<number[]>([]);
  const [formError, setFormError] = useState('');

  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);

  const getEntriesForDate = (dateKey: string): DayEntry[] => {
    const out: DayEntry[] = [];
    const jsDay = parseLocalDateKey(dateKey).getDay();

    for (const ev of calendarEvents) {
      const matchesExact = ev.date === dateKey;
      const matchesRepeat =
        ev.recurringWeekdays.length > 0 && dateKey >= ev.date && ev.recurringWeekdays.includes(jsDay);
      if (matchesExact || matchesRepeat) {
        out.push({
          id: `ev-${ev.id}-${dateKey}`,
          kind: 'event',
          title: ev.title,
          time: ev.startTime,
          color: EVENT_COLOR[ev.type],
          meta: ev.type,
          rawEvent: ev,
        });
      }
    }

    for (const m of missions) {
      if (m.archived || m.dueDate !== dateKey) continue;
      const done = isMissionCompletedInCurrentCycle(m, todayKey);
      out.push({
        id: `ms-${m.id}`,
        kind: 'mission',
        title: m.title,
        time: m.dueTime,
        color: done ? '#52525b' : '#10b981',
        meta: `+${m.xpReward} XP`,
        completed: done,
      });
    }

    return out.sort((a, b) => (a.time ?? '99:99').localeCompare(b.time ?? '99:99'));
  };

  const monthCells = useMemo(
    () => getMonthGridDays(cursorYear, cursorMonth),
    [cursorYear, cursorMonth],
  );
  const weekDays = useMemo(() => getWeekDaysFrom(weekStart), [weekStart]);
  const selectedEntries = useMemo(
    () => getEntriesForDate(selectedDate),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedDate, calendarEvents, missions, todayKey],
  );

  const openCreate = (targetDate: string = selectedDate) => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setDate(targetDate);
    setStartTime('');
    setEndTime('');
    setType('study');
    setSubjectId('');
    setReminderMins('');
    setRecurringWeekdays([]);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (ev: CalendarEvent) => {
    setEditing(ev);
    setTitle(ev.title);
    setDescription(ev.description);
    setDate(ev.date);
    setStartTime(ev.startTime ?? '');
    setEndTime(ev.endTime ?? '');
    setType(ev.type);
    setSubjectId(ev.subjectId ?? '');
    setReminderMins(ev.reminderMinutesBefore !== null ? String(ev.reminderMinutesBefore) : '');
    setRecurringWeekdays(ev.recurringWeekdays ?? []);
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!title.trim()) {
      setFormError('Event title is required.');
      return;
    }
    await saveCalendarEvent({
      id: editing?.id,
      title: title.trim(),
      description: description.trim(),
      date,
      startTime: startTime || null,
      endTime: endTime || null,
      type,
      subjectId: subjectId || null,
      reminderMinutesBefore: reminderMins !== '' ? Math.max(0, Number.parseInt(reminderMins, 10) || 0) : null,
      recurringWeekdays,
    });
    setSelectedDate(date);
    setModalOpen(false);
  };

  const toggleWeekday = (wd: number) => {
    setRecurringWeekdays((prev) =>
      prev.includes(wd) ? prev.filter((x) => x !== wd) : [...prev, wd],
    );
  };

  const navigatePrev = () => {
    if (view === 'month') {
      const d = new Date(cursorYear, cursorMonth - 1, 1);
      setCursorYear(d.getFullYear());
      setCursorMonth(d.getMonth());
    } else {
      setWeekStart(addDays(weekStart, -7));
    }
  };

  const navigateNext = () => {
    if (view === 'month') {
      const d = new Date(cursorYear, cursorMonth + 1, 1);
      setCursorYear(d.getFullYear());
      setCursorMonth(d.getMonth());
    } else {
      setWeekStart(addDays(weekStart, 7));
    }
  };

  const jumpToday = () => {
    setCursorYear(todayDate.getFullYear());
    setCursorMonth(todayDate.getMonth());
    setWeekStart(getStartOfWeek(todayKey));
    setSelectedDate(todayKey);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">Calendar</h1>
          <p className="text-xs sm:text-sm text-zinc-400">
            Schedule study blocks, track mission deadlines, and enable local reminders.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-white/10 bg-black/40 p-1">
            {(['month', 'week'] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition-all ${
                  view === v ? 'bg-accent text-obsidian-950' : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {v}
              </button>
            ))}
          </div>
          <Button variant="primary" onClick={() => openCreate(selectedDate)}>
            <Plus className="h-4 w-4" />
            Event
          </Button>
        </div>
      </div>

      {/* Navigation Toolbar */}
      <Card className="p-3 sm:p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="icon" onClick={navigatePrev} aria-label="Previous period">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="secondary" size="icon" onClick={navigateNext} aria-label="Next period">
            <ChevronRight className="h-4 w-4" />
          </Button>
          <h2 className="ml-1 text-sm sm:text-base font-bold text-zinc-100">
            {view === 'month'
              ? formatMonthYear(cursorYear, cursorMonth)
              : `${formatShortDate(weekDays[0])} — ${formatShortDate(weekDays[6])}`}
          </h2>
        </div>
        <Button variant="outline" size="sm" onClick={jumpToday}>
          Today
        </Button>
      </Card>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-5">
        {/* Main Calendar Grid */}
        <Card className="xl:col-span-3 p-3 sm:p-4 overflow-x-auto">
          {view === 'month' ? (
            <div className="min-w-[540px] sm:min-w-0">
              <div className="grid grid-cols-7 gap-1 mb-1">
                {WEEKDAYS.map((w) => (
                  <div
                    key={w}
                    className="py-1.5 text-center text-[11px] font-mono font-semibold uppercase tracking-wider text-zinc-500"
                  >
                    {w}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {monthCells.map((cell) => {
                  const entries = getEntriesForDate(cell.dateKey);
                  const isToday = cell.dateKey === todayKey;
                  const isSelected = cell.dateKey === selectedDate;
                  const dayNum = Number.parseInt(cell.dateKey.slice(8, 10), 10);
                  return (
                    <button
                      key={cell.dateKey}
                      type="button"
                      onClick={() => setSelectedDate(cell.dateKey)}
                      className={`min-h-[76px] sm:min-h-[92px] flex flex-col items-start rounded-xl border p-1.5 sm:p-2 text-left transition-all ${
                        isSelected
                          ? 'border-accent/70 bg-accent/10 shadow-[0_0_16px_-8px_rgb(var(--accent-rgb))]'
                          : isToday
                            ? 'border-accent/35 bg-white/[0.03]'
                            : 'border-white/[0.05] bg-black/20 hover:border-white/15'
                      } ${cell.inMonth ? '' : 'opacity-40'}`}
                    >
                      <span
                        className={`font-mono text-xs font-bold mb-1 ${
                          isToday
                            ? 'flex h-6 w-6 items-center justify-center rounded-full bg-accent text-obsidian-950'
                            : 'text-zinc-300'
                        }`}
                      >
                        {dayNum}
                      </span>
                      <div className="w-full space-y-1">
                        {entries.slice(0, 2).map((en) => (
                          <div
                            key={en.id}
                            className="w-full truncate rounded px-1.5 py-0.5 text-[10px] font-medium"
                            style={{
                              backgroundColor: `${en.color}22`,
                              color: en.completed ? '#a1a1aa' : '#f4f4f5',
                              borderLeft: `2px solid ${en.color}`,
                            }}
                          >
                            {en.title}
                          </div>
                        ))}
                        {entries.length > 2 && (
                          <div className="text-[10px] font-mono text-zinc-500 pl-1">
                            +{entries.length - 2} more
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-7 gap-2">
              {weekDays.map((dk) => {
                const entries = getEntriesForDate(dk);
                const isToday = dk === todayKey;
                const isSelected = dk === selectedDate;
                return (
                  <div
                    key={dk}
                    onClick={() => setSelectedDate(dk)}
                    className={`cursor-pointer rounded-xl border p-2.5 min-h-[160px] transition-all ${
                      isSelected
                        ? 'border-accent/65 bg-accent/10'
                        : isToday
                          ? 'border-accent/35 bg-white/[0.03]'
                          : 'border-white/[0.06] bg-black/20 hover:border-white/15'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-mono uppercase text-zinc-400">
                        {formatWeekdayShort(dk)}
                      </span>
                      <span
                        className={`font-mono text-xs font-bold ${
                          isToday
                            ? 'flex h-6 w-6 items-center justify-center rounded-full bg-accent text-obsidian-950'
                            : 'text-zinc-200'
                        }`}
                      >
                        {Number.parseInt(dk.slice(8, 10), 10)}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {entries.length === 0 ? (
                        <div className="text-[10px] text-zinc-600 py-2">No items</div>
                      ) : (
                        entries.map((en) => (
                          <div
                            key={en.id}
                            className="rounded-lg px-2 py-1.5 text-[11px]"
                            style={{
                              backgroundColor: `${en.color}22`,
                              borderLeft: `2px solid ${en.color}`,
                            }}
                          >
                            <div className="font-semibold text-zinc-100 truncate">{en.title}</div>
                            {en.time && (
                              <div className="text-[10px] text-zinc-400 font-mono">
                                {formatTime12h(en.time)}
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Selected Day Details */}
        <Card className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
                {selectedDate === todayKey ? 'Today' : formatWeekdayShort(selectedDate)}
              </div>
              <h3 className="text-base font-bold text-white">{formatShortDate(selectedDate)}</h3>
            </div>
            <Button variant="outline" size="sm" onClick={() => openCreate(selectedDate)}>
              <Plus className="h-3.5 w-3.5" />
              Add
            </Button>
          </div>

          {selectedEntries.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 p-5 text-center space-y-1">
              <CalendarDays className="h-6 w-6 text-zinc-600 mx-auto" />
              <p className="text-xs text-zinc-400">Nothing scheduled on this day.</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {selectedEntries.map((en) => {
                const sub = en.rawEvent?.subjectId ? subjectMap.get(en.rawEvent.subjectId) : undefined;
                return (
                  <div
                    key={en.id}
                    className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-3 space-y-1.5"
                    style={{ borderLeft: `3px solid ${en.color}` }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold text-zinc-100 break-words leading-snug">{en.title}</div>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-zinc-400">
                          {en.time && <span className="font-mono">{formatTime12h(en.time)}</span>}
                          <Badge variant={en.kind === 'mission' ? 'accent' : 'neutral'}>{en.meta}</Badge>
                        </div>
                      </div>
                      {en.kind === 'event' && en.rawEvent && (
                        <div className="flex items-center gap-0.5 shrink-0">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => openEdit(en.rawEvent!)}
                            aria-label={`Edit ${en.title}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => setDeleteTarget(en.rawEvent!)}
                            aria-label={`Delete ${en.title}`}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-rose-400" />
                          </Button>
                        </div>
                      )}
                    </div>
                    {sub && (
                      <div className="text-[11px] text-zinc-400 inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: sub.color }} />
                        {sub.name}
                      </div>
                    )}
                    {en.rawEvent?.description && (
                      <p className="text-xs text-zinc-400">{en.rawEvent.description}</p>
                    )}
                    {en.kind === 'mission' && !en.completed && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full mt-1"
                        onClick={() => completeMission(en.id.replace('ms-', ''))}
                      >
                        Mark Mission Complete
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Add / Edit Event Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Event' : 'Add Calendar Event'}
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={() => handleSubmit()}>
              {editing ? 'Save Event' : 'Add Event'}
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
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Title *</label>
            <input
              type="text"
              className="hud-input"
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Calculus Midterm Review"
              autoFocus
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Event Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as CalendarEventType)}
                className="hud-input"
              >
                <option value="study">Study Block</option>
                <option value="exam">Exam</option>
                <option value="deadline">Deadline</option>
                <option value="review">Review</option>
                <option value="event">General Event</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Date</label>
              <input
                type="date"
                className="hud-input font-mono"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Start Time</label>
              <input
                type="time"
                className="hud-input font-mono"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">End Time</label>
              <input
                type="time"
                className="hud-input font-mono"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Reminder (m)</label>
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
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Subject (optional)</label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="hud-input"
            >
              <option value="">None</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-2">
              Repeat Weekly On (optional study schedule)
            </label>
            <div className="flex gap-1.5">
              {JS_WEEKDAY_LABELS.map((d) => {
                const active = recurringWeekdays.includes(d.id);
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => toggleWeekday(d.id)}
                    className={`h-9 w-9 rounded-xl border text-xs font-bold transition-all ${
                      active
                        ? 'border-accent/60 bg-accent/20 text-accent-bright'
                        : 'border-white/10 bg-black/30 text-zinc-400 hover:border-white/25'
                    }`}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Notes</label>
            <textarea
              className="hud-input min-h-[70px] resize-y"
              maxLength={1000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) await removeCalendarEvent(deleteTarget.id);
        }}
        title="Delete Event"
        message={`Delete "${deleteTarget?.title}" from your calendar?`}
        confirmLabel="Delete Event"
      />
    </div>
  );
};

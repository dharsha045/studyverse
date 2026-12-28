/**
 * Timezone-safe local calendar date utilities.
 * Always represents calendar days in the user's local timezone as YYYY-MM-DD.
 */

export function toLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map((n) => Number.parseInt(n, 10));
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function addDays(dateKey: string, delta: number): string {
  const d = parseLocalDateKey(dateKey);
  d.setDate(d.getDate() + delta);
  return toLocalDateKey(d);
}

export function diffDays(aKey: string, bKey: string): number {
  const a = parseLocalDateKey(aKey);
  const b = parseLocalDateKey(bKey);
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((a.getTime() - b.getTime()) / msPerDay);
}

/** ISO week key (Monday-start), e.g., '2026-W53' */
export function getWeekKey(date: Date | string = new Date()): string {
  const d = typeof date === 'string' ? parseLocalDateKey(date) : new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  const day = d.getDay() || 7; // Mon=1..Sun=7
  d.setDate(d.getDate() + 4 - day);
  const yearStart = new Date(d.getFullYear(), 0, 1, 12);
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

/** Monday of the week containing `dateKey` */
export function getStartOfWeek(dateKey: string): string {
  const d = parseLocalDateKey(dateKey);
  const day = d.getDay(); // 0=Sun..6=Sat
  const offset = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + offset);
  return toLocalDateKey(d);
}

export function getMonthKey(date: Date | string = new Date()): string {
  const d = typeof date === 'string' ? parseLocalDateKey(date) : date;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function getMonthGridDays(year: number, monthIndex: number): { dateKey: string; inMonth: boolean }[] {
  const firstOfMonth = new Date(year, monthIndex, 1, 12);
  const startDay = (firstOfMonth.getDay() + 6) % 7; // Mon=0..Sun=6
  const daysInMonth = new Date(year, monthIndex + 1, 0, 12).getDate();
  const cells: { dateKey: string; inMonth: boolean }[] = [];

  for (let i = -startDay; i < 42 - startDay; i++) {
    const d = new Date(year, monthIndex, 1 + i, 12);
    cells.push({
      dateKey: toLocalDateKey(d),
      inMonth: i >= 0 && i < daysInMonth,
    });
  }
  return cells;
}

export function getWeekDaysFrom(startDateKey: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(startDateKey, i));
}

export function formatMinutes(totalMinutes: number): string {
  const rounded = Math.max(0, Math.round(totalMinutes));
  if (rounded < 60) return `${rounded}m`;
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function formatSecondsClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatShortDate(dateKey: string): string {
  const d = parseLocalDateKey(dateKey);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function formatWeekdayShort(dateKey: string): string {
  const d = parseLocalDateKey(dateKey);
  return d.toLocaleDateString(undefined, { weekday: 'short' });
}

export function formatMonthYear(year: number, monthIndex: number): string {
  const d = new Date(year, monthIndex, 1, 12);
  return d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

export function formatRelativeDate(dateKey: string): string {
  const today = toLocalDateKey();
  const diff = diffDays(dateKey, today);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  if (diff > 1 && diff <= 7) return `In ${diff}d`;
  if (diff < -1 && diff >= -7) return `${Math.abs(diff)}d ago`;
  return formatShortDate(dateKey);
}

export function formatTime12h(timeHHMM: string | null): string {
  if (!timeHHMM) return '';
  const [hStr, mStr] = timeHHMM.split(':');
  const h = Number.parseInt(hStr, 10);
  const m = Number.parseInt(mStr, 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return timeHHMM;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 || 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function combineDateAndTime(dateKey: string, timeHHMM: string | null): Date {
  const [y, m, d] = dateKey.split('-').map((n) => Number.parseInt(n, 10));
  if (!timeHHMM) return new Date(y, (m || 1) - 1, d || 1, 9, 0, 0, 0);
  const [hh, mm] = timeHHMM.split(':').map((n) => Number.parseInt(n, 10));
  return new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0, 0);
}

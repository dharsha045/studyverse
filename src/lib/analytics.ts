import type {
  FocusSession,
  GamingSession,
  MissionCompletion,
  Subject,
} from '../types/models';
import { addDays, formatShortDate, formatWeekdayShort, getStartOfWeek, parseLocalDateKey, toLocalDateKey } from './dates';

export interface StudySeriesPoint {
  label: string;
  key: string;
  minutes: number;
  sessions: number;
  missions: number;
  gamingMinutes: number;
}

export function buildDailySeries(
  days: number,
  sessions: FocusSession[],
  completions: MissionCompletion[],
  gaming: GamingSession[],
  todayKey: string = toLocalDateKey(),
): StudySeriesPoint[] {
  const sessionMap = new Map<string, { sec: number; count: number }>();
  for (const s of sessions) {
    const cur = sessionMap.get(s.localDate) ?? { sec: 0, count: 0 };
    cur.sec += s.durationSeconds;
    cur.count += 1;
    sessionMap.set(s.localDate, cur);
  }
  const missionMap = new Map<string, number>();
  for (const c of completions) {
    missionMap.set(c.localDate, (missionMap.get(c.localDate) ?? 0) + 1);
  }
  const gamingMap = new Map<string, number>();
  for (const g of gaming) {
    gamingMap.set(g.date, (gamingMap.get(g.date) ?? 0) + g.durationMinutes);
  }

  const out: StudySeriesPoint[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const key = addDays(todayKey, -i);
    const s = sessionMap.get(key) ?? { sec: 0, count: 0 };
    out.push({
      key,
      label: days <= 7 ? formatWeekdayShort(key) : formatShortDate(key),
      minutes: Math.round(s.sec / 60),
      sessions: s.count,
      missions: missionMap.get(key) ?? 0,
      gamingMinutes: gamingMap.get(key) ?? 0,
    });
  }
  return out;
}

export function buildWeeklySeries(
  weeks: number,
  sessions: FocusSession[],
  completions: MissionCompletion[],
  gaming: GamingSession[],
  todayKey: string = toLocalDateKey(),
): StudySeriesPoint[] {
  const thisWeekStart = getStartOfWeek(todayKey);
  const buckets: { key: string; start: string; end: string; sec: number; sessions: number; missions: number; gaming: number }[] = [];

  for (let i = weeks - 1; i >= 0; i--) {
    const start = addDays(thisWeekStart, -7 * i);
    const end = addDays(start, 6);
    buckets.push({ key: start, start, end, sec: 0, sessions: 0, missions: 0, gaming: 0 });
  }

  for (const s of sessions) {
    const b = buckets.find((x) => s.localDate >= x.start && s.localDate <= x.end);
    if (b) {
      b.sec += s.durationSeconds;
      b.sessions += 1;
    }
  }
  for (const c of completions) {
    const b = buckets.find((x) => c.localDate >= x.start && c.localDate <= x.end);
    if (b) b.missions += 1;
  }
  for (const g of gaming) {
    const b = buckets.find((x) => g.date >= x.start && g.date <= x.end);
    if (b) b.gaming += g.durationMinutes;
  }

  return buckets.map((b) => ({
    key: b.key,
    label: formatShortDate(b.start),
    minutes: Math.round(b.sec / 60),
    sessions: b.sessions,
    missions: b.missions,
    gamingMinutes: b.gaming,
  }));
}

export function buildMonthlySeries(
  months: number,
  sessions: FocusSession[],
  completions: MissionCompletion[],
  gaming: GamingSession[],
  todayKey: string = toLocalDateKey(),
): StudySeriesPoint[] {
  const today = parseLocalDateKey(todayKey);
  const buckets: { key: string; label: string; sec: number; sessions: number; missions: number; gaming: number }[] = [];

  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth() - i, 1, 12);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString(undefined, { month: 'short' });
    buckets.push({ key, label, sec: 0, sessions: 0, missions: 0, gaming: 0 });
  }

  for (const s of sessions) {
    const mKey = s.localDate.slice(0, 7);
    const b = buckets.find((x) => x.key === mKey);
    if (b) {
      b.sec += s.durationSeconds;
      b.sessions += 1;
    }
  }
  for (const c of completions) {
    const mKey = c.localDate.slice(0, 7);
    const b = buckets.find((x) => x.key === mKey);
    if (b) b.missions += 1;
  }
  for (const g of gaming) {
    const mKey = g.date.slice(0, 7);
    const b = buckets.find((x) => x.key === mKey);
    if (b) b.gaming += g.durationMinutes;
  }

  return buckets.map((b) => ({
    key: b.key,
    label: b.label,
    minutes: Math.round(b.sec / 60),
    sessions: b.sessions,
    missions: b.missions,
    gamingMinutes: b.gaming,
  }));
}

export interface SubjectBreakdownItem {
  id: string;
  name: string;
  color: string;
  minutes: number;
  sessions: number;
  sharePercent: number;
}

export function buildSubjectBreakdown(
  subjects: Subject[],
  sessions: FocusSession[],
): SubjectBreakdownItem[] {
  const bySubject = new Map<string, { sec: number; count: number }>();
  let totalSec = 0;

  for (const s of sessions) {
    const id = s.subjectId ?? '__unassigned__';
    const cur = bySubject.get(id) ?? { sec: 0, count: 0 };
    cur.sec += s.durationSeconds;
    cur.count += 1;
    bySubject.set(id, cur);
    totalSec += s.durationSeconds;
  }

  const subjectMap = new Map(subjects.map((sub) => [sub.id, sub]));
  const items: SubjectBreakdownItem[] = [];

  for (const [id, data] of bySubject.entries()) {
    if (data.sec <= 0) continue;
    const sub = subjectMap.get(id);
    items.push({
      id,
      name: sub ? sub.name : 'Unassigned',
      color: sub ? sub.color : '#52525b',
      minutes: Math.round(data.sec / 60),
      sessions: data.count,
      sharePercent: totalSec > 0 ? Math.round((data.sec / totalSec) * 100) : 0,
    });
  }

  return items.sort((a, b) => b.minutes - a.minutes);
}

export interface HeatmapCell {
  dateKey: string;
  minutes: number;
  missions: number;
  intensity: 0 | 1 | 2 | 3 | 4;
}

export function buildActivityHeatmap(
  weeks: number,
  sessions: FocusSession[],
  completions: MissionCompletion[],
  todayKey: string = toLocalDateKey(),
): HeatmapCell[] {
  const minutesByDate = new Map<string, number>();
  for (const s of sessions) {
    minutesByDate.set(s.localDate, (minutesByDate.get(s.localDate) ?? 0) + s.durationSeconds / 60);
  }
  const missionsByDate = new Map<string, number>();
  for (const c of completions) {
    missionsByDate.set(c.localDate, (missionsByDate.get(c.localDate) ?? 0) + 1);
  }

  const endWeekStart = getStartOfWeek(todayKey);
  const startKey = addDays(endWeekStart, -(weeks - 1) * 7);
  const totalDays = weeks * 7;
  const cells: HeatmapCell[] = [];

  for (let i = 0; i < totalDays; i++) {
    const key = addDays(startKey, i);
    if (key > todayKey) {
      cells.push({ dateKey: key, minutes: 0, missions: 0, intensity: 0 });
      continue;
    }
    const mins = Math.round(minutesByDate.get(key) ?? 0);
    const miss = missionsByDate.get(key) ?? 0;
    const score = mins + miss * 15;
    let intensity: 0 | 1 | 2 | 3 | 4 = 0;
    if (score >= 180) intensity = 4;
    else if (score >= 90) intensity = 3;
    else if (score >= 45) intensity = 2;
    else if (score > 0) intensity = 1;
    cells.push({ dateKey: key, minutes: mins, missions: miss, intensity });
  }
  return cells;
}

export function calculateStudyTotals(
  sessions: FocusSession[],
  todayKey: string = toLocalDateKey(),
): {
  todayMinutes: number;
  weekMinutes: number;
  monthMinutes: number;
  totalMinutes: number;
  totalSessions: number;
  averageSessionMinutes: number;
} {
  const weekStart = getStartOfWeek(todayKey);
  const monthKey = todayKey.slice(0, 7);

  let todaySec = 0;
  let weekSec = 0;
  let monthSec = 0;
  let totalSec = 0;

  for (const s of sessions) {
    totalSec += s.durationSeconds;
    if (s.localDate === todayKey) todaySec += s.durationSeconds;
    if (s.localDate >= weekStart && s.localDate <= todayKey) weekSec += s.durationSeconds;
    if (s.localDate.slice(0, 7) === monthKey) monthSec += s.durationSeconds;
  }

  return {
    todayMinutes: Math.round(todaySec / 60),
    weekMinutes: Math.round(weekSec / 60),
    monthMinutes: Math.round(monthSec / 60),
    totalMinutes: Math.round(totalSec / 60),
    totalSessions: sessions.length,
    averageSessionMinutes: sessions.length > 0 ? Math.round(totalSec / 60 / sessions.length) : 0,
  };
}

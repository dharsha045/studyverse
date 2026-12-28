import { describe, expect, it } from 'vitest';
import {
  buildActivityHeatmap,
  buildDailySeries,
  buildSubjectBreakdown,
  calculateStudyTotals,
} from '../lib/analytics';
import type { FocusSession, Subject } from '../types/models';

describe('analytics pure calculations', () => {
  const subjects: Subject[] = [
    {
      id: 's_a',
      name: 'Physics',
      description: '',
      icon: 'Atom',
      color: '#10b981',
      targetWeeklyMinutes: 120,
      createdAt: '2026-12-28T00:00:00Z',
      updatedAt: '2026-12-28T00:00:00Z',
    },
  ];

  const sessions: FocusSession[] = [
    {
      id: '1',
      mode: 'pomodoro',
      phase: 'focus',
      subjectId: 's_a',
      missionId: null,
      durationSeconds: 3000, // 50m
      plannedSeconds: 3000,
      xpAwarded: 200,
      notes: '',
      startedAt: '2026-12-28T08:00:00Z',
      endedAt: '2026-12-28T08:50:00Z',
      localDate: '2026-12-28',
    },
    {
      id: '2',
      mode: 'stopwatch',
      phase: 'focus',
      subjectId: null,
      missionId: null,
      durationSeconds: 600, // 10m
      plannedSeconds: null,
      xpAwarded: 40,
      notes: '',
      startedAt: '2026-12-27T08:00:00Z',
      endedAt: '2026-12-27T08:10:00Z',
      localDate: '2026-12-27',
    },
  ];

  it('computes accurate totals and subject breakdown shares', () => {
    const totals = calculateStudyTotals(sessions, '2026-12-28');
    expect(totals.todayMinutes).toBe(50);
    expect(totals.totalMinutes).toBe(60);
    expect(totals.totalSessions).toBe(2);
    expect(totals.averageSessionMinutes).toBe(30);

    const breakdown = buildSubjectBreakdown(subjects, sessions);
    expect(breakdown[0].name).toBe('Physics');
    expect(breakdown[0].minutes).toBe(50);
    expect(breakdown[0].sharePercent).toBe(83);
    expect(breakdown[1].name).toBe('Unassigned');
    expect(breakdown[1].minutes).toBe(10);
  });

  it('builds daily series and heatmap with exact day counts', () => {
    const daily = buildDailySeries(7, sessions, [], [], '2026-12-28');
    expect(daily).toHaveLength(7);
    expect(daily[6].minutes).toBe(50);
    expect(daily[5].minutes).toBe(10);

    const map = buildActivityHeatmap(4, sessions, [], '2026-12-28');
    expect(map).toHaveLength(28);
    const todayCell = map.find((c) => c.dateKey === '2026-12-28');
    expect(todayCell?.minutes).toBe(50);
    expect(todayCell?.intensity).toBe(2);
  });
});

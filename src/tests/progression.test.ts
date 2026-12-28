import { describe, expect, it } from 'vitest';
import {
  calculateFocusXp,
  calculateLevelFromXp,
  calculateStreaks,
  calculateSubjectLevelFromXp,
  evaluateAchievements,
  getRankTitle,
  totalXpForLevel,
  xpRequiredForNextLevel,
} from '../lib/progression';
import {
  getCycleKeyForDate,
  getNextDueDate,
  isMissionCompletedInCurrentCycle,
  refreshRecurringMissionCycle,
} from '../lib/recurrence';
import type { Mission } from '../types/models';

describe('progression & XP calculations', () => {
  it('computes consistent level curve across boundaries', () => {
    expect(xpRequiredForNextLevel(1)).toBe(100);
    expect(xpRequiredForNextLevel(2)).toBe(150);
    expect(totalXpForLevel(1)).toBe(0);
    expect(totalXpForLevel(2)).toBe(100);
    expect(totalXpForLevel(3)).toBe(250);

    expect(calculateLevelFromXp(0)).toEqual({
      level: 1,
      currentLevelXp: 0,
      nextLevelXp: 100,
      progressPercent: 0,
    });
    expect(calculateLevelFromXp(99).level).toBe(1);
    expect(calculateLevelFromXp(100)).toEqual({
      level: 2,
      currentLevelXp: 0,
      nextLevelXp: 150,
      progressPercent: 0,
    });
    expect(calculateLevelFromXp(175)).toEqual({
      level: 2,
      currentLevelXp: 75,
      nextLevelXp: 150,
      progressPercent: 50,
    });
    expect(calculateLevelFromXp(250).level).toBe(3);
  });

  it('handles subject level curve and rank titles', () => {
    expect(calculateSubjectLevelFromXp(0).level).toBe(1);
    expect(calculateSubjectLevelFromXp(60).level).toBe(2);
    expect(getRankTitle(1)).toBe('Initiate');
    expect(getRankTitle(4)).toBe('Apprentice');
    expect(getRankTitle(12)).toBe('Architect');
    expect(getRankTitle(50)).toBe('Grandmaster');
  });

  it('calculates focus XP accurately from duration', () => {
    expect(calculateFocusXp(59, 4)).toBe(0);
    expect(calculateFocusXp(60, 4)).toBe(4);
    expect(calculateFocusXp(25 * 60, 4)).toBe(100);
    expect(calculateFocusXp(25 * 60, 6)).toBe(150);
  });

  it('calculates current and longest streaks accurately', () => {
    const empty = calculateStreaks(new Set(), '2026-12-28');
    expect(empty).toEqual({ currentStreak: 0, longestStreak: 0 });

    // Streak ending today
    const active = new Set(['2026-12-26', '2026-12-27', '2026-12-28', '2026-12-01', '2026-12-02']);
    expect(calculateStreaks(active, '2026-12-28')).toEqual({
      currentStreak: 3,
      longestStreak: 3,
    });

    // Streak intact when yesterday completed but today not yet
    const intact = new Set(['2026-12-25', '2026-12-26', '2026-12-27']);
    expect(calculateStreaks(intact, '2026-12-28')).toEqual({
      currentStreak: 3,
      longestStreak: 3,
    });

    // Broken streak when gap of 2+ days
    const broken = new Set(['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-26']);
    expect(calculateStreaks(broken, '2026-12-28')).toEqual({
      currentStreak: 0,
      longestStreak: 4,
    });
  });

  it('evaluates achievement unlocks from real stats', () => {
    const results = evaluateAchievements({
      sessions: [
        {
          id: 's1',
          mode: 'pomodoro',
          phase: 'focus',
          subjectId: null,
          missionId: null,
          durationSeconds: 3600,
          plannedSeconds: 3600,
          xpAwarded: 240,
          notes: '',
          startedAt: '2026-12-28T08:00:00Z',
          endedAt: '2026-12-28T09:00:00Z',
          localDate: '2026-12-28',
        },
      ],
      completions: [],
      subjects: [],
      level: 3,
      longestStreak: 3,
      unlocked: [],
    });

    const firstFocus = results.find((r) => r.definition.id === 'first_focus');
    const deepHour = results.find((r) => r.definition.id === 'deep_hour');
    const streak3 = results.find((r) => r.definition.id === 'streak_3');
    const streak7 = results.find((r) => r.definition.id === 'streak_7');
    expect(firstFocus?.unlocked).toBe(true);
    expect(deepHour?.unlocked).toBe(true);
    expect(streak3?.unlocked).toBe(true);
    expect(streak7?.unlocked).toBe(false);
  });
});

describe('recurring missions & cycle keys', () => {
  it('generates deterministic cycle keys', () => {
    expect(getCycleKeyForDate('none', '2026-12-28')).toBe('once');
    expect(getCycleKeyForDate('daily', '2026-12-28')).toBe('day:2026-12-28');
    expect(getCycleKeyForDate('weekly', '2026-12-28')).toMatch(/^week:\d{4}-W\d{2}$/);
    expect(getCycleKeyForDate('custom', '2026-12-28', 3)).toBe('custom:3:2026-12-28');
  });

  it('skips weekends for weekdays recurrence', () => {
    // 2026-12-25 is Friday
    expect(getNextDueDate('2026-12-25', 'weekdays', 1, '2026-12-25')).toBe('2026-12-28');
    expect(getNextDueDate('2026-12-28', 'daily', 1, '2026-12-28')).toBe('2026-12-29');
    expect(getNextDueDate('2026-12-28', 'weekly', 1, '2026-12-28')).toBe('2027-01-04');
    expect(getNextDueDate('2026-12-28', 'custom', 4, '2026-12-28')).toBe('2027-01-01');
  });

  it('refreshes recurring mission when new day arrives', () => {
    const m: Mission = {
      id: 'm1',
      title: 'Read 20 pages',
      description: '',
      type: 'daily',
      priority: 'medium',
      xpReward: 40,
      subjectId: null,
      dueDate: '2026-12-28',
      dueTime: null,
      recurrence: 'daily',
      recurrenceIntervalDays: 1,
      currentCycleKey: 'day:2026-12-27',
      completedCycleKey: 'day:2026-12-27',
      reminderMinutesBefore: null,
      archived: false,
      createdAt: '2026-12-27T00:00:00Z',
      updatedAt: '2026-12-27T00:00:00Z',
    };

    expect(isMissionCompletedInCurrentCycle(m, '2026-12-27')).toBe(true);
    expect(isMissionCompletedInCurrentCycle(m, '2026-12-28')).toBe(false);

    const refreshed = refreshRecurringMissionCycle(m, '2026-12-28');
    expect(refreshed.currentCycleKey).toBe('day:2026-12-28');
    expect(refreshed.completedCycleKey).toBeNull();
  });
});

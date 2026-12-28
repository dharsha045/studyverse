import type { Mission, RecurrencePattern } from '../types/models';
import { addDays, getWeekKey, parseLocalDateKey, toLocalDateKey } from './dates';

/**
 * Generates the canonical cycle key for a mission on a given local date.
 * Used as part of the unique completion key `${missionId}:${cycleKey}` to
 * strictly prevent duplicate XP awards within the same cycle.
 */
export function getCycleKeyForDate(
  recurrence: RecurrencePattern,
  dateKey: string = toLocalDateKey(),
  intervalDays = 1,
): string {
  switch (recurrence) {
    case 'daily':
    case 'weekdays':
      return `day:${dateKey}`;
    case 'weekly':
      return `week:${getWeekKey(dateKey)}`;
    case 'custom': {
      const safe = Math.max(1, Math.floor(intervalDays || 1));
      return `custom:${safe}:${dateKey}`;
    }
    case 'none':
    default:
      return 'once';
  }
}

/**
 * Computes the next due date (YYYY-MM-DD) after completing a recurring mission.
 */
export function getNextDueDate(
  currentDueDate: string | null,
  recurrence: RecurrencePattern,
  intervalDays = 1,
  completedDateKey: string = toLocalDateKey(),
): string | null {
  const base = currentDueDate && currentDueDate >= completedDateKey ? currentDueDate : completedDateKey;
  switch (recurrence) {
    case 'daily':
      return addDays(base, 1);
    case 'weekdays': {
      let next = addDays(base, 1);
      let d = parseLocalDateKey(next).getDay();
      while (d === 0 || d === 6) {
        next = addDays(next, 1);
        d = parseLocalDateKey(next).getDay();
      }
      return next;
    }
    case 'weekly':
      return addDays(base, 7);
    case 'custom':
      return addDays(base, Math.max(1, Math.floor(intervalDays || 1)));
    case 'none':
    default:
      return currentDueDate;
  }
}

/**
 * Returns whether a mission is currently completed for its active cycle.
 */
export function isMissionCompletedInCurrentCycle(mission: Mission, todayKey: string = toLocalDateKey()): boolean {
  if (mission.recurrence === 'none') {
    return mission.completedCycleKey !== null;
  }
  const activeKey = getCycleKeyForDate(mission.recurrence, todayKey, mission.recurrenceIntervalDays);
  // Recurring mission is completed if its last completedCycleKey matches today's cycle key
  // OR if its dueDate was pushed into the future beyond today.
  if (mission.completedCycleKey === activeKey) return true;
  return false;
}

/**
 * When loading missions on a new day/week, refreshes recurring missions whose
 * due cycle has arrived so they are ready to complete again.
 */
export function refreshRecurringMissionCycle(mission: Mission, todayKey: string = toLocalDateKey()): Mission {
  if (mission.recurrence === 'none') return mission;
  const activeKey = getCycleKeyForDate(mission.recurrence, todayKey, mission.recurrenceIntervalDays);
  if (mission.currentCycleKey !== activeKey && mission.completedCycleKey !== activeKey) {
    // Only reset if the previous completion was for an older cycle AND dueDate is today or earlier (or null)
    if (!mission.dueDate || mission.dueDate <= todayKey) {
      return {
        ...mission,
        currentCycleKey: activeKey,
        completedCycleKey: null,
        updatedAt: new Date().toISOString(),
      };
    }
  }
  return mission;
}

export function getRecurrenceLabel(recurrence: RecurrencePattern, intervalDays = 1): string {
  switch (recurrence) {
    case 'daily':
      return 'Daily';
    case 'weekdays':
      return 'Weekdays';
    case 'weekly':
      return 'Weekly';
    case 'custom':
      return `Every ${Math.max(1, intervalDays)}d`;
    case 'none':
    default:
      return 'One-time';
  }
}

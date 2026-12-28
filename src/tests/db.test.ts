import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  closeDbConnection,
  completeMissionAtomic,
  deleteFocusSessionAtomic,
  deleteSubjectCascade,
  exportBackupPayload,
  importBackupPayload,
  loadAllData,
  putMission,
  putSubject,
  recordFocusSessionAtomic,
  resetAllDatabaseData,
  undoMissionCompletionAtomic,
} from '../lib/db';
import type { FocusSession, Mission, Subject } from '../types/models';

describe('IndexedDB persistence & atomic reward integrity', () => {
  beforeEach(async () => {
    await resetAllDatabaseData();
    await closeDbConnection();
  });

  it('prevents duplicate mission completion XP rewards in same cycle', async () => {
    const mission: Mission = {
      id: 'm_test_1',
      title: 'Solve 5 DP problems',
      description: '',
      type: 'daily',
      priority: 'high',
      xpReward: 75,
      subjectId: null,
      dueDate: '2026-12-28',
      dueTime: null,
      recurrence: 'daily',
      recurrenceIntervalDays: 1,
      currentCycleKey: 'day:2026-12-28',
      completedCycleKey: null,
      reminderMinutesBefore: null,
      archived: false,
      createdAt: '2026-12-28T00:00:00.000Z',
      updatedAt: '2026-12-28T00:00:00.000Z',
    };
    await putMission(mission);

    const first = await completeMissionAtomic(mission.id, 25, '2026-12-28');
    expect(first.completed).toBe(true);
    expect(first.xpAwarded).toBe(75);
    expect(first.streakBonusAwarded).toBe(25);

    // Attempt completing again on same day
    const duplicate = await completeMissionAtomic(mission.id, 25, '2026-12-28');
    expect(duplicate.completed).toBe(false);
    expect(duplicate.alreadyRewarded).toBe(true);
    expect(duplicate.xpAwarded).toBe(0);

    const snap = await loadAllData();
    expect(snap.missionCompletions.length).toBe(1);
    expect(snap.xpLedger.reduce((s, e) => s + e.amount, 0)).toBe(100);

    // Undo reverses mission XP accurately
    const undone = await undoMissionCompletionAtomic(mission.id, 'day:2026-12-28');
    expect(undone).toBe(true);
    const afterUndo = await loadAllData();
    expect(afterUndo.missionCompletions.length).toBe(0);
    expect(afterUndo.xpLedger.find((e) => e.sourceType === 'mission')).toBeUndefined();
  });

  it('preserves historical sessions as unassigned when deleting a subject', async () => {
    const sub: Subject = {
      id: 'sub_math',
      name: 'Calculus',
      description: '',
      icon: 'Calculator',
      color: '#10b981',
      targetWeeklyMinutes: 180,
      createdAt: '2026-12-28T00:00:00.000Z',
      updatedAt: '2026-12-28T00:00:00.000Z',
    };
    await putSubject(sub);

    const session: FocusSession = {
      id: 'sess_1',
      mode: 'pomodoro',
      phase: 'focus',
      subjectId: sub.id,
      missionId: null,
      durationSeconds: 1500,
      plannedSeconds: 1500,
      xpAwarded: 100,
      notes: 'Integrals',
      startedAt: '2026-12-28T10:00:00.000Z',
      endedAt: '2026-12-28T10:25:00.000Z',
      localDate: '2026-12-28',
    };
    await recordFocusSessionAtomic(session, 0);
    await deleteSubjectCascade(sub.id);

    const snap = await loadAllData();
    expect(snap.subjects.length).toBe(0);
    expect(snap.focusSessions.length).toBe(1);
    expect(snap.focusSessions[0].subjectId).toBeNull();
    expect(snap.xpLedger.length).toBe(1);

    // Deleting session removes its XP ledger entry too
    await deleteFocusSessionAtomic(session.id);
    const afterDel = await loadAllData();
    expect(afterDel.focusSessions.length).toBe(0);
    expect(afterDel.xpLedger.length).toBe(0);
  });

  it('round-trips complete export and replace import backup', async () => {
    await putSubject({
      id: 'sub_cs',
      name: 'Computer Science',
      description: 'Systems',
      icon: 'Cpu',
      color: '#06b6d4',
      targetWeeklyMinutes: 240,
      createdAt: '2026-12-28T00:00:00.000Z',
      updatedAt: '2026-12-28T00:00:00.000Z',
    });

    const exported = await exportBackupPayload();
    await resetAllDatabaseData();
    expect((await loadAllData()).subjects.length).toBe(0);

    await importBackupPayload(exported, 'replace');
    const restored = await loadAllData();
    expect(restored.subjects.length).toBe(1);
    expect(restored.subjects[0].name).toBe('Computer Science');
  });
});

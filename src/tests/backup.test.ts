import { describe, expect, it } from 'vitest';
import { validateBackupJson } from '../lib/backup';
import { createDefaultProfile } from '../types/models';

describe('JSON backup validation', () => {
  it('accepts a valid v1 backup payload', () => {
    const payload = {
      schemaVersion: 1,
      app: 'studyverse',
      exportedAt: new Date().toISOString(),
      profile: createDefaultProfile(),
      subjects: [
        {
          id: 'subj_1',
          name: 'Algorithms',
          description: 'Graphs & DP',
          icon: 'Code2',
          color: '#10b981',
          targetWeeklyMinutes: 300,
          createdAt: '2026-12-28T00:00:00.000Z',
          updatedAt: '2026-12-28T00:00:00.000Z',
        },
      ],
      missions: [],
      missionCompletions: [],
      focusSessions: [],
      calendarEvents: [],
      gamingSessions: [],
      xpLedger: [
        {
          id: 'session:s1',
          sourceType: 'session',
          sourceId: 's1',
          subjectId: 'subj_1',
          amount: 100,
          label: 'Focus 25m',
          localDate: '2026-12-28',
          createdAt: '2026-12-28T10:00:00.000Z',
        },
      ],
      achievements: [],
    };

    const res = validateBackupJson(JSON.stringify(payload));
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.summary.subjects).toBe(1);
      expect(res.summary.totalXp).toBe(100);
    }
  });

  it('rejects empty, malformed JSON, and wrong schema safely', () => {
    expect(validateBackupJson('').ok).toBe(false);
    expect(validateBackupJson('{broken json').ok).toBe(false);
    expect(validateBackupJson(JSON.stringify({ app: 'other', schemaVersion: 99 })).ok).toBe(false);
  });

  it('rejects invalid date formats and negative XP values', () => {
    const bad = {
      schemaVersion: 1,
      app: 'studyverse',
      exportedAt: '2026-12-28T00:00:00.000Z',
      profile: createDefaultProfile(),
      subjects: [],
      missions: [],
      missionCompletions: [],
      focusSessions: [],
      calendarEvents: [],
      gamingSessions: [],
      xpLedger: [
        {
          id: 'x1',
          sourceType: 'session',
          sourceId: 's1',
          subjectId: null,
          amount: -50,
          label: 'Bad',
          localDate: '28-12-2026',
          createdAt: '2026-12-28T00:00:00.000Z',
        },
      ],
      achievements: [],
    };
    const res = validateBackupJson(JSON.stringify(bad));
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.details?.length).toBeGreaterThan(0);
    }
  });
});

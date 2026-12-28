import { z } from 'zod';
import type { BackupPayloadV1 } from '../types/models';

const dateKeySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD date');
const isoStringSchema = z.string().min(10);

const subjectIconSchema = z.enum([
  'BookOpen',
  'Code2',
  'Cpu',
  'FlaskConical',
  'Calculator',
  'Atom',
  'Globe',
  'Languages',
  'Landmark',
  'Music',
  'Palette',
  'Dumbbell',
  'Brain',
  'Rocket',
  'Database',
  'Shield',
  'Scale',
  'Stethoscope',
  'Compass',
  'Zap',
]);

const profileSchema = z.object({
  id: z.literal('primary'),
  username: z.string().min(1).max(60),
  avatarIcon: subjectIconSchema,
  avatarColor: z.string().min(4).max(20),
  bio: z.string().max(240),
  dailyGoalMinutes: z.number().finite().min(5).max(1440),
  createdAt: isoStringSchema,
  updatedAt: isoStringSchema,
});

const subjectSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(80),
  description: z.string().max(400).default(''),
  icon: subjectIconSchema,
  color: z.string().min(4).max(20),
  targetWeeklyMinutes: z.number().finite().min(0).max(10080).default(0),
  createdAt: isoStringSchema,
  updatedAt: isoStringSchema,
});

const missionSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(160),
  description: z.string().max(1000).default(''),
  type: z.enum(['daily', 'weekly', 'custom']),
  priority: z.enum(['low', 'medium', 'high', 'critical']),
  xpReward: z.number().finite().min(0).max(100000),
  subjectId: z.string().nullable().default(null),
  dueDate: dateKeySchema.nullable().default(null),
  dueTime: z.string().nullable().default(null),
  recurrence: z.enum(['none', 'daily', 'weekdays', 'weekly', 'custom']).default('none'),
  recurrenceIntervalDays: z.number().int().min(1).max(365).default(1),
  currentCycleKey: z.string().min(1).default('once'),
  completedCycleKey: z.string().nullable().default(null),
  reminderMinutesBefore: z.number().int().min(0).max(10080).nullable().default(null),
  archived: z.boolean().default(false),
  createdAt: isoStringSchema,
  updatedAt: isoStringSchema,
});

const missionCompletionSchema = z.object({
  id: z.string().min(1),
  missionId: z.string().min(1),
  missionTitle: z.string().min(1),
  missionType: z.enum(['daily', 'weekly', 'custom']),
  priority: z.enum(['low', 'medium', 'high', 'critical']),
  subjectId: z.string().nullable().default(null),
  cycleKey: z.string().min(1),
  xpAwarded: z.number().finite().min(0),
  completedAt: isoStringSchema,
  localDate: dateKeySchema,
});

const focusSessionSchema = z.object({
  id: z.string().min(1),
  mode: z.enum(['pomodoro', 'stopwatch']),
  phase: z.enum(['focus', 'shortBreak', 'longBreak']),
  subjectId: z.string().nullable().default(null),
  missionId: z.string().nullable().default(null),
  durationSeconds: z.number().finite().min(0).max(86400 * 2),
  plannedSeconds: z.number().finite().min(0).nullable().default(null),
  xpAwarded: z.number().finite().min(0),
  notes: z.string().max(1000).default(''),
  startedAt: isoStringSchema,
  endedAt: isoStringSchema,
  localDate: dateKeySchema,
});

const calendarEventSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(160),
  description: z.string().max(1000).default(''),
  date: dateKeySchema,
  startTime: z.string().nullable().default(null),
  endTime: z.string().nullable().default(null),
  type: z.enum(['study', 'exam', 'deadline', 'review', 'event']),
  subjectId: z.string().nullable().default(null),
  reminderMinutesBefore: z.number().int().min(0).max(10080).nullable().default(null),
  recurringWeekdays: z.array(z.number().int().min(0).max(6)).default([]),
  createdAt: isoStringSchema,
  updatedAt: isoStringSchema,
});

const gamingSessionSchema = z.object({
  id: z.string().min(1),
  gameTitle: z.string().min(1).max(120),
  durationMinutes: z.number().finite().min(1).max(1440),
  date: dateKeySchema,
  notes: z.string().max(500).default(''),
  tag: z.enum(['solo', 'multiplayer', 'ranked', 'casual', 'story']).default('casual'),
  createdAt: isoStringSchema,
  updatedAt: isoStringSchema,
});

const xpLedgerSchema = z.object({
  id: z.string().min(1),
  sourceType: z.enum(['session', 'mission', 'achievement', 'streak']),
  sourceId: z.string().min(1),
  subjectId: z.string().nullable().default(null),
  amount: z.number().finite().min(0),
  label: z.string().max(240).default(''),
  localDate: dateKeySchema,
  createdAt: isoStringSchema,
});

const achievementUnlockSchema = z.object({
  id: z.string().min(1),
  unlockedAt: isoStringSchema,
  xpAwarded: z.number().finite().min(0),
});

export const backupPayloadSchema = z.object({
  schemaVersion: z.literal(1),
  app: z.literal('studyverse'),
  exportedAt: isoStringSchema,
  profile: profileSchema,
  subjects: z.array(subjectSchema),
  missions: z.array(missionSchema),
  missionCompletions: z.array(missionCompletionSchema),
  focusSessions: z.array(focusSessionSchema),
  calendarEvents: z.array(calendarEventSchema),
  gamingSessions: z.array(gamingSessionSchema),
  xpLedger: z.array(xpLedgerSchema),
  achievements: z.array(achievementUnlockSchema),
  settings: z.record(z.string(), z.unknown()).optional(),
});

export interface BackupValidationSuccess {
  ok: true;
  data: BackupPayloadV1;
  summary: {
    exportedAt: string;
    username: string;
    subjects: number;
    missions: number;
    completions: number;
    focusSessions: number;
    calendarEvents: number;
    gamingSessions: number;
    xpEntries: number;
    achievements: number;
    totalXp: number;
  };
}

export interface BackupValidationFailure {
  ok: false;
  error: string;
  details?: string[];
}

export type BackupValidationResult = BackupValidationSuccess | BackupValidationFailure;

export function validateBackupJson(jsonText: string): BackupValidationResult {
  if (!jsonText || !jsonText.trim()) {
    return { ok: false, error: 'The backup file is empty.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch (err) {
    return {
      ok: false,
      error: 'Invalid JSON syntax. The file appears to be corrupted.',
      details: [err instanceof Error ? err.message : 'JSON parse error'],
    };
  }

  const result = backupPayloadSchema.safeParse(parsed);
  if (!result.success) {
    const issues = result.error.issues.slice(0, 6).map((i) => `${i.path.join('.') || 'root'}: ${i.message}`);
    return {
      ok: false,
      error: 'This file is not a valid Studyverse backup (schema validation failed).',
      details: issues,
    };
  }

  const data = result.data as BackupPayloadV1;
  const totalXp = data.xpLedger.reduce((sum, e) => sum + e.amount, 0);

  return {
    ok: true,
    data,
    summary: {
      exportedAt: data.exportedAt,
      username: data.profile.username,
      subjects: data.subjects.length,
      missions: data.missions.length,
      completions: data.missionCompletions.length,
      focusSessions: data.focusSessions.length,
      calendarEvents: data.calendarEvents.length,
      gamingSessions: data.gamingSessions.length,
      xpEntries: data.xpLedger.length,
      achievements: data.achievements.length,
      totalXp,
    },
  };
}

export function triggerJsonDownload(payload: BackupPayloadV1): void {
  const dateStamp = new Date().toISOString().slice(0, 10);
  const filename = `studyverse-backup-${dateStamp}.json`;
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

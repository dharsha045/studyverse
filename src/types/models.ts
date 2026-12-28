export type NavRoute =
  | 'dashboard'
  | 'focus'
  | 'missions'
  | 'subjects'
  | 'calendar'
  | 'analytics'
  | 'progression'
  | 'gaming'
  | 'settings';

export type AccentPreset = 'emerald' | 'cyan' | 'violet' | 'amber' | 'crimson';

export type MissionType = 'daily' | 'weekly' | 'custom';
export type MissionPriority = 'low' | 'medium' | 'high' | 'critical';
export type RecurrencePattern = 'none' | 'daily' | 'weekdays' | 'weekly' | 'custom';

export type TimerMode = 'pomodoro' | 'stopwatch';
export type PomodoroPhase = 'focus' | 'shortBreak' | 'longBreak';
export type TimerStatus = 'idle' | 'running' | 'paused';

export type CalendarEventType = 'study' | 'exam' | 'deadline' | 'review' | 'event';

export type SubjectIconName =
  | 'BookOpen'
  | 'Code2'
  | 'Cpu'
  | 'FlaskConical'
  | 'Calculator'
  | 'Atom'
  | 'Globe'
  | 'Languages'
  | 'Landmark'
  | 'Music'
  | 'Palette'
  | 'Dumbbell'
  | 'Brain'
  | 'Rocket'
  | 'Database'
  | 'Shield'
  | 'Scale'
  | 'Stethoscope'
  | 'Compass'
  | 'Zap';

export interface PlayerProfile {
  id: 'primary';
  username: string;
  avatarIcon: SubjectIconName;
  avatarColor: string;
  bio: string;
  dailyGoalMinutes: number;
  createdAt: string;
  updatedAt: string;
}

export interface Subject {
  id: string;
  name: string;
  description: string;
  icon: SubjectIconName;
  color: string;
  targetWeeklyMinutes: number;
  createdAt: string;
  updatedAt: string;
}

export interface Mission {
  id: string;
  title: string;
  description: string;
  type: MissionType;
  priority: MissionPriority;
  xpReward: number;
  subjectId: string | null;
  dueDate: string | null; // YYYY-MM-DD
  dueTime: string | null; // HH:mm
  recurrence: RecurrencePattern;
  recurrenceIntervalDays: number; // used when recurrence === 'custom'
  currentCycleKey: string; // e.g., '2026-12-28' for daily, '2026-W53' for weekly, or 'once'
  completedCycleKey: string | null; // non-null when current non-recurring mission is completed
  reminderMinutesBefore: number | null;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MissionCompletion {
  id: string; // `${missionId}:${cycleKey}`
  missionId: string;
  missionTitle: string;
  missionType: MissionType;
  priority: MissionPriority;
  subjectId: string | null;
  cycleKey: string;
  xpAwarded: number;
  completedAt: string; // ISO string
  localDate: string; // YYYY-MM-DD
}

export interface FocusSession {
  id: string;
  mode: TimerMode;
  phase: PomodoroPhase;
  subjectId: string | null;
  missionId: string | null;
  durationSeconds: number; // actual focused seconds
  plannedSeconds: number | null;
  xpAwarded: number;
  notes: string;
  startedAt: string; // ISO
  endedAt: string; // ISO
  localDate: string; // YYYY-MM-DD
}

export interface CalendarEvent {
  id: string;
  title: string;
  description: string;
  date: string; // YYYY-MM-DD
  startTime: string | null; // HH:mm
  endTime: string | null; // HH:mm
  type: CalendarEventType;
  subjectId: string | null;
  reminderMinutesBefore: number | null;
  recurringWeekdays: number[]; // 0=Sun..6=Sat (empty = single event)
  createdAt: string;
  updatedAt: string;
}

export interface GamingSession {
  id: string;
  gameTitle: string;
  durationMinutes: number;
  date: string; // YYYY-MM-DD
  notes: string;
  tag: 'solo' | 'multiplayer' | 'ranked' | 'casual' | 'story';
  createdAt: string;
  updatedAt: string;
}

export type XpSourceType = 'session' | 'mission' | 'achievement' | 'streak';

export interface XpLedgerEntry {
  id: string; // unique dedupe key e.g., `session:<id>`, `mission:<missionId>:<cycleKey>`
  sourceType: XpSourceType;
  sourceId: string;
  subjectId: string | null;
  amount: number;
  label: string;
  localDate: string;
  createdAt: string;
}

export interface AchievementUnlock {
  id: string; // achievement definition id
  unlockedAt: string;
  xpAwarded: number;
}

export interface PersistedTimerState {
  id: 'active';
  mode: TimerMode;
  phase: PomodoroPhase;
  status: TimerStatus;
  durationMs: number; // total planned ms for current pomodoro phase
  startedAtMs: number | null; // epoch ms when current running interval began
  pausedRemainingMs: number; // remaining ms when paused/idle (pomodoro)
  elapsedBeforePauseMs: number; // accumulated elapsed ms before current running interval
  pomodoroCycle: number; // completed focus rounds in current sequence
  subjectId: string | null;
  missionId: string | null;
  notes: string;
  sessionStartIso: string | null;
  updatedAtMs: number;
}

export interface AppSettings {
  theme: AccentPreset;
  glowEffects: boolean;
  compactMode: boolean;
  reducedMotion: boolean;
  soundEnabled: boolean;
  soundVolume: number; // 0 to 1
  notificationsEnabled: boolean;
  notifyTimerComplete: boolean;
  notifyReminders: boolean;
  notifyDailyGoal: boolean;
  notifyLevelUp: boolean;
  pomodoroFocusMinutes: number;
  pomodoroShortBreakMinutes: number;
  pomodoroLongBreakMinutes: number;
  pomodoroRoundsBeforeLongBreak: number;
  autoStartBreaks: boolean;
  autoStartFocus: boolean;
  xpPerFocusMinute: number;
  defaultDailyMissionXp: number;
  defaultWeeklyMissionXp: number;
  defaultCustomMissionXp: number;
  streakDailyBonusXp: number;
  gamingDailyLimitMinutes: number | null;
  gamingWeeklyLimitMinutes: number | null;
  sidebarCollapsed: boolean;
  notifiedReminderKeys: string[];
}

export interface BackupPayloadV1 {
  schemaVersion: 1;
  app: 'studyverse';
  exportedAt: string;
  profile: PlayerProfile;
  subjects: Subject[];
  missions: Mission[];
  missionCompletions: MissionCompletion[];
  focusSessions: FocusSession[];
  calendarEvents: CalendarEvent[];
  gamingSessions: GamingSession[];
  xpLedger: XpLedgerEntry[];
  achievements: AchievementUnlock[];
  settings?: Partial<AppSettings>;
}

export interface SubjectStats {
  subject: Subject;
  totalMinutes: number;
  weekMinutes: number;
  sessionCount: number;
  completedMissions: number;
  xp: number;
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
}

export interface ProgressionSummary {
  totalXp: number;
  level: number;
  title: string;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
  currentStreak: number;
  longestStreak: number;
  activeDates: Set<string>;
}

export interface AchievementDefinition {
  id: string;
  name: string;
  description: string;
  category: 'focus' | 'missions' | 'streaks' | 'subjects' | 'levels';
  icon: SubjectIconName;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  xpReward: number;
  target: number;
}

export const SUBJECT_COLORS = [
  { id: 'emerald', label: 'Emerald', hex: '#10b981' },
  { id: 'cyan', label: 'Cyan', hex: '#06b6d4' },
  { id: 'sky', label: 'Sky', hex: '#38bdf8' },
  { id: 'indigo', label: 'Indigo', hex: '#818cf8' },
  { id: 'violet', label: 'Violet', hex: '#a855f7' },
  { id: 'pink', label: 'Rose', hex: '#f43f5e' },
  { id: 'amber', label: 'Amber', hex: '#f59e0b' },
  { id: 'lime', label: 'Lime', hex: '#84cc16' },
  { id: 'teal', label: 'Teal', hex: '#14b8a6' },
  { id: 'orange', label: 'Orange', hex: '#fb923c' },
] as const;

export const SUBJECT_ICON_OPTIONS: SubjectIconName[] = [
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
];

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'emerald',
  glowEffects: true,
  compactMode: false,
  reducedMotion: false,
  soundEnabled: true,
  soundVolume: 0.45,
  notificationsEnabled: false,
  notifyTimerComplete: true,
  notifyReminders: true,
  notifyDailyGoal: true,
  notifyLevelUp: true,
  pomodoroFocusMinutes: 25,
  pomodoroShortBreakMinutes: 5,
  pomodoroLongBreakMinutes: 15,
  pomodoroRoundsBeforeLongBreak: 4,
  autoStartBreaks: false,
  autoStartFocus: false,
  xpPerFocusMinute: 4,
  defaultDailyMissionXp: 40,
  defaultWeeklyMissionXp: 120,
  defaultCustomMissionXp: 60,
  streakDailyBonusXp: 25,
  gamingDailyLimitMinutes: null,
  gamingWeeklyLimitMinutes: null,
  sidebarCollapsed: false,
  notifiedReminderKeys: [],
};

export function createDefaultProfile(): PlayerProfile {
  const now = new Date().toISOString();
  return {
    id: 'primary',
    username: 'Operator',
    avatarIcon: 'Zap',
    avatarColor: '#10b981',
    bio: 'Building mastery one focused session at a time.',
    dailyGoalMinutes: 120,
    createdAt: now,
    updatedAt: now,
  };
}

export function createDefaultTimerState(settings: AppSettings = DEFAULT_SETTINGS): PersistedTimerState {
  const durationMs = Math.max(1, settings.pomodoroFocusMinutes) * 60 * 1000;
  return {
    id: 'active',
    mode: 'pomodoro',
    phase: 'focus',
    status: 'idle',
    durationMs,
    startedAtMs: null,
    pausedRemainingMs: durationMs,
    elapsedBeforePauseMs: 0,
    pomodoroCycle: 0,
    subjectId: null,
    missionId: null,
    notes: '',
    sessionStartIso: null,
    updatedAtMs: Date.now(),
  };
}

export function generateId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${rand}`;
}

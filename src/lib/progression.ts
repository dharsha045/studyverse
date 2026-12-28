import type {
  AchievementDefinition,
  AchievementUnlock,
  FocusSession,
  MissionCompletion,
  ProgressionSummary,
  Subject,
  SubjectStats,
  XpLedgerEntry,
} from '../types/models';
import { addDays, getStartOfWeek, toLocalDateKey } from './dates';

/**
 * Single source of truth for RPG XP, levels, ranks, streaks, and achievements.
 *
 * Level curve:
 *   XP required to go from level L to L+1 = 100 + (L - 1) * 50
 *   - Lv 1 -> 2: 100 XP
 *   - Lv 2 -> 3: 150 XP
 *   - Lv 3 -> 4: 200 XP
 *   - Lv 4 -> 5: 250 XP
 *   - etc.
 * Smooth, rewarding early progression that scales nicely for long-term use.
 */
export function xpRequiredForNextLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return 100 + (safeLevel - 1) * 50;
}

export function totalXpForLevel(targetLevel: number): number {
  const lvl = Math.max(1, Math.floor(targetLevel));
  let total = 0;
  for (let i = 1; i < lvl; i++) {
    total += xpRequiredForNextLevel(i);
  }
  return total;
}

export interface LevelBreakdown {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
}

export function calculateLevelFromXp(totalXp: number): LevelBreakdown {
  let remaining = Math.max(0, Math.floor(totalXp));
  let level = 1;
  while (remaining >= xpRequiredForNextLevel(level)) {
    remaining -= xpRequiredForNextLevel(level);
    level += 1;
    if (level >= 999) break;
  }
  const nextLevelXp = xpRequiredForNextLevel(level);
  const progressPercent = Math.min(100, Math.round((remaining / nextLevelXp) * 100));
  return {
    level,
    currentLevelXp: remaining,
    nextLevelXp,
    progressPercent,
  };
}

/** Subject level uses a slightly tighter curve so subject progress feels tangible */
export function calculateSubjectLevelFromXp(totalXp: number): LevelBreakdown {
  let remaining = Math.max(0, Math.floor(totalXp));
  let level = 1;
  const req = (l: number) => 60 + (l - 1) * 35;
  while (remaining >= req(level)) {
    remaining -= req(level);
    level += 1;
    if (level >= 999) break;
  }
  const nextLevelXp = req(level);
  return {
    level,
    currentLevelXp: remaining,
    nextLevelXp,
    progressPercent: Math.min(100, Math.round((remaining / nextLevelXp) * 100)),
  };
}

export function getRankTitle(level: number): string {
  if (level >= 50) return 'Grandmaster';
  if (level >= 35) return 'Mythic Scholar';
  if (level >= 25) return 'Ascendant';
  if (level >= 18) return 'Vanguard';
  if (level >= 12) return 'Architect';
  if (level >= 8) return 'Tactician';
  if (level >= 4) return 'Apprentice';
  return 'Initiate';
}

export function calculateFocusXp(durationSeconds: number, xpPerFocusMinute: number): number {
  const minutes = Math.floor(Math.max(0, durationSeconds) / 60);
  if (minutes <= 0) return 0;
  return Math.max(1, Math.round(minutes * Math.max(0, xpPerFocusMinute)));
}

export function computeActiveDates(
  sessions: FocusSession[],
  completions: MissionCompletion[],
): Set<string> {
  const dates = new Set<string>();
  for (const s of sessions) {
    if (s.durationSeconds >= 60 && s.localDate) dates.add(s.localDate);
  }
  for (const c of completions) {
    if (c.localDate) dates.add(c.localDate);
  }
  return dates;
}

export function calculateStreaks(
  activeDates: Set<string>,
  todayKey: string = toLocalDateKey(),
): { currentStreak: number; longestStreak: number } {
  if (activeDates.size === 0) return { currentStreak: 0, longestStreak: 0 };

  // Current streak: counts back from today, or from yesterday if today has no activity yet
  let currentStreak = 0;
  let cursor = activeDates.has(todayKey) ? todayKey : addDays(todayKey, -1);
  while (activeDates.has(cursor)) {
    currentStreak += 1;
    cursor = addDays(cursor, -1);
  }

  // Longest streak across all sorted active dates
  const sorted = Array.from(activeDates).sort();
  let longestStreak = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of sorted) {
    if (prev && addDays(prev, 1) === d) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longestStreak) longestStreak = run;
    prev = d;
  }

  return { currentStreak, longestStreak };
}

export function computeTotalXp(ledger: XpLedgerEntry[]): number {
  return ledger.reduce((sum, entry) => sum + Math.max(0, entry.amount), 0);
}

export function computeProgressionSummary(
  ledger: XpLedgerEntry[],
  sessions: FocusSession[],
  completions: MissionCompletion[],
  todayKey: string = toLocalDateKey(),
): ProgressionSummary {
  const totalXp = computeTotalXp(ledger);
  const breakdown = calculateLevelFromXp(totalXp);
  const activeDates = computeActiveDates(sessions, completions);
  const { currentStreak, longestStreak } = calculateStreaks(activeDates, todayKey);
  return {
    totalXp,
    level: breakdown.level,
    title: getRankTitle(breakdown.level),
    currentLevelXp: breakdown.currentLevelXp,
    nextLevelXp: breakdown.nextLevelXp,
    progressPercent: breakdown.progressPercent,
    currentStreak,
    longestStreak,
    activeDates,
  };
}

export function computeSubjectStats(
  subjects: Subject[],
  sessions: FocusSession[],
  completions: MissionCompletion[],
  ledger: XpLedgerEntry[],
  todayKey: string = toLocalDateKey(),
): SubjectStats[] {
  const weekStart = getStartOfWeek(todayKey);

  return subjects.map((subject) => {
    const subjSessions = sessions.filter((s) => s.subjectId === subject.id);
    const totalSeconds = subjSessions.reduce((sum, s) => sum + s.durationSeconds, 0);
    const weekSeconds = subjSessions
      .filter((s) => s.localDate >= weekStart && s.localDate <= todayKey)
      .reduce((sum, s) => sum + s.durationSeconds, 0);
    const completedMissions = completions.filter((c) => c.subjectId === subject.id).length;
    const xp = ledger
      .filter((e) => e.subjectId === subject.id)
      .reduce((sum, e) => sum + Math.max(0, e.amount), 0);
    const levelInfo = calculateSubjectLevelFromXp(xp);

    return {
      subject,
      totalMinutes: Math.round(totalSeconds / 60),
      weekMinutes: Math.round(weekSeconds / 60),
      sessionCount: subjSessions.length,
      completedMissions,
      xp,
      level: levelInfo.level,
      currentLevelXp: levelInfo.currentLevelXp,
      nextLevelXp: levelInfo.nextLevelXp,
      progressPercent: levelInfo.progressPercent,
    };
  });
}

export const ACHIEVEMENT_DEFINITIONS: AchievementDefinition[] = [
  {
    id: 'first_focus',
    name: 'First Ignition',
    description: 'Complete your first recorded focus session.',
    category: 'focus',
    icon: 'Zap',
    rarity: 'common',
    xpReward: 50,
    target: 1,
  },
  {
    id: 'deep_hour',
    name: 'Deep Diver',
    description: 'Log a single focus session of at least 60 minutes.',
    category: 'focus',
    icon: 'Brain',
    rarity: 'rare',
    xpReward: 100,
    target: 60,
  },
  {
    id: 'study_10h',
    name: 'Time Forged',
    description: 'Accumulate 10 total hours of focused study.',
    category: 'focus',
    icon: 'Compass',
    rarity: 'rare',
    xpReward: 180,
    target: 600,
  },
  {
    id: 'study_50h',
    name: 'Chrono Master',
    description: 'Accumulate 50 total hours of focused study.',
    category: 'focus',
    icon: 'Rocket',
    rarity: 'legendary',
    xpReward: 400,
    target: 3000,
  },
  {
    id: 'sessions_25',
    name: 'Flow Veteran',
    description: 'Complete 25 separate focus sessions.',
    category: 'focus',
    icon: 'Atom',
    rarity: 'epic',
    xpReward: 200,
    target: 25,
  },
  {
    id: 'first_mission',
    name: 'Quest Accepted',
    description: 'Complete your first mission.',
    category: 'missions',
    icon: 'Shield',
    rarity: 'common',
    xpReward: 40,
    target: 1,
  },
  {
    id: 'missions_10',
    name: 'Quest Slayer',
    description: 'Complete 10 missions.',
    category: 'missions',
    icon: 'Code2',
    rarity: 'rare',
    xpReward: 120,
    target: 10,
  },
  {
    id: 'missions_50',
    name: 'Mission Legend',
    description: 'Complete 50 missions.',
    category: 'missions',
    icon: 'Landmark',
    rarity: 'epic',
    xpReward: 300,
    target: 50,
  },
  {
    id: 'streak_3',
    name: 'Momentum Spark',
    description: 'Reach a 3-day consecutive study streak.',
    category: 'streaks',
    icon: 'Zap',
    rarity: 'common',
    xpReward: 60,
    target: 3,
  },
  {
    id: 'streak_7',
    name: 'Weekly Iron',
    description: 'Maintain a 7-day study streak.',
    category: 'streaks',
    icon: 'Shield',
    rarity: 'rare',
    xpReward: 150,
    target: 7,
  },
  {
    id: 'streak_14',
    name: 'Relentless',
    description: 'Maintain a 14-day study streak.',
    category: 'streaks',
    icon: 'Dumbbell',
    rarity: 'epic',
    xpReward: 260,
    target: 14,
  },
  {
    id: 'streak_30',
    name: 'Unbreakable',
    description: 'Maintain a 30-day study streak.',
    category: 'streaks',
    icon: 'Rocket',
    rarity: 'legendary',
    xpReward: 500,
    target: 30,
  },
  {
    id: 'polymath_3',
    name: 'Polymath',
    description: 'Create and track 3 or more subjects.',
    category: 'subjects',
    icon: 'BookOpen',
    rarity: 'common',
    xpReward: 60,
    target: 3,
  },
  {
    id: 'level_5',
    name: 'Rising Operator',
    description: 'Reach Operator Level 5.',
    category: 'levels',
    icon: 'Cpu',
    rarity: 'rare',
    xpReward: 100,
    target: 5,
  },
  {
    id: 'level_10',
    name: 'Vanguard Elite',
    description: 'Reach Operator Level 10.',
    category: 'levels',
    icon: 'Globe',
    rarity: 'epic',
    xpReward: 250,
    target: 10,
  },
  {
    id: 'level_20',
    name: 'Ascended Mind',
    description: 'Reach Operator Level 20.',
    category: 'levels',
    icon: 'Stethoscope',
    rarity: 'legendary',
    xpReward: 450,
    target: 20,
  },
];

export interface AchievementProgress {
  definition: AchievementDefinition;
  current: number;
  percent: number;
  unlocked: boolean;
  unlockedAt: string | null;
}

export function evaluateAchievements(params: {
  sessions: FocusSession[];
  completions: MissionCompletion[];
  subjects: Subject[];
  level: number;
  longestStreak: number;
  unlocked: AchievementUnlock[];
}): AchievementProgress[] {
  const { sessions, completions, subjects, level, longestStreak, unlocked } = params;
  const unlockMap = new Map(unlocked.map((u) => [u.id, u]));

  const totalMinutes = Math.floor(sessions.reduce((s, x) => s + x.durationSeconds, 0) / 60);
  const maxSessionMinutes = sessions.reduce((m, x) => Math.max(m, Math.floor(x.durationSeconds / 60)), 0);

  const metricById: Record<string, number> = {
    first_focus: sessions.length,
    deep_hour: maxSessionMinutes,
    study_10h: totalMinutes,
    study_50h: totalMinutes,
    sessions_25: sessions.length,
    first_mission: completions.length,
    missions_10: completions.length,
    missions_50: completions.length,
    streak_3: longestStreak,
    streak_7: longestStreak,
    streak_14: longestStreak,
    streak_30: longestStreak,
    polymath_3: subjects.length,
    level_5: level,
    level_10: level,
    level_20: level,
  };

  return ACHIEVEMENT_DEFINITIONS.map((def) => {
    const raw = metricById[def.id] ?? 0;
    const record = unlockMap.get(def.id);
    const isUnlocked = Boolean(record) || raw >= def.target;
    const current = Math.min(def.target, Math.max(0, raw));
    return {
      definition: def,
      current,
      percent: isUnlocked ? 100 : Math.min(100, Math.round((current / def.target) * 100)),
      unlocked: isUnlocked,
      unlockedAt: record?.unlockedAt ?? null,
    };
  });
}

export function findNewlyEarnedAchievements(params: {
  sessions: FocusSession[];
  completions: MissionCompletion[];
  subjects: Subject[];
  level: number;
  longestStreak: number;
  alreadyUnlockedIds: Set<string>;
}): AchievementDefinition[] {
  const results = evaluateAchievements({
    ...params,
    unlocked: [],
  });
  return results
    .filter((r) => r.unlocked && !params.alreadyUnlockedIds.has(r.definition.id))
    .map((r) => r.definition);
}

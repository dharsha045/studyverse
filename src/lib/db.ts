import { type DBSchema, type IDBPDatabase, openDB } from 'idb';
import {
  type AchievementUnlock,
  type AppSettings,
  type BackupPayloadV1,
  type CalendarEvent,
  type FocusSession,
  type GamingSession,
  type Mission,
  type MissionCompletion,
  type PersistedTimerState,
  type PlayerProfile,
  type Subject,
  type XpLedgerEntry,
  createDefaultProfile,
  createDefaultTimerState,
} from '../types/models';
import { toLocalDateKey } from './dates';
import { calculateLevelFromXp, computeTotalXp, findNewlyEarnedAchievements } from './progression';
import { getCycleKeyForDate, getNextDueDate } from './recurrence';

export const DB_NAME = 'studyverse_db';
export const DB_VERSION = 1;

export interface StudyverseDBSchema extends DBSchema {
  profile: {
    key: 'primary';
    value: PlayerProfile;
  };
  subjects: {
    key: string;
    value: Subject;
  };
  missions: {
    key: string;
    value: Mission;
    indexes: { 'by-subject': string; 'by-dueDate': string };
  };
  missionCompletions: {
    key: string;
    value: MissionCompletion;
    indexes: { 'by-mission': string; 'by-date': string };
  };
  focusSessions: {
    key: string;
    value: FocusSession;
    indexes: { 'by-subject': string; 'by-date': string };
  };
  calendarEvents: {
    key: string;
    value: CalendarEvent;
    indexes: { 'by-date': string };
  };
  gamingSessions: {
    key: string;
    value: GamingSession;
    indexes: { 'by-date': string };
  };
  xpLedger: {
    key: string;
    value: XpLedgerEntry;
    indexes: { 'by-date': string; 'by-source': string; 'by-subject': string };
  };
  achievements: {
    key: string;
    value: AchievementUnlock;
  };
  timerState: {
    key: 'active';
    value: PersistedTimerState;
  };
}

let dbPromise: Promise<IDBPDatabase<StudyverseDBSchema>> | null = null;

export function getDb(): Promise<IDBPDatabase<StudyverseDBSchema>> {
  if (!dbPromise) {
    dbPromise = openDB<StudyverseDBSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('profile')) {
          db.createObjectStore('profile', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('subjects')) {
          db.createObjectStore('subjects', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('missions')) {
          const s = db.createObjectStore('missions', { keyPath: 'id' });
          s.createIndex('by-subject', 'subjectId');
          s.createIndex('by-dueDate', 'dueDate');
        }
        if (!db.objectStoreNames.contains('missionCompletions')) {
          const s = db.createObjectStore('missionCompletions', { keyPath: 'id' });
          s.createIndex('by-mission', 'missionId');
          s.createIndex('by-date', 'localDate');
        }
        if (!db.objectStoreNames.contains('focusSessions')) {
          const s = db.createObjectStore('focusSessions', { keyPath: 'id' });
          s.createIndex('by-subject', 'subjectId');
          s.createIndex('by-date', 'localDate');
        }
        if (!db.objectStoreNames.contains('calendarEvents')) {
          const s = db.createObjectStore('calendarEvents', { keyPath: 'id' });
          s.createIndex('by-date', 'date');
        }
        if (!db.objectStoreNames.contains('gamingSessions')) {
          const s = db.createObjectStore('gamingSessions', { keyPath: 'id' });
          s.createIndex('by-date', 'date');
        }
        if (!db.objectStoreNames.contains('xpLedger')) {
          const s = db.createObjectStore('xpLedger', { keyPath: 'id' });
          s.createIndex('by-date', 'localDate');
          s.createIndex('by-source', 'sourceType');
          s.createIndex('by-subject', 'subjectId');
        }
        if (!db.objectStoreNames.contains('achievements')) {
          db.createObjectStore('achievements', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('timerState')) {
          db.createObjectStore('timerState', { keyPath: 'id' });
        }
      },
    });
  }
  return dbPromise;
}

/** Reset cached promise (useful for tests or recovery after close). */
export async function closeDbConnection(): Promise<void> {
  if (dbPromise) {
    const db = await dbPromise;
    db.close();
    dbPromise = null;
  }
}

export interface DatabaseSnapshot {
  profile: PlayerProfile;
  subjects: Subject[];
  missions: Mission[];
  missionCompletions: MissionCompletion[];
  focusSessions: FocusSession[];
  calendarEvents: CalendarEvent[];
  gamingSessions: GamingSession[];
  xpLedger: XpLedgerEntry[];
  achievements: AchievementUnlock[];
  timerState: PersistedTimerState;
}

export async function loadAllData(settings?: AppSettings): Promise<DatabaseSnapshot> {
  const db = await getDb();
  const [
    existingProfile,
    subjects,
    missions,
    missionCompletions,
    focusSessions,
    calendarEvents,
    gamingSessions,
    xpLedger,
    achievements,
    existingTimer,
  ] = await Promise.all([
    db.get('profile', 'primary'),
    db.getAll('subjects'),
    db.getAll('missions'),
    db.getAll('missionCompletions'),
    db.getAll('focusSessions'),
    db.getAll('calendarEvents'),
    db.getAll('gamingSessions'),
    db.getAll('xpLedger'),
    db.getAll('achievements'),
    db.get('timerState', 'active'),
  ]);

  let profile = existingProfile;
  if (!profile) {
    profile = createDefaultProfile();
    await db.put('profile', profile);
  }

  let timerState = existingTimer;
  if (!timerState) {
    timerState = createDefaultTimerState(settings);
    await db.put('timerState', timerState);
  }

  // Sort collections deterministically
  subjects.sort((a, b) => a.name.localeCompare(b.name));
  missions.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  missionCompletions.sort((a, b) => b.completedAt.localeCompare(a.completedAt));
  focusSessions.sort((a, b) => b.endedAt.localeCompare(a.endedAt));
  calendarEvents.sort((a, b) => a.date.localeCompare(b.date) || (a.startTime ?? '').localeCompare(b.startTime ?? ''));
  gamingSessions.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  xpLedger.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return {
    profile,
    subjects,
    missions,
    missionCompletions,
    focusSessions,
    calendarEvents,
    gamingSessions,
    xpLedger,
    achievements,
    timerState,
  };
}

// ---------- Profile ----------
export async function saveProfile(profile: PlayerProfile): Promise<void> {
  const db = await getDb();
  await db.put('profile', profile);
}

// ---------- Subjects ----------
export async function putSubject(subject: Subject): Promise<void> {
  const db = await getDb();
  await db.put('subjects', subject);
}

/** Deleting a subject keeps historical sessions/missions intact by unlinking subjectId to null */
export async function deleteSubjectCascade(subjectId: string): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(
    ['subjects', 'missions', 'focusSessions', 'calendarEvents', 'xpLedger'],
    'readwrite',
  );
  await tx.objectStore('subjects').delete(subjectId);

  const missions = await tx.objectStore('missions').index('by-subject').getAll(subjectId);
  for (const m of missions) {
    await tx.objectStore('missions').put({ ...m, subjectId: null });
  }
  const sessions = await tx.objectStore('focusSessions').index('by-subject').getAll(subjectId);
  for (const s of sessions) {
    await tx.objectStore('focusSessions').put({ ...s, subjectId: null });
  }
  const events = await tx.objectStore('calendarEvents').getAll();
  for (const e of events) {
    if (e.subjectId === subjectId) {
      await tx.objectStore('calendarEvents').put({ ...e, subjectId: null });
    }
  }
  const ledger = await tx.objectStore('xpLedger').index('by-subject').getAll(subjectId);
  for (const l of ledger) {
    await tx.objectStore('xpLedger').put({ ...l, subjectId: null });
  }
  await tx.done;
}

// ---------- Missions & atomic completion (duplicate reward protection) ----------
export async function putMission(mission: Mission): Promise<void> {
  const db = await getDb();
  await db.put('missions', mission);
}

export async function deleteMission(missionId: string): Promise<void> {
  const db = await getDb();
  await db.delete('missions', missionId);
}

export interface CompleteMissionResult {
  completed: boolean;
  alreadyRewarded: boolean;
  completion?: MissionCompletion;
  xpAwarded: number;
  streakBonusAwarded: number;
  updatedMission?: Mission;
}

export async function completeMissionAtomic(
  missionId: string,
  streakDailyBonusXp = 0,
  todayKey: string = toLocalDateKey(),
): Promise<CompleteMissionResult> {
  const db = await getDb();
  const tx = db.transaction(['missions', 'missionCompletions', 'xpLedger'], 'readwrite');
  const mission = await tx.objectStore('missions').get(missionId);
  if (!mission) {
    await tx.done;
    return { completed: false, alreadyRewarded: false, xpAwarded: 0, streakBonusAwarded: 0 };
  }

  const cycleKey = getCycleKeyForDate(mission.recurrence, todayKey, mission.recurrenceIntervalDays);
  const completionId = `${mission.id}:${cycleKey}`;
  const xpId = `mission:${completionId}`;

  // STRICT DUPLICATE CHECK inside the atomic transaction
  const existingCompletion = await tx.objectStore('missionCompletions').get(completionId);
  const existingXp = await tx.objectStore('xpLedger').get(xpId);
  if (existingCompletion || existingXp || (mission.recurrence === 'none' && mission.completedCycleKey !== null)) {
    await tx.done;
    return { completed: false, alreadyRewarded: true, xpAwarded: 0, streakBonusAwarded: 0 };
  }

  const nowIso = new Date().toISOString();
  const xpAmount = Math.max(0, Math.round(mission.xpReward));

  const completion: MissionCompletion = {
    id: completionId,
    missionId: mission.id,
    missionTitle: mission.title,
    missionType: mission.type,
    priority: mission.priority,
    subjectId: mission.subjectId,
    cycleKey,
    xpAwarded: xpAmount,
    completedAt: nowIso,
    localDate: todayKey,
  };

  await tx.objectStore('missionCompletions').add(completion);

  if (xpAmount > 0) {
    await tx.objectStore('xpLedger').add({
      id: xpId,
      sourceType: 'mission',
      sourceId: completionId,
      subjectId: mission.subjectId,
      amount: xpAmount,
      label: `Mission: ${mission.title}`,
      localDate: todayKey,
      createdAt: nowIso,
    });
  }

  // Daily first-activity streak bonus (deduplicated per date!)
  let streakBonusAwarded = 0;
  if (streakDailyBonusXp > 0) {
    const streakXpId = `streak:${todayKey}`;
    const existingStreak = await tx.objectStore('xpLedger').get(streakXpId);
    if (!existingStreak) {
      streakBonusAwarded = Math.round(streakDailyBonusXp);
      await tx.objectStore('xpLedger').add({
        id: streakXpId,
        sourceType: 'streak',
        sourceId: todayKey,
        subjectId: null,
        amount: streakBonusAwarded,
        label: `Daily Activity Bonus (${todayKey})`,
        localDate: todayKey,
        createdAt: nowIso,
      });
    }
  }

  const updatedMission: Mission =
    mission.recurrence === 'none'
      ? {
          ...mission,
          currentCycleKey: cycleKey,
          completedCycleKey: cycleKey,
          updatedAt: nowIso,
        }
      : {
          ...mission,
          currentCycleKey: cycleKey,
          completedCycleKey: cycleKey,
          dueDate: getNextDueDate(mission.dueDate, mission.recurrence, mission.recurrenceIntervalDays, todayKey),
          updatedAt: nowIso,
        };

  await tx.objectStore('missions').put(updatedMission);
  await tx.done;

  return {
    completed: true,
    alreadyRewarded: false,
    completion,
    xpAwarded: xpAmount,
    streakBonusAwarded,
    updatedMission,
  };
}

export async function undoMissionCompletionAtomic(
  missionId: string,
  cycleKey: string,
): Promise<boolean> {
  const db = await getDb();
  const tx = db.transaction(['missions', 'missionCompletions', 'xpLedger'], 'readwrite');
  const completionId = `${missionId}:${cycleKey}`;
  const xpId = `mission:${completionId}`;

  const existing = await tx.objectStore('missionCompletions').get(completionId);
  if (!existing) {
    await tx.done;
    return false;
  }

  await tx.objectStore('missionCompletions').delete(completionId);
  await tx.objectStore('xpLedger').delete(xpId);

  const mission = await tx.objectStore('missions').get(missionId);
  if (mission && mission.completedCycleKey === cycleKey) {
    await tx.objectStore('missions').put({
      ...mission,
      completedCycleKey: null,
      updatedAt: new Date().toISOString(),
    });
  }

  await tx.done;
  return true;
}

// ---------- Focus sessions ----------
export async function recordFocusSessionAtomic(
  session: FocusSession,
  streakDailyBonusXp = 0,
): Promise<{ streakBonusAwarded: number }> {
  const db = await getDb();
  const tx = db.transaction(['focusSessions', 'xpLedger'], 'readwrite');

  await tx.objectStore('focusSessions').put(session);

  if (session.xpAwarded > 0) {
    const xpId = `session:${session.id}`;
    const existing = await tx.objectStore('xpLedger').get(xpId);
    if (!existing) {
      await tx.objectStore('xpLedger').add({
        id: xpId,
        sourceType: 'session',
        sourceId: session.id,
        subjectId: session.subjectId,
        amount: Math.round(session.xpAwarded),
        label: `Focus: ${Math.round(session.durationSeconds / 60)}m`,
        localDate: session.localDate,
        createdAt: session.endedAt,
      });
    }
  }

  let streakBonusAwarded = 0;
  if (streakDailyBonusXp > 0 && session.durationSeconds >= 60) {
    const streakXpId = `streak:${session.localDate}`;
    const existingStreak = await tx.objectStore('xpLedger').get(streakXpId);
    if (!existingStreak) {
      streakBonusAwarded = Math.round(streakDailyBonusXp);
      await tx.objectStore('xpLedger').add({
        id: streakXpId,
        sourceType: 'streak',
        sourceId: session.localDate,
        subjectId: null,
        amount: streakBonusAwarded,
        label: `Daily Activity Bonus (${session.localDate})`,
        localDate: session.localDate,
        createdAt: session.endedAt,
      });
    }
  }

  await tx.done;
  return { streakBonusAwarded };
}

export async function deleteFocusSessionAtomic(sessionId: string): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(['focusSessions', 'xpLedger'], 'readwrite');
  await tx.objectStore('focusSessions').delete(sessionId);
  await tx.objectStore('xpLedger').delete(`session:${sessionId}`);
  await tx.done;
}

// ---------- Calendar Events ----------
export async function putCalendarEvent(event: CalendarEvent): Promise<void> {
  const db = await getDb();
  await db.put('calendarEvents', event);
}

export async function deleteCalendarEvent(eventId: string): Promise<void> {
  const db = await getDb();
  await db.delete('calendarEvents', eventId);
}

// ---------- Gaming Sessions ----------
export async function putGamingSession(session: GamingSession): Promise<void> {
  const db = await getDb();
  await db.put('gamingSessions', session);
}

export async function deleteGamingSession(sessionId: string): Promise<void> {
  const db = await getDb();
  await db.delete('gamingSessions', sessionId);
}

// ---------- Timer State ----------
export async function saveTimerState(state: PersistedTimerState): Promise<void> {
  const db = await getDb();
  await db.put('timerState', state);
}

// ---------- Achievements ----------
export async function syncAchievements(longestStreak: number): Promise<AchievementUnlock[]> {
  const db = await getDb();
  const tx = db.transaction(
    ['focusSessions', 'missionCompletions', 'subjects', 'xpLedger', 'achievements'],
    'readwrite',
  );
  const [sessions, completions, subjects, ledger, existing] = await Promise.all([
    tx.objectStore('focusSessions').getAll(),
    tx.objectStore('missionCompletions').getAll(),
    tx.objectStore('subjects').getAll(),
    tx.objectStore('xpLedger').getAll(),
    tx.objectStore('achievements').getAll(),
  ]);

  const totalXp = computeTotalXp(ledger);
  const level = calculateLevelFromXp(totalXp).level;
  const unlockedIds = new Set(existing.map((a) => a.id));

  const newlyEarned = findNewlyEarnedAchievements({
    sessions,
    completions,
    subjects,
    level,
    longestStreak,
    alreadyUnlockedIds: unlockedIds,
  });

  const added: AchievementUnlock[] = [];
  const nowIso = new Date().toISOString();
  const todayKey = toLocalDateKey();

  for (const def of newlyEarned) {
    const unlock: AchievementUnlock = {
      id: def.id,
      unlockedAt: nowIso,
      xpAwarded: def.xpReward,
    };
    await tx.objectStore('achievements').put(unlock);
    const xpId = `achievement:${def.id}`;
    const existingXp = await tx.objectStore('xpLedger').get(xpId);
    if (!existingXp && def.xpReward > 0) {
      await tx.objectStore('xpLedger').add({
        id: xpId,
        sourceType: 'achievement',
        sourceId: def.id,
        subjectId: null,
        amount: def.xpReward,
        label: `Achievement: ${def.name}`,
        localDate: todayKey,
        createdAt: nowIso,
      });
    }
    added.push(unlock);
  }

  await tx.done;
  return added;
}

// ---------- Export / Import / Reset ----------
export async function exportBackupPayload(settings?: AppSettings): Promise<BackupPayloadV1> {
  const snap = await loadAllData(settings);
  return {
    schemaVersion: 1,
    app: 'studyverse',
    exportedAt: new Date().toISOString(),
    profile: snap.profile,
    subjects: snap.subjects,
    missions: snap.missions,
    missionCompletions: snap.missionCompletions,
    focusSessions: snap.focusSessions,
    calendarEvents: snap.calendarEvents,
    gamingSessions: snap.gamingSessions,
    xpLedger: snap.xpLedger,
    achievements: snap.achievements,
    settings,
  };
}

export async function importBackupPayload(
  payload: BackupPayloadV1,
  mode: 'replace' | 'merge',
): Promise<void> {
  const db = await getDb();
  const stores = [
    'profile',
    'subjects',
    'missions',
    'missionCompletions',
    'focusSessions',
    'calendarEvents',
    'gamingSessions',
    'xpLedger',
    'achievements',
  ] as const;

  const tx = db.transaction(stores, 'readwrite');

  if (mode === 'replace') {
    for (const storeName of stores) {
      await tx.objectStore(storeName).clear();
    }
  }

  if (mode === 'replace') {
    await tx.objectStore('profile').put(payload.profile);
  } else {
    const existingProfile = await tx.objectStore('profile').get('primary');
    if (!existingProfile) {
      await tx.objectStore('profile').put(payload.profile);
    }
  }

  for (const s of payload.subjects) await tx.objectStore('subjects').put(s);
  for (const m of payload.missions) await tx.objectStore('missions').put(m);
  for (const c of payload.missionCompletions) await tx.objectStore('missionCompletions').put(c);
  for (const f of payload.focusSessions) await tx.objectStore('focusSessions').put(f);
  for (const e of payload.calendarEvents) await tx.objectStore('calendarEvents').put(e);
  for (const g of payload.gamingSessions) await tx.objectStore('gamingSessions').put(g);
  for (const x of payload.xpLedger) await tx.objectStore('xpLedger').put(x);
  for (const a of payload.achievements) await tx.objectStore('achievements').put(a);

  await tx.done;
}

export async function resetAllDatabaseData(settings?: AppSettings): Promise<void> {
  const db = await getDb();
  const stores = [
    'profile',
    'subjects',
    'missions',
    'missionCompletions',
    'focusSessions',
    'calendarEvents',
    'gamingSessions',
    'xpLedger',
    'achievements',
    'timerState',
  ] as const;

  const tx = db.transaction(stores, 'readwrite');
  for (const storeName of stores) {
    await tx.objectStore(storeName).clear();
  }
  await tx.objectStore('profile').put(createDefaultProfile());
  await tx.objectStore('timerState').put(createDefaultTimerState(settings));
  await tx.done;
}

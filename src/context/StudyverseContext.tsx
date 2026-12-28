import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { LevelUpOverlay } from '../components/ui/LevelUpOverlay';
import { ToastContainer, type ToastMessage } from '../components/ui/ToastContainer';
import { calculateStudyTotals } from '../lib/analytics';
import { triggerJsonDownload } from '../lib/backup';
import { combineDateAndTime, toLocalDateKey } from '../lib/dates';
import {
  completeMissionAtomic,
  deleteCalendarEvent,
  deleteFocusSessionAtomic,
  deleteGamingSession,
  deleteMission,
  deleteSubjectCascade,
  exportBackupPayload,
  importBackupPayload,
  loadAllData,
  putCalendarEvent,
  putGamingSession,
  putMission,
  putSubject,
  recordFocusSessionAtomic,
  resetAllDatabaseData,
  saveProfile,
  saveTimerState,
  syncAchievements,
  undoMissionCompletionAtomic,
} from '../lib/db';
import { showBrowserNotification } from '../lib/notifications';
import {
  ACHIEVEMENT_DEFINITIONS,
  type AchievementProgress,
  calculateFocusXp,
  calculateLevelFromXp,
  computeProgressionSummary,
  computeSubjectStats,
  computeTotalXp,
  evaluateAchievements,
} from '../lib/progression';
import { getCycleKeyForDate, refreshRecurringMissionCycle } from '../lib/recurrence';
import { applyThemeToDocument, loadSettings, saveSettings } from '../lib/settings';
import { playSound } from '../lib/sound';
import {
  computeTimerDisplay,
  getNextPomodoroPhase,
  getPhaseDurationMs,
  pauseTimerState,
  resetTimerState,
  startTimerState,
  switchPhaseState,
} from '../lib/timer';
import {
  type AchievementUnlock,
  type AppSettings,
  type BackupPayloadV1,
  type CalendarEvent,
  type FocusSession,
  type GamingSession,
  type Mission,
  type MissionCompletion,
  type NavRoute,
  type PersistedTimerState,
  type PlayerProfile,
  type PomodoroPhase,
  type ProgressionSummary,
  type Subject,
  type SubjectStats,
  type TimerMode,
  type XpLedgerEntry,
  createDefaultProfile,
  createDefaultTimerState,
  generateId,
} from '../types/models';

export interface StudyverseContextValue {
  ready: boolean;
  loadError: string | null;
  route: NavRoute;
  setRoute: (route: NavRoute) => void;
  todayKey: string;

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
  timerDisplay: { remainingMs: number; elapsedMs: number; progress: number };
  settings: AppSettings;

  progression: ProgressionSummary;
  subjectStats: SubjectStats[];
  studyTotals: ReturnType<typeof calculateStudyTotals>;
  achievementProgress: AchievementProgress[];

  canInstallPwa: boolean;
  installPwa: () => Promise<void>;

  notify: (title: string, description?: string, variant?: ToastMessage['variant']) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  updateProfile: (patch: Partial<Omit<PlayerProfile, 'id' | 'createdAt'>>) => Promise<void>;

  // Subjects CRUD
  saveSubject: (data: Omit<Subject, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<Subject>;
  removeSubject: (id: string) => Promise<void>;

  // Missions CRUD + completion
  saveMission: (
    data: Omit<Mission, 'id' | 'createdAt' | 'updatedAt' | 'currentCycleKey' | 'completedCycleKey' | 'archived'> & {
      id?: string;
      archived?: boolean;
    },
  ) => Promise<Mission>;
  removeMission: (id: string) => Promise<void>;
  completeMission: (id: string) => Promise<boolean>;
  undoMissionCompletion: (missionId: string, cycleKey: string) => Promise<void>;

  // Focus timer controls
  timerStart: () => Promise<void>;
  timerPause: () => Promise<void>;
  timerReset: () => Promise<void>;
  timerSetMode: (mode: TimerMode) => Promise<void>;
  timerSetPhase: (phase: PomodoroPhase) => Promise<void>;
  timerUpdateMeta: (patch: Partial<Pick<PersistedTimerState, 'subjectId' | 'missionId' | 'notes'>>) => Promise<void>;
  timerFinishAndSave: () => Promise<boolean>;
  timerSkipPhase: () => Promise<void>;
  removeFocusSession: (id: string) => Promise<void>;
  startFocusForSubject: (subjectId: string | null, missionId?: string | null) => void;

  // Calendar events CRUD
  saveCalendarEvent: (
    data: Omit<CalendarEvent, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
  ) => Promise<CalendarEvent>;
  removeCalendarEvent: (id: string) => Promise<void>;

  // Gaming tracker CRUD
  saveGamingSession: (
    data: Omit<GamingSession, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
  ) => Promise<GamingSession>;
  removeGamingSession: (id: string) => Promise<void>;

  // Data management
  exportBackup: () => Promise<void>;
  importBackup: (payload: BackupPayloadV1, mode: 'replace' | 'merge', applySettings?: boolean) => Promise<void>;
  resetAllData: (keepSettings: boolean) => Promise<void>;
  reloadFromDb: () => Promise<void>;
}

const StudyverseContext = createContext<StudyverseContextValue | null>(null);

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const VALID_ROUTES: NavRoute[] = [
  'dashboard',
  'focus',
  'missions',
  'subjects',
  'calendar',
  'analytics',
  'progression',
  'gaming',
  'settings',
];

function readInitialRoute(): NavRoute {
  if (typeof window === 'undefined') return 'dashboard';
  const hash = window.location.hash.replace(/^#\/?/, '').trim() as NavRoute;
  return VALID_ROUTES.includes(hash) ? hash : 'dashboard';
}

export const StudyverseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [route, setRouteState] = useState<NavRoute>(readInitialRoute);
  const [todayKey, setTodayKey] = useState<string>(() => toLocalDateKey());

  const [profile, setProfile] = useState<PlayerProfile>(() => createDefaultProfile());
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [missions, setMissions] = useState<Mission[]>([]);
  const [missionCompletions, setMissionCompletions] = useState<MissionCompletion[]>([]);
  const [focusSessions, setFocusSessions] = useState<FocusSession[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  const [gamingSessions, setGamingSessions] = useState<GamingSession[]>([]);
  const [xpLedger, setXpLedger] = useState<XpLedgerEntry[]>([]);
  const [achievements, setAchievements] = useState<AchievementUnlock[]>([]);
  const [timerState, setTimerState] = useState<PersistedTimerState>(() => createDefaultTimerState(settings));
  const [timerNowMs, setTimerNowMs] = useState<number>(() => Date.now());

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [levelUpQueue, setLevelUpQueue] = useState<number[]>([]);
  const [deferredInstall, setDeferredInstall] = useState<BeforeInstallPromptEvent | null>(null);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const timerStateRef = useRef(timerState);
  timerStateRef.current = timerState;
  const prevLevelRef = useRef<number | null>(null);
  const completingTimerRef = useRef(false);
  const dailyGoalNotifiedRef = useRef<string | null>(null);

  // Apply theme CSS variables whenever settings change
  useEffect(() => {
    applyThemeToDocument(settings);
    saveSettings(settings);
  }, [settings]);

  // Listen to PWA install prompt
  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredInstall(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setDeferredInstall(null);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  // Hash route sync
  const setRoute = useCallback((next: NavRoute) => {
    setRouteState(next);
    if (typeof window !== 'undefined') {
      const target = `#/${next}`;
      if (window.location.hash !== target) {
        window.history.replaceState(null, '', target);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setRouteState(readInitialRoute());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Keep todayKey fresh past midnight
  useEffect(() => {
    const interval = window.setInterval(() => {
      const k = toLocalDateKey();
      setTodayKey((prev) => (prev === k ? prev : k));
    }, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  const notify = useCallback(
    (title: string, description?: string, variant: ToastMessage['variant'] = 'info') => {
      const id = generateId('toast');
      setToasts((prev) => [...prev.slice(-3), { id, title, description, variant }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    [],
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const reloadFromDb = useCallback(async (checkLevelChange = true) => {
    const snap = await loadAllData(settingsRef.current);
    const currentKey = toLocalDateKey();

    // Refresh any recurring missions that entered a new cycle
    const refreshedMissions: Mission[] = [];
    for (const m of snap.missions) {
      const refreshed = refreshRecurringMissionCycle(m, currentKey);
      if (refreshed !== m) {
        await putMission(refreshed);
      }
      refreshedMissions.push(refreshed);
    }

    const totalXp = computeTotalXp(snap.xpLedger);
    const nextLevel = calculateLevelFromXp(totalXp).level;
    if (checkLevelChange && prevLevelRef.current !== null && nextLevel > prevLevelRef.current) {
      setLevelUpQueue((q) => [...q, nextLevel]);
      playSound('levelUp', settingsRef.current.soundEnabled, settingsRef.current.soundVolume);
      if (settingsRef.current.notificationsEnabled && settingsRef.current.notifyLevelUp) {
        showBrowserNotification('Level Up!', `You reached Level ${nextLevel} in STUDYVERSE.`, 'studyverse-level-up');
      }
    }
    prevLevelRef.current = nextLevel;

    setProfile(snap.profile);
    setSubjects(snap.subjects);
    setMissions(refreshedMissions);
    setMissionCompletions(snap.missionCompletions);
    setFocusSessions(snap.focusSessions);
    setCalendarEvents(snap.calendarEvents);
    setGamingSessions(snap.gamingSessions);
    setXpLedger(snap.xpLedger);
    setAchievements(snap.achievements);
    setTimerState(snap.timerState);
    timerStateRef.current = snap.timerState;
    setTimerNowMs(Date.now());
  }, []);

  // Helper to evaluate and award new achievements after any state-changing action
  const checkAndAwardAchievements = useCallback(async () => {
    const snap = await loadAllData(settingsRef.current);
    const prog = computeProgressionSummary(snap.xpLedger, snap.focusSessions, snap.missionCompletions);
    const added = await syncAchievements(prog.longestStreak);
    if (added.length > 0) {
      for (const a of added) {
        const def = ACHIEVEMENT_DEFINITIONS.find((d) => d.id === a.id);
        if (def) {
          notify(`Badge Unlocked: ${def.name}`, `+${def.xpReward} XP • ${def.description}`, 'xp');
        }
      }
      playSound('achievement', settingsRef.current.soundEnabled, settingsRef.current.soundVolume);
    }
    await reloadFromDb(true);
  }, [notify, reloadFromDb]);

  // Initial load
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await reloadFromDb(false);
        if (active) setReady(true);
      } catch (err) {
        console.error('Failed to initialize Studyverse DB:', err);
        if (active) {
          setLoadError(
            err instanceof Error
              ? err.message
              : 'Unable to open local IndexedDB storage. Please check browser privacy settings.',
          );
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [reloadFromDb]);

  // Handle completing an active pomodoro phase cleanly (including expired after restart!)
  const finalizePomodoroPhase = useCallback(
    async (state: PersistedTimerState, endedAtMs: number) => {
      if (completingTimerRef.current) return;
      completingTimerRef.current = true;
      try {
        const s = settingsRef.current;
        const wasFocus = state.phase === 'focus';
        const { nextPhase, nextCycleCount } = getNextPomodoroPhase(
          state.phase,
          state.pomodoroCycle,
          s.pomodoroRoundsBeforeLongBreak,
        );

        let sessionXp = 0;
        if (wasFocus) {
          const focusedSec = Math.max(60, Math.round(state.durationMs / 1000));
          sessionXp = calculateFocusXp(focusedSec, s.xpPerFocusMinute);
          const startedIso = state.sessionStartIso ?? new Date(endedAtMs - focusedSec * 1000).toISOString();
          const endedIso = new Date(endedAtMs).toISOString();
          const session: FocusSession = {
            id: generateId('sess'),
            mode: 'pomodoro',
            phase: 'focus',
            subjectId: state.subjectId,
            missionId: state.missionId,
            durationSeconds: focusedSec,
            plannedSeconds: focusedSec,
            xpAwarded: sessionXp,
            notes: state.notes.trim(),
            startedAt: startedIso,
            endedAt: endedIso,
            localDate: toLocalDateKey(new Date(endedAtMs)),
          };
          const { streakBonusAwarded } = await recordFocusSessionAtomic(session, s.streakDailyBonusXp);
          notify(
            'Focus Session Complete!',
            `+${sessionXp}${streakBonusAwarded ? ` (+${streakBonusAwarded} streak bonus)` : ''} XP logged`,
            'xp',
          );
          if (s.notificationsEnabled && s.notifyTimerComplete) {
            showBrowserNotification(
              'Focus Session Complete',
              `Great work! Logged ${Math.round(focusedSec / 60)}m (+${sessionXp} XP).`,
              'studyverse-timer',
            );
          }
        } else {
          notify('Break Complete', 'Ready to jump back into focus mode.', 'info');
          if (s.notificationsEnabled && s.notifyTimerComplete) {
            showBrowserNotification('Break Complete', 'Your break is over. Start your next focus session!', 'studyverse-timer');
          }
        }

        playSound('timerDone', s.soundEnabled, s.soundVolume);

        const autoStart = wasFocus ? s.autoStartBreaks : s.autoStartFocus;
        const nextState = switchPhaseState(state, nextPhase, s, nextCycleCount, autoStart, Date.now());
        await saveTimerState(nextState);
        timerStateRef.current = nextState;
        setTimerState(nextState);
        setTimerNowMs(Date.now());

        if (wasFocus) {
          await checkAndAwardAchievements();
        }
      } finally {
        completingTimerRef.current = false;
      }
    },
    [checkAndAwardAchievements, notify],
  );

  // Live timer ticker + restart recovery detection
  useEffect(() => {
    if (!ready) return;
    const tick = () => {
      const now = Date.now();
      setTimerNowMs(now);
      const cur = timerStateRef.current;
      if (cur.mode === 'pomodoro' && cur.status === 'running') {
        const display = computeTimerDisplay(cur, now);
        if (display.expired) {
          const exactEndMs = (cur.startedAtMs ?? now) + cur.pausedRemainingMs;
          void finalizePomodoroPhase(cur, Math.min(now, exactEndMs));
        }
      }
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [ready, finalizePomodoroPhase]);

  // Derived analytics & progression
  const progression = useMemo(
    () => computeProgressionSummary(xpLedger, focusSessions, missionCompletions, todayKey),
    [xpLedger, focusSessions, missionCompletions, todayKey],
  );

  const subjectStats = useMemo(
    () => computeSubjectStats(subjects, focusSessions, missionCompletions, xpLedger, todayKey),
    [subjects, focusSessions, missionCompletions, xpLedger, todayKey],
  );

  const studyTotals = useMemo(
    () => calculateStudyTotals(focusSessions, todayKey),
    [focusSessions, todayKey],
  );

  const achievementProgress = useMemo(
    () =>
      evaluateAchievements({
        sessions: focusSessions,
        completions: missionCompletions,
        subjects,
        level: progression.level,
        longestStreak: progression.longestStreak,
        unlocked: achievements,
      }),
    [focusSessions, missionCompletions, subjects, progression.level, progression.longestStreak, achievements],
  );

  // Daily goal notification check (fires once per day)
  useEffect(() => {
    if (!ready) return;
    if (
      settings.notifyDailyGoal &&
      profile.dailyGoalMinutes > 0 &&
      studyTotals.todayMinutes >= profile.dailyGoalMinutes &&
      dailyGoalNotifiedRef.current !== todayKey
    ) {
      dailyGoalNotifiedRef.current = todayKey;
      if (settings.notificationsEnabled) {
        showBrowserNotification(
          'Daily Study Goal Hit!',
          `You completed ${studyTotals.todayMinutes}m today (goal: ${profile.dailyGoalMinutes}m).`,
          `studyverse-goal-${todayKey}`,
        );
      }
    }
  }, [ready, studyTotals.todayMinutes, profile.dailyGoalMinutes, settings.notifyDailyGoal, settings.notificationsEnabled, todayKey]);

  // Periodic reminder checker for Calendar Events & Mission deadlines
  useEffect(() => {
    if (!ready || !settings.notifyReminders) return;
    const check = () => {
      const nowMs = Date.now();
      const s = settingsRef.current;
      const notified = new Set(s.notifiedReminderKeys);
      const newlyNotified: string[] = [];

      for (const ev of calendarEvents) {
        if (ev.reminderMinutesBefore === null || !ev.startTime) continue;
        const targetMs = combineDateAndTime(ev.date, ev.startTime).getTime();
        const triggerMs = targetMs - ev.reminderMinutesBefore * 60 * 1000;
        const key = `ev:${ev.id}:${ev.date}:${ev.startTime}`;
        if (nowMs >= triggerMs && nowMs < targetMs + 60_000 && !notified.has(key)) {
          notified.add(key);
          newlyNotified.push(key);
          notify(`Reminder: ${ev.title}`, `Starts at ${ev.startTime}`, 'info');
          if (s.notificationsEnabled) {
            showBrowserNotification(`Reminder: ${ev.title}`, `Scheduled for ${ev.date} at ${ev.startTime}`, key);
          }
        }
      }

      for (const m of missions) {
        if (m.completedCycleKey || m.archived || m.reminderMinutesBefore === null || !m.dueDate || !m.dueTime) continue;
        const targetMs = combineDateAndTime(m.dueDate, m.dueTime).getTime();
        const triggerMs = targetMs - m.reminderMinutesBefore * 60 * 1000;
        const key = `ms:${m.id}:${m.dueDate}:${m.dueTime}`;
        if (nowMs >= triggerMs && nowMs < targetMs + 60_000 && !notified.has(key)) {
          notified.add(key);
          newlyNotified.push(key);
          notify(`Mission Due Soon: ${m.title}`, `Due at ${m.dueTime}`, 'warning');
          if (s.notificationsEnabled) {
            showBrowserNotification(`Mission Due: ${m.title}`, `Due on ${m.dueDate} at ${m.dueTime}`, key);
          }
        }
      }

      if (newlyNotified.length > 0) {
        setSettings((prev) => ({
          ...prev,
          notifiedReminderKeys: [...prev.notifiedReminderKeys, ...newlyNotified].slice(-200),
        }));
      }
    };
    check();
    const id = window.setInterval(check, 30_000);
    return () => window.clearInterval(id);
  }, [ready, settings.notifyReminders, calendarEvents, missions, notify]);

  // ---------- Profile ----------
  const updateProfile = useCallback(
    async (patch: Partial<Omit<PlayerProfile, 'id' | 'createdAt'>>) => {
      const updated: PlayerProfile = {
        ...profile,
        ...patch,
        id: 'primary',
        updatedAt: new Date().toISOString(),
      };
      await saveProfile(updated);
      setProfile(updated);
      notify('Profile updated', undefined, 'success');
    },
    [profile, notify],
  );

  // ---------- Subjects ----------
  const saveSubject = useCallback(
    async (data: Omit<Subject, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<Subject> => {
      const now = new Date().toISOString();
      const existing = data.id ? subjects.find((s) => s.id === data.id) : undefined;
      const subject: Subject = {
        id: existing ? existing.id : generateId('subj'),
        name: data.name.trim(),
        description: data.description.trim(),
        icon: data.icon,
        color: data.color,
        targetWeeklyMinutes: Math.max(0, Math.round(data.targetWeeklyMinutes || 0)),
        createdAt: existing ? existing.createdAt : now,
        updatedAt: now,
      };
      await putSubject(subject);
      notify(existing ? 'Subject updated' : 'Subject created', subject.name, 'success');
      await checkAndAwardAchievements();
      return subject;
    },
    [subjects, notify, checkAndAwardAchievements],
  );

  const removeSubject = useCallback(
    async (id: string) => {
      await deleteSubjectCascade(id);
      notify('Subject deleted', 'Historical sessions were preserved as unassigned.', 'info');
      await reloadFromDb(false);
    },
    [notify, reloadFromDb],
  );

  // ---------- Missions ----------
  const saveMission = useCallback(
    async (
      data: Omit<Mission, 'id' | 'createdAt' | 'updatedAt' | 'currentCycleKey' | 'completedCycleKey' | 'archived'> & {
        id?: string;
        archived?: boolean;
      },
    ): Promise<Mission> => {
      const now = new Date().toISOString();
      const existing = data.id ? missions.find((m) => m.id === data.id) : undefined;
      const cycleKey = getCycleKeyForDate(data.recurrence, todayKey, data.recurrenceIntervalDays);
      const mission: Mission = {
        id: existing ? existing.id : generateId('miss'),
        title: data.title.trim(),
        description: data.description.trim(),
        type: data.type,
        priority: data.priority,
        xpReward: Math.max(0, Math.round(data.xpReward)),
        subjectId: data.subjectId,
        dueDate: data.dueDate,
        dueTime: data.dueTime,
        recurrence: data.recurrence,
        recurrenceIntervalDays: Math.max(1, Math.round(data.recurrenceIntervalDays || 1)),
        currentCycleKey: existing ? existing.currentCycleKey : cycleKey,
        completedCycleKey: existing ? existing.completedCycleKey : null,
        reminderMinutesBefore: data.reminderMinutesBefore,
        archived: data.archived ?? existing?.archived ?? false,
        createdAt: existing ? existing.createdAt : now,
        updatedAt: now,
      };
      await putMission(mission);
      notify(existing ? 'Mission updated' : 'Mission deployed', mission.title, 'success');
      await reloadFromDb(false);
      return mission;
    },
    [missions, todayKey, notify, reloadFromDb],
  );

  const removeMission = useCallback(
    async (id: string) => {
      await deleteMission(id);
      notify('Mission deleted', undefined, 'info');
      await reloadFromDb(false);
    },
    [notify, reloadFromDb],
  );

  const completeMission = useCallback(
    async (id: string): Promise<boolean> => {
      const res = await completeMissionAtomic(id, settingsRef.current.streakDailyBonusXp, toLocalDateKey());
      if (res.alreadyRewarded) {
        notify('Already completed', 'Reward for this cycle has already been claimed.', 'warning');
        return false;
      }
      if (!res.completed) return false;
      playSound('complete', settingsRef.current.soundEnabled, settingsRef.current.soundVolume);
      const bonusMsg = res.streakBonusAwarded > 0 ? ` (+${res.streakBonusAwarded} streak bonus)` : '';
      notify('Mission Complete!', `+${res.xpAwarded}${bonusMsg} XP awarded`, 'xp');
      await checkAndAwardAchievements();
      return true;
    },
    [notify, checkAndAwardAchievements],
  );

  const undoMissionCompletion = useCallback(
    async (missionId: string, cycleKey: string) => {
      const ok = await undoMissionCompletionAtomic(missionId, cycleKey);
      if (ok) {
        notify('Completion undone', 'XP reward was reversed accurately.', 'info');
        await reloadFromDb(false);
      }
    },
    [notify, reloadFromDb],
  );

  // ---------- Timer controls ----------
  const persistTimer = useCallback(async (next: PersistedTimerState) => {
    timerStateRef.current = next;
    setTimerState(next);
    setTimerNowMs(Date.now());
    await saveTimerState(next);
  }, []);

  const timerStart = useCallback(async () => {
    const cur = timerStateRef.current;
    if (cur.status === 'running') return;
    playSound('start', settingsRef.current.soundEnabled, settingsRef.current.soundVolume);
    await persistTimer(startTimerState(cur, Date.now()));
  }, [persistTimer]);

  const timerPause = useCallback(async () => {
    const cur = timerStateRef.current;
    if (cur.status !== 'running') return;
    await persistTimer(pauseTimerState(cur, Date.now()));
  }, [persistTimer]);

  const timerReset = useCallback(async () => {
    const cur = timerStateRef.current;
    if (cur.mode === 'stopwatch') {
      await persistTimer({
        ...cur,
        status: 'idle',
        startedAtMs: null,
        elapsedBeforePauseMs: 0,
        sessionStartIso: null,
        updatedAtMs: Date.now(),
      });
    } else {
      await persistTimer(resetTimerState(cur, settingsRef.current, Date.now()));
    }
  }, [persistTimer]);

  const timerSetMode = useCallback(
    async (mode: TimerMode) => {
      const cur = timerStateRef.current;
      if (cur.status === 'running') return;
      const durationMs = getPhaseDurationMs('focus', settingsRef.current);
      await persistTimer({
        ...cur,
        mode,
        phase: 'focus',
        status: 'idle',
        durationMs,
        startedAtMs: null,
        pausedRemainingMs: durationMs,
        elapsedBeforePauseMs: 0,
        sessionStartIso: null,
        updatedAtMs: Date.now(),
      });
    },
    [persistTimer],
  );

  const timerSetPhase = useCallback(
    async (phase: PomodoroPhase) => {
      const cur = timerStateRef.current;
      await persistTimer(switchPhaseState(cur, phase, settingsRef.current, cur.pomodoroCycle, false, Date.now()));
    },
    [persistTimer],
  );

  const timerUpdateMeta = useCallback(
    async (patch: Partial<Pick<PersistedTimerState, 'subjectId' | 'missionId' | 'notes'>>) => {
      const cur = timerStateRef.current;
      await persistTimer({ ...cur, ...patch, updatedAtMs: Date.now() });
    },
    [persistTimer],
  );

  const timerSkipPhase = useCallback(async () => {
    const cur = timerStateRef.current;
    if (cur.mode !== 'pomodoro') return;
    const { nextPhase, nextCycleCount } = getNextPomodoroPhase(
      cur.phase,
      cur.pomodoroCycle,
      settingsRef.current.pomodoroRoundsBeforeLongBreak,
    );
    await persistTimer(switchPhaseState(cur, nextPhase, settingsRef.current, nextCycleCount, false, Date.now()));
  }, [persistTimer]);

  const timerFinishAndSave = useCallback(async (): Promise<boolean> => {
    const cur = timerStateRef.current;
    const now = Date.now();
    const display = computeTimerDisplay(cur, now);
    const focusedSec = Math.floor(display.elapsedMs / 1000);
    if (focusedSec < 60) {
      notify('Session too short', 'Focus for at least 1 minute to save a session.', 'warning');
      return false;
    }

    const s = settingsRef.current;
    const xpAwarded = calculateFocusXp(focusedSec, s.xpPerFocusMinute);
    const startedIso = cur.sessionStartIso ?? new Date(now - focusedSec * 1000).toISOString();
    const session: FocusSession = {
      id: generateId('sess'),
      mode: cur.mode,
      phase: cur.mode === 'pomodoro' ? cur.phase : 'focus',
      subjectId: cur.subjectId,
      missionId: cur.missionId,
      durationSeconds: focusedSec,
      plannedSeconds: cur.mode === 'pomodoro' ? Math.round(cur.durationMs / 1000) : null,
      xpAwarded: cur.phase === 'focus' || cur.mode === 'stopwatch' ? xpAwarded : 0,
      notes: cur.notes.trim(),
      startedAt: startedIso,
      endedAt: new Date(now).toISOString(),
      localDate: toLocalDateKey(new Date(now)),
    };

    const { streakBonusAwarded } = await recordFocusSessionAtomic(
      session,
      session.xpAwarded > 0 ? s.streakDailyBonusXp : 0,
    );

    if (cur.mode === 'stopwatch') {
      await persistTimer({
        ...cur,
        status: 'idle',
        startedAtMs: null,
        elapsedBeforePauseMs: 0,
        sessionStartIso: null,
        notes: '',
        updatedAtMs: now,
      });
    } else {
      await persistTimer(resetTimerState({ ...cur, notes: '' }, s, now));
    }

    playSound('complete', s.soundEnabled, s.soundVolume);
    notify(
      'Session Saved!',
      `Logged ${Math.floor(focusedSec / 60)}m${session.xpAwarded > 0 ? ` (+${session.xpAwarded}${streakBonusAwarded ? ` + ${streakBonusAwarded} bonus` : ''} XP)` : ''}`,
      'xp',
    );
    await checkAndAwardAchievements();
    return true;
  }, [notify, persistTimer, checkAndAwardAchievements]);

  const removeFocusSession = useCallback(
    async (id: string) => {
      await deleteFocusSessionAtomic(id);
      notify('Session removed', 'XP ledger updated to match.', 'info');
      await reloadFromDb(false);
    },
    [notify, reloadFromDb],
  );

  const startFocusForSubject = useCallback(
    (subjectId: string | null, missionId: string | null = null) => {
      void timerUpdateMeta({ subjectId, missionId });
      setRoute('focus');
    },
    [timerUpdateMeta, setRoute],
  );

  // ---------- Calendar ----------
  const saveCalendarEvent = useCallback(
    async (
      data: Omit<CalendarEvent, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
    ): Promise<CalendarEvent> => {
      const now = new Date().toISOString();
      const existing = data.id ? calendarEvents.find((e) => e.id === data.id) : undefined;
      const event: CalendarEvent = {
        id: existing ? existing.id : generateId('evt'),
        title: data.title.trim(),
        description: data.description.trim(),
        date: data.date,
        startTime: data.startTime,
        endTime: data.endTime,
        type: data.type,
        subjectId: data.subjectId,
        reminderMinutesBefore: data.reminderMinutesBefore,
        recurringWeekdays: data.recurringWeekdays,
        createdAt: existing ? existing.createdAt : now,
        updatedAt: now,
      };
      await putCalendarEvent(event);
      notify(existing ? 'Event updated' : 'Event scheduled', event.title, 'success');
      await reloadFromDb(false);
      return event;
    },
    [calendarEvents, notify, reloadFromDb],
  );

  const removeCalendarEvent = useCallback(
    async (id: string) => {
      await deleteCalendarEvent(id);
      notify('Event deleted', undefined, 'info');
      await reloadFromDb(false);
    },
    [notify, reloadFromDb],
  );

  // ---------- Gaming ----------
  const saveGamingSession = useCallback(
    async (
      data: Omit<GamingSession, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
    ): Promise<GamingSession> => {
      const now = new Date().toISOString();
      const existing = data.id ? gamingSessions.find((g) => g.id === data.id) : undefined;
      const session: GamingSession = {
        id: existing ? existing.id : generateId('game'),
        gameTitle: data.gameTitle.trim(),
        durationMinutes: Math.max(1, Math.round(data.durationMinutes)),
        date: data.date,
        notes: data.notes.trim(),
        tag: data.tag,
        createdAt: existing ? existing.createdAt : now,
        updatedAt: now,
      };
      await putGamingSession(session);
      notify(existing ? 'Gaming log updated' : 'Gaming session logged', `${session.gameTitle} • ${session.durationMinutes}m`, 'success');
      await reloadFromDb(false);
      return session;
    },
    [gamingSessions, notify, reloadFromDb],
  );

  const removeGamingSession = useCallback(
    async (id: string) => {
      await deleteGamingSession(id);
      notify('Gaming log deleted', undefined, 'info');
      await reloadFromDb(false);
    },
    [notify, reloadFromDb],
  );

  // ---------- Backup / Reset ----------
  const exportBackup = useCallback(async () => {
    const payload = await exportBackupPayload(settingsRef.current);
    triggerJsonDownload(payload);
    notify('Backup exported', 'Complete JSON snapshot downloaded.', 'success');
  }, [notify]);

  const importBackup = useCallback(
    async (payload: BackupPayloadV1, mode: 'replace' | 'merge', applySettingsFlag = true) => {
      await importBackupPayload(payload, mode);
      if (applySettingsFlag && payload.settings) {
        setSettings((prev) => ({ ...prev, ...payload.settings }));
      }
      prevLevelRef.current = null;
      await reloadFromDb(false);
      notify('Backup restored', `Imported using ${mode} mode.`, 'success');
    },
    [notify, reloadFromDb],
  );

  const resetAllData = useCallback(
    async (keepSettings: boolean) => {
      await resetAllDatabaseData(settingsRef.current);
      if (!keepSettings) {
        const fresh = loadSettings();
        setSettings({
          ...fresh,
          theme: 'emerald',
          glowEffects: true,
          compactMode: false,
          reducedMotion: false,
          notifiedReminderKeys: [],
        });
      }
      prevLevelRef.current = null;
      await reloadFromDb(false);
      notify('Progress reset', 'All local Studyverse records have been cleared.', 'info');
    },
    [notify, reloadFromDb],
  );

  const installPwa = useCallback(async () => {
    if (!deferredInstall) return;
    await deferredInstall.prompt();
    const choice = await deferredInstall.userChoice;
    if (choice.outcome === 'accepted') {
      notify('STUDYVERSE installed', 'You can now launch it from your home screen.', 'success');
    }
    setDeferredInstall(null);
  }, [deferredInstall, notify]);

  const timerDisplay = useMemo(() => {
    const d = computeTimerDisplay(timerState, timerNowMs);
    return { remainingMs: d.remainingMs, elapsedMs: d.elapsedMs, progress: d.progress };
  }, [timerState, timerNowMs]);

  const value: StudyverseContextValue = {
    ready,
    loadError,
    route,
    setRoute,
    todayKey,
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
    timerDisplay,
    settings,
    progression,
    subjectStats,
    studyTotals,
    achievementProgress,
    canInstallPwa: Boolean(deferredInstall),
    installPwa,
    notify,
    updateSettings,
    updateProfile,
    saveSubject,
    removeSubject,
    saveMission,
    removeMission,
    completeMission,
    undoMissionCompletion,
    timerStart,
    timerPause,
    timerReset,
    timerSetMode,
    timerSetPhase,
    timerUpdateMeta,
    timerFinishAndSave,
    timerSkipPhase,
    removeFocusSession,
    startFocusForSubject,
    saveCalendarEvent,
    removeCalendarEvent,
    saveGamingSession,
    removeGamingSession,
    exportBackup,
    importBackup,
    resetAllData,
    reloadFromDb,
  };

  return (
    <StudyverseContext.Provider value={value}>
      {children}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      <LevelUpOverlay
        level={levelUpQueue[0] ?? null}
        onClose={() => setLevelUpQueue((q) => q.slice(1))}
      />
    </StudyverseContext.Provider>
  );
};

export function useStudyverse(): StudyverseContextValue {
  const ctx = useContext(StudyverseContext);
  if (!ctx) throw new Error('useStudyverse must be used inside StudyverseProvider');
  return ctx;
}

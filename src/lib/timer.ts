import type { AppSettings, PersistedTimerState, PomodoroPhase } from '../types/models';

export function getPhaseDurationMs(phase: PomodoroPhase, settings: AppSettings): number {
  switch (phase) {
    case 'focus':
      return Math.max(1, settings.pomodoroFocusMinutes) * 60 * 1000;
    case 'shortBreak':
      return Math.max(1, settings.pomodoroShortBreakMinutes) * 60 * 1000;
    case 'longBreak':
      return Math.max(1, settings.pomodoroLongBreakMinutes) * 60 * 1000;
  }
}

export function getPhaseLabel(phase: PomodoroPhase): string {
  switch (phase) {
    case 'focus':
      return 'Focus Session';
    case 'shortBreak':
      return 'Short Break';
    case 'longBreak':
      return 'Long Break';
  }
}

/**
 * Pure wall-clock timer calculation.
 * Guarantees 100% accuracy across tab throttling, sleep, refreshes, and app restarts.
 */
export interface ComputedTimerDisplay {
  remainingMs: number;
  elapsedMs: number;
  progress: number; // 0..1
  expired: boolean;
}

export function computeTimerDisplay(state: PersistedTimerState, nowMs: number = Date.now()): ComputedTimerDisplay {
  if (state.mode === 'stopwatch') {
    const runningDelta = state.status === 'running' && state.startedAtMs ? Math.max(0, nowMs - state.startedAtMs) : 0;
    const elapsedMs = Math.max(0, state.elapsedBeforePauseMs + runningDelta);
    return {
      remainingMs: 0,
      elapsedMs,
      progress: (elapsedMs % 60000) / 60000,
      expired: false,
    };
  }

  // Pomodoro countdown mode
  if (state.status === 'running' && state.startedAtMs !== null) {
    const runningDelta = Math.max(0, nowMs - state.startedAtMs);
    const remainingMs = Math.max(0, state.pausedRemainingMs - runningDelta);
    const elapsedMs = Math.min(state.durationMs, state.elapsedBeforePauseMs + runningDelta);
    const progress = state.durationMs > 0 ? Math.min(1, Math.max(0, elapsedMs / state.durationMs)) : 0;
    return {
      remainingMs,
      elapsedMs,
      progress,
      expired: remainingMs <= 0,
    };
  }

  // Idle or paused
  const remainingMs = Math.max(0, state.pausedRemainingMs);
  const elapsedMs = Math.max(0, state.elapsedBeforePauseMs);
  const progress = state.durationMs > 0 ? Math.min(1, Math.max(0, elapsedMs / state.durationMs)) : 0;
  return {
    remainingMs,
    elapsedMs,
    progress,
    expired: false,
  };
}

export function startTimerState(state: PersistedTimerState, nowMs: number = Date.now()): PersistedTimerState {
  if (state.status === 'running') return state;
  return {
    ...state,
    status: 'running',
    startedAtMs: nowMs,
    sessionStartIso: state.sessionStartIso ?? new Date(nowMs).toISOString(),
    updatedAtMs: nowMs,
  };
}

export function pauseTimerState(state: PersistedTimerState, nowMs: number = Date.now()): PersistedTimerState {
  if (state.status !== 'running' || state.startedAtMs === null) return state;
  const computed = computeTimerDisplay(state, nowMs);
  return {
    ...state,
    status: 'paused',
    startedAtMs: null,
    pausedRemainingMs: computed.remainingMs,
    elapsedBeforePauseMs: computed.elapsedMs,
    updatedAtMs: nowMs,
  };
}

export function resetTimerState(
  state: PersistedTimerState,
  settings: AppSettings,
  nowMs: number = Date.now(),
): PersistedTimerState {
  const durationMs = getPhaseDurationMs(state.phase, settings);
  return {
    ...state,
    status: 'idle',
    durationMs,
    startedAtMs: null,
    pausedRemainingMs: durationMs,
    elapsedBeforePauseMs: 0,
    sessionStartIso: null,
    updatedAtMs: nowMs,
  };
}

export function getNextPomodoroPhase(
  currentPhase: PomodoroPhase,
  completedFocusRounds: number,
  roundsBeforeLongBreak: number,
): { nextPhase: PomodoroPhase; nextCycleCount: number } {
  const safeRounds = Math.max(1, roundsBeforeLongBreak);
  if (currentPhase === 'focus') {
    const newCount = completedFocusRounds + 1;
    if (newCount % safeRounds === 0) {
      return { nextPhase: 'longBreak', nextCycleCount: newCount };
    }
    return { nextPhase: 'shortBreak', nextCycleCount: newCount };
  }
  return { nextPhase: 'focus', nextCycleCount: completedFocusRounds };
}

export function switchPhaseState(
  state: PersistedTimerState,
  phase: PomodoroPhase,
  settings: AppSettings,
  pomodoroCycle: number = state.pomodoroCycle,
  autoStart = false,
  nowMs: number = Date.now(),
): PersistedTimerState {
  const durationMs = getPhaseDurationMs(phase, settings);
  return {
    ...state,
    mode: 'pomodoro',
    phase,
    status: autoStart ? 'running' : 'idle',
    durationMs,
    startedAtMs: autoStart ? nowMs : null,
    pausedRemainingMs: durationMs,
    elapsedBeforePauseMs: 0,
    pomodoroCycle,
    sessionStartIso: autoStart ? new Date(nowMs).toISOString() : null,
    updatedAtMs: nowMs,
  };
}

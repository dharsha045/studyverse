import { describe, expect, it } from 'vitest';
import {
  computeTimerDisplay,
  getNextPomodoroPhase,
  pauseTimerState,
  resetTimerState,
  startTimerState,
} from '../lib/timer';
import { DEFAULT_SETTINGS, createDefaultTimerState } from '../types/models';

describe('wall-clock timer engine & restart recovery', () => {
  it('tracks accurate remaining time across pause/resume and simulated restart', () => {
    const base = createDefaultTimerState({ ...DEFAULT_SETTINGS, pomodoroFocusMinutes: 25 });
    const t0 = 1_700_000_000_000;

    // Start timer
    const running = startTimerState(base, t0);
    // Simulate app closed for 10 minutes
    const after10m = computeTimerDisplay(running, t0 + 10 * 60 * 1000);
    expect(after10m.remainingMs).toBe(15 * 60 * 1000);
    expect(after10m.elapsedMs).toBe(10 * 60 * 1000);
    expect(after10m.expired).toBe(false);

    // Pause at 10m
    const paused = pauseTimerState(running, t0 + 10 * 60 * 1000);
    expect(paused.status).toBe('paused');
    expect(paused.pausedRemainingMs).toBe(15 * 60 * 1000);

    // Time passes while paused — must NOT change remainingMs
    const stillPaused = computeTimerDisplay(paused, t0 + 60 * 60 * 1000);
    expect(stillPaused.remainingMs).toBe(15 * 60 * 1000);

    // Resume and let 16 minutes pass (expires during downtime)
    const resumed = startTimerState(paused, t0 + 60 * 60 * 1000);
    const expiredCheck = computeTimerDisplay(resumed, t0 + 76 * 60 * 1000);
    expect(expiredCheck.remainingMs).toBe(0);
    expect(expiredCheck.expired).toBe(true);
    expect(expiredCheck.elapsedMs).toBe(25 * 60 * 1000);
  });

  it('tracks stopwatch elapsed time accurately', () => {
    const base = {
      ...createDefaultTimerState(DEFAULT_SETTINGS),
      mode: 'stopwatch' as const,
      durationMs: 0,
      pausedRemainingMs: 0,
    };
    const t0 = 1_700_000_000_000;
    const running = startTimerState(base, t0);
    const d1 = computeTimerDisplay(running, t0 + 125_000);
    expect(d1.elapsedMs).toBe(125_000);
    expect(d1.expired).toBe(false);

    const paused = pauseTimerState(running, t0 + 125_000);
    const resumed = startTimerState(paused, t0 + 300_000);
    const d2 = computeTimerDisplay(resumed, t0 + 335_000);
    expect(d2.elapsedMs).toBe(160_000);
  });

  it('cycles through short and long breaks properly', () => {
    expect(getNextPomodoroPhase('focus', 0, 4)).toEqual({ nextPhase: 'shortBreak', nextCycleCount: 1 });
    expect(getNextPomodoroPhase('shortBreak', 1, 4)).toEqual({ nextPhase: 'focus', nextCycleCount: 1 });
    expect(getNextPomodoroPhase('focus', 3, 4)).toEqual({ nextPhase: 'longBreak', nextCycleCount: 4 });
    expect(getNextPomodoroPhase('longBreak', 4, 4)).toEqual({ nextPhase: 'focus', nextCycleCount: 4 });
  });

  it('resets cleanly from paused and running states to configured phase duration', () => {
    const base = startTimerState(createDefaultTimerState({ ...DEFAULT_SETTINGS, pomodoroFocusMinutes: 30 }), 1000);
    const paused = pauseTimerState(base, 61_000);
    expect(paused.status).toBe('paused');
    const resetFromPaused = resetTimerState(paused, { ...DEFAULT_SETTINGS, pomodoroFocusMinutes: 30 }, 70_000);
    expect(resetFromPaused.status).toBe('idle');
    expect(resetFromPaused.pausedRemainingMs).toBe(30 * 60 * 1000);
    expect(resetFromPaused.elapsedBeforePauseMs).toBe(0);
    expect(resetFromPaused.startedAtMs).toBeNull();

    const reset = resetTimerState(base, { ...DEFAULT_SETTINGS, pomodoroFocusMinutes: 45 }, 5000);
    expect(reset.status).toBe('idle');
    expect(reset.durationMs).toBe(45 * 60 * 1000);
    expect(reset.pausedRemainingMs).toBe(45 * 60 * 1000);
    expect(reset.elapsedBeforePauseMs).toBe(0);
    expect(reset.startedAtMs).toBeNull();
  });
});

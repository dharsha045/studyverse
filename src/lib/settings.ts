import { type AccentPreset, type AppSettings, DEFAULT_SETTINGS } from '../types/models';

const SETTINGS_STORAGE_KEY = 'studyverse_settings_v1';

export const ACCENT_PRESETS: Record<
  AccentPreset,
  {
    label: string;
    hex: string;
    rgb: string;
    brightRgb: string;
    dimRgb: string;
  }
> = {
  emerald: {
    label: 'Neon Emerald',
    hex: '#10b981',
    rgb: '16 185 129',
    brightRgb: '52 211 153',
    dimRgb: '5 150 105',
  },
  cyan: {
    label: 'Cyber Cyan',
    hex: '#06b6d4',
    rgb: '6 182 212',
    brightRgb: '34 211 238',
    dimRgb: '8 145 178',
  },
  violet: {
    label: 'Electric Violet',
    hex: '#8b5cf6',
    rgb: '139 92 246',
    brightRgb: '167 139 250',
    dimRgb: '109 40 217',
  },
  amber: {
    label: 'Solar Amber',
    hex: '#f59e0b',
    rgb: '245 158 11',
    brightRgb: '251 191 36',
    dimRgb: '217 119 6',
  },
  crimson: {
    label: 'Crimson Core',
    hex: '#f43f5e',
    rgb: '244 63 94',
    brightRgb: '251 113 133',
    dimRgb: '225 29 72',
  },
};

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}

export function sanitizeSettings(raw: unknown): AppSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_SETTINGS };
  const s = raw as Record<string, unknown>;
  const theme = typeof s.theme === 'string' && s.theme in ACCENT_PRESETS ? (s.theme as AccentPreset) : DEFAULT_SETTINGS.theme;

  return {
    theme,
    glowEffects: typeof s.glowEffects === 'boolean' ? s.glowEffects : DEFAULT_SETTINGS.glowEffects,
    compactMode: typeof s.compactMode === 'boolean' ? s.compactMode : DEFAULT_SETTINGS.compactMode,
    reducedMotion: typeof s.reducedMotion === 'boolean' ? s.reducedMotion : DEFAULT_SETTINGS.reducedMotion,
    soundEnabled: typeof s.soundEnabled === 'boolean' ? s.soundEnabled : DEFAULT_SETTINGS.soundEnabled,
    soundVolume: clampNumber(s.soundVolume, 0, 1, DEFAULT_SETTINGS.soundVolume),
    notificationsEnabled:
      typeof s.notificationsEnabled === 'boolean' ? s.notificationsEnabled : DEFAULT_SETTINGS.notificationsEnabled,
    notifyTimerComplete:
      typeof s.notifyTimerComplete === 'boolean' ? s.notifyTimerComplete : DEFAULT_SETTINGS.notifyTimerComplete,
    notifyReminders: typeof s.notifyReminders === 'boolean' ? s.notifyReminders : DEFAULT_SETTINGS.notifyReminders,
    notifyDailyGoal: typeof s.notifyDailyGoal === 'boolean' ? s.notifyDailyGoal : DEFAULT_SETTINGS.notifyDailyGoal,
    notifyLevelUp: typeof s.notifyLevelUp === 'boolean' ? s.notifyLevelUp : DEFAULT_SETTINGS.notifyLevelUp,
    pomodoroFocusMinutes: Math.round(clampNumber(s.pomodoroFocusMinutes, 1, 180, DEFAULT_SETTINGS.pomodoroFocusMinutes)),
    pomodoroShortBreakMinutes: Math.round(
      clampNumber(s.pomodoroShortBreakMinutes, 1, 60, DEFAULT_SETTINGS.pomodoroShortBreakMinutes),
    ),
    pomodoroLongBreakMinutes: Math.round(
      clampNumber(s.pomodoroLongBreakMinutes, 1, 90, DEFAULT_SETTINGS.pomodoroLongBreakMinutes),
    ),
    pomodoroRoundsBeforeLongBreak: Math.round(
      clampNumber(s.pomodoroRoundsBeforeLongBreak, 1, 12, DEFAULT_SETTINGS.pomodoroRoundsBeforeLongBreak),
    ),
    autoStartBreaks: typeof s.autoStartBreaks === 'boolean' ? s.autoStartBreaks : DEFAULT_SETTINGS.autoStartBreaks,
    autoStartFocus: typeof s.autoStartFocus === 'boolean' ? s.autoStartFocus : DEFAULT_SETTINGS.autoStartFocus,
    xpPerFocusMinute: Math.round(clampNumber(s.xpPerFocusMinute, 1, 50, DEFAULT_SETTINGS.xpPerFocusMinute)),
    defaultDailyMissionXp: Math.round(
      clampNumber(s.defaultDailyMissionXp, 5, 1000, DEFAULT_SETTINGS.defaultDailyMissionXp),
    ),
    defaultWeeklyMissionXp: Math.round(
      clampNumber(s.defaultWeeklyMissionXp, 10, 2000, DEFAULT_SETTINGS.defaultWeeklyMissionXp),
    ),
    defaultCustomMissionXp: Math.round(
      clampNumber(s.defaultCustomMissionXp, 5, 2000, DEFAULT_SETTINGS.defaultCustomMissionXp),
    ),
    streakDailyBonusXp: Math.round(clampNumber(s.streakDailyBonusXp, 0, 500, DEFAULT_SETTINGS.streakDailyBonusXp)),
    gamingDailyLimitMinutes:
      s.gamingDailyLimitMinutes === null
        ? null
        : typeof s.gamingDailyLimitMinutes === 'number' && Number.isFinite(s.gamingDailyLimitMinutes) && s.gamingDailyLimitMinutes > 0
          ? Math.round(Math.min(1440, s.gamingDailyLimitMinutes))
          : null,
    gamingWeeklyLimitMinutes:
      s.gamingWeeklyLimitMinutes === null
        ? null
        : typeof s.gamingWeeklyLimitMinutes === 'number' && Number.isFinite(s.gamingWeeklyLimitMinutes) && s.gamingWeeklyLimitMinutes > 0
          ? Math.round(Math.min(10080, s.gamingWeeklyLimitMinutes))
          : null,
    sidebarCollapsed: typeof s.sidebarCollapsed === 'boolean' ? s.sidebarCollapsed : DEFAULT_SETTINGS.sidebarCollapsed,
    notifiedReminderKeys: Array.isArray(s.notifiedReminderKeys)
      ? s.notifiedReminderKeys.filter((k): k is string => typeof k === 'string').slice(-200)
      : [],
  };
}

export function loadSettings(): AppSettings {
  if (typeof window === 'undefined' || !window.localStorage) return { ...DEFAULT_SETTINGS };
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return sanitizeSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: AppSettings): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Storage quota full or disabled; ignore gracefully.
  }
}

export function applyThemeToDocument(settings: AppSettings): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const preset = ACCENT_PRESETS[settings.theme] ?? ACCENT_PRESETS.emerald;
  root.style.setProperty('--accent-rgb', preset.rgb);
  root.style.setProperty('--accent-bright-rgb', preset.brightRgb);
  root.style.setProperty('--accent-dim-rgb', preset.dimRgb);
  root.style.setProperty('--accent-hex', preset.hex);
  root.dataset.glow = settings.glowEffects ? 'on' : 'off';
  root.dataset.compact = settings.compactMode ? 'on' : 'off';
  root.dataset.motion = settings.reducedMotion ? 'reduced' : 'full';
}

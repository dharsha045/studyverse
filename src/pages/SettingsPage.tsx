import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Database,
  Download,
  Palette,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  Timer,
  Upload,
  User,
  Volume2,
  Zap,
} from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Modal } from '../components/ui/Modal';
import { SubjectIcon } from '../components/ui/SubjectIcon';
import { useStudyverse } from '../context/StudyverseContext';
import { type BackupValidationSuccess, validateBackupJson } from '../lib/backup';
import { getNotificationStatus, type NotificationStatus, requestNotificationPermission } from '../lib/notifications';
import { ACCENT_PRESETS } from '../lib/settings';
import { playSound } from '../lib/sound';
import {
  type AccentPreset,
  SUBJECT_COLORS,
  SUBJECT_ICON_OPTIONS,
  type SubjectIconName,
} from '../types/models';

const ToggleRow: React.FC<{
  label: string;
  description?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}> = ({ label, description, checked, onChange }) => (
  <div className="flex items-center justify-between gap-4 py-2">
    <div className="min-w-0">
      <div className="text-sm font-medium text-zinc-100">{label}</div>
      {description && <div className="text-xs text-zinc-400">{description}</div>}
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
        checked ? 'border-accent bg-accent/80' : 'border-white/15 bg-zinc-800'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  </div>
);

export const SettingsPage: React.FC = () => {
  const {
    profile,
    updateProfile,
    settings,
    updateSettings,
    subjects,
    missions,
    missionCompletions,
    focusSessions,
    calendarEvents,
    gamingSessions,
    xpLedger,
    achievements,
    exportBackup,
    importBackup,
    resetAllData,
    canInstallPwa,
    installPwa,
    notify,
  } = useStudyverse();

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Profile form state
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio);
  const [dailyGoal, setDailyGoal] = useState(String(profile.dailyGoalMinutes));
  const [avatarIcon, setAvatarIcon] = useState<SubjectIconName>(profile.avatarIcon);
  const [avatarColor, setAvatarColor] = useState(profile.avatarColor);

  // Notification permission state
  const [notifStatus, setNotifStatus] = useState<NotificationStatus>(() => getNotificationStatus());

  // Import state
  const [importPreview, setImportPreview] = useState<BackupValidationSuccess | null>(null);
  const [importError, setImportError] = useState<{ error: string; details?: string[] } | null>(null);
  const [importMode, setImportMode] = useState<'replace' | 'merge'>('replace');
  const [importApplySettings, setImportApplySettings] = useState(true);
  const [importing, setImporting] = useState(false);

  // Reset confirmation
  const [resetOpen, setResetOpen] = useState(false);

  useEffect(() => {
    setUsername(profile.username);
    setBio(profile.bio);
    setDailyGoal(String(profile.dailyGoalMinutes));
    setAvatarIcon(profile.avatarIcon);
    setAvatarColor(profile.avatarColor);
  }, [profile]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) return;
    await updateProfile({
      username: username.trim(),
      bio: bio.trim(),
      dailyGoalMinutes: Math.max(5, Math.min(1440, Number.parseInt(dailyGoal, 10) || 120)),
      avatarIcon,
      avatarColor,
    });
  };

  const handleRequestNotifications = async () => {
    const status = await requestNotificationPermission();
    setNotifStatus(status);
    if (status === 'supported-granted') {
      updateSettings({ notificationsEnabled: true });
      notify('Notifications enabled', 'You will receive browser alerts for timers and reminders.', 'success');
    } else if (status === 'supported-denied') {
      updateSettings({ notificationsEnabled: false });
      notify('Notifications blocked', 'Allow notifications in browser site settings to enable alerts.', 'warning');
    } else if (status === 'unsupported') {
      notify('Not supported', 'This browser does not support desktop notifications.', 'info');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const result = validateBackupJson(text);
      if (result.ok) {
        setImportError(null);
        setImportPreview(result);
      } else {
        setImportPreview(null);
        setImportError({ error: result.error, details: result.details });
      }
    } catch {
      setImportError({ error: 'Unable to read the selected file.' });
    }
  };

  const handleConfirmImport = async () => {
    if (!importPreview) return;
    setImporting(true);
    try {
      await importBackup(importPreview.data, importMode, importApplySettings);
      setImportPreview(null);
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">Settings</h1>
        <p className="text-xs sm:text-sm text-zinc-400">
          Customize your profile, theme, audio, timer rules, XP economy, and local backups.
        </p>
      </div>

      {/* PWA Install Card */}
      {canInstallPwa && (
        <Card glow className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent/15 border border-accent/40 text-accent-bright">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-zinc-100">Install STUDYVERSE</div>
              <div className="text-xs text-zinc-400">Install as a standalone offline app on your device.</div>
            </div>
          </div>
          <Button variant="primary" onClick={installPwa}>
            Install App
          </Button>
        </Card>
      )}

      {/* Profile */}
      <Card>
        <h2 className="flex items-center gap-2 text-base font-bold text-zinc-100 mb-4">
          <User className="h-5 w-5 text-accent-bright" />
          Operator Profile
        </h2>
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Username</label>
              <input
                type="text"
                className="hud-input"
                maxLength={60}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Daily Study Goal (minutes)</label>
              <input
                type="number"
                min={5}
                max={1440}
                className="hud-input font-mono"
                value={dailyGoal}
                onChange={(e) => setDailyGoal(e.target.value)}
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Bio / Motto</label>
            <input
              type="text"
              className="hud-input"
              maxLength={240}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-2">Avatar Color</label>
            <div className="flex flex-wrap gap-2">
              {SUBJECT_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setAvatarColor(c.hex)}
                  aria-label={c.label}
                  className={`h-7 w-7 rounded-lg border-2 transition-transform ${
                    avatarColor === c.hex ? 'border-white scale-110' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-2">Avatar Emblem</label>
            <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
              {SUBJECT_ICON_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setAvatarIcon(opt)}
                  aria-label={opt}
                  className={`flex h-9 items-center justify-center rounded-xl border transition-all ${
                    avatarIcon === opt
                      ? 'border-white bg-white/10'
                      : 'border-white/10 bg-black/30 text-zinc-400 hover:border-white/25'
                  }`}
                  style={avatarIcon === opt ? { color: avatarColor } : undefined}
                >
                  <SubjectIcon name={opt} className="h-4 w-4" />
                </button>
              ))}
            </div>
          </div>
          <div className="flex justify-end">
            <Button type="submit" variant="primary" size="sm">
              Save Profile
            </Button>
          </div>
        </form>
      </Card>

      {/* Theme */}
      <Card>
        <h2 className="flex items-center gap-2 text-base font-bold text-zinc-100 mb-4">
          <Palette className="h-5 w-5 text-accent-bright" />
          Theme & Visual HUD
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 mb-4">
          {(Object.keys(ACCENT_PRESETS) as AccentPreset[]).map((key) => {
            const p = ACCENT_PRESETS[key];
            const active = settings.theme === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => updateSettings({ theme: key })}
                className={`flex flex-col items-center gap-2 rounded-xl border p-3 transition-all ${
                  active
                    ? 'border-white/50 bg-white/10 shadow-glow'
                    : 'border-white/10 bg-black/30 hover:border-white/25'
                }`}
              >
                <span className="h-6 w-6 rounded-full" style={{ backgroundColor: p.hex, boxShadow: `0 0 12px ${p.hex}` }} />
                <span className="text-xs font-medium text-zinc-200">{p.label.split(' ')[1]}</span>
              </button>
            );
          })}
        </div>
        <div className="divide-y divide-white/[0.06]">
          <ToggleRow
            label="Neon Glow Effects"
            description="Subtle glowing borders and text highlights."
            checked={settings.glowEffects}
            onChange={(v) => updateSettings({ glowEffects: v })}
          />
          <ToggleRow
            label="Compact Panels"
            description="Slightly tighter corner radii for dense layouts."
            checked={settings.compactMode}
            onChange={(v) => updateSettings({ compactMode: v })}
          />
          <ToggleRow
            label="Reduced Motion"
            description="Minimize animations and transitions."
            checked={settings.reducedMotion}
            onChange={(v) => updateSettings({ reducedMotion: v })}
          />
        </div>
      </Card>

      {/* Sound & Notifications */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Card>
          <h2 className="flex items-center gap-2 text-base font-bold text-zinc-100 mb-3">
            <Volume2 className="h-5 w-5 text-accent-bright" />
            Sound Effects
          </h2>
          <div className="space-y-3">
            <ToggleRow
              label="Enable HUD Audio"
              description="Offline synthesized chimes for timers, quests & level-ups."
              checked={settings.soundEnabled}
              onChange={(v) => updateSettings({ soundEnabled: v })}
            />
            <div>
              <div className="flex justify-between text-xs text-zinc-400 mb-1.5">
                <span>Volume</span>
                <span className="font-mono text-zinc-200">{Math.round(settings.soundVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.soundVolume}
                onChange={(e) => updateSettings({ soundVolume: Number.parseFloat(e.target.value) })}
                className="w-full accent-emerald-400"
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => playSound('levelUp', true, settings.soundVolume)}
            >
              Test Level-Up Sound
            </Button>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="flex items-center gap-2 text-base font-bold text-zinc-100">
              <Bell className="h-5 w-5 text-cyan-400" />
              Notifications
            </h2>
            <Badge
              variant={
                notifStatus === 'supported-granted'
                  ? 'accent'
                  : notifStatus === 'supported-denied'
                    ? 'danger'
                    : 'neutral'
              }
            >
              {notifStatus === 'supported-granted'
                ? 'Granted'
                : notifStatus === 'supported-denied'
                  ? 'Blocked'
                  : notifStatus === 'unsupported'
                    ? 'Unsupported'
                    : 'Not Asked'}
            </Badge>
          </div>
          <div className="divide-y divide-white/[0.06]">
            <ToggleRow
              label="Browser Alerts"
              checked={settings.notificationsEnabled}
              onChange={(v) => {
                if (v && notifStatus !== 'supported-granted') {
                  void handleRequestNotifications();
                } else {
                  updateSettings({ notificationsEnabled: v });
                }
              }}
            />
            <ToggleRow
              label="Timer Complete"
              checked={settings.notifyTimerComplete}
              onChange={(v) => updateSettings({ notifyTimerComplete: v })}
            />
            <ToggleRow
              label="Event & Mission Reminders"
              checked={settings.notifyReminders}
              onChange={(v) => updateSettings({ notifyReminders: v })}
            />
            <ToggleRow
              label="Level-Up Alerts"
              checked={settings.notifyLevelUp}
              onChange={(v) => updateSettings({ notifyLevelUp: v })}
            />
          </div>
          {notifStatus === 'supported-default' && (
            <Button variant="outline" size="sm" onClick={handleRequestNotifications} className="mt-3">
              Request Permission
            </Button>
          )}
        </Card>
      </div>

      {/* Timer & RPG Economy */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Card>
          <h2 className="flex items-center gap-2 text-base font-bold text-zinc-100 mb-3">
            <Timer className="h-5 w-5 text-accent-bright" />
            Timer Defaults
          </h2>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Focus (min)</label>
              <input
                type="number"
                min={1}
                max={180}
                className="hud-input font-mono"
                value={settings.pomodoroFocusMinutes}
                onChange={(e) =>
                  updateSettings({
                    pomodoroFocusMinutes: Math.max(1, Math.min(180, Number.parseInt(e.target.value, 10) || 25)),
                  })
                }
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Short Break (min)</label>
              <input
                type="number"
                min={1}
                max={60}
                className="hud-input font-mono"
                value={settings.pomodoroShortBreakMinutes}
                onChange={(e) =>
                  updateSettings({
                    pomodoroShortBreakMinutes: Math.max(1, Math.min(60, Number.parseInt(e.target.value, 10) || 5)),
                  })
                }
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Long Break (min)</label>
              <input
                type="number"
                min={1}
                max={90}
                className="hud-input font-mono"
                value={settings.pomodoroLongBreakMinutes}
                onChange={(e) =>
                  updateSettings({
                    pomodoroLongBreakMinutes: Math.max(1, Math.min(90, Number.parseInt(e.target.value, 10) || 15)),
                  })
                }
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Rounds / Cycle</label>
              <input
                type="number"
                min={1}
                max={12}
                className="hud-input font-mono"
                value={settings.pomodoroRoundsBeforeLongBreak}
                onChange={(e) =>
                  updateSettings({
                    pomodoroRoundsBeforeLongBreak: Math.max(1, Math.min(12, Number.parseInt(e.target.value, 10) || 4)),
                  })
                }
              />
            </div>
          </div>
          <div className="divide-y divide-white/[0.06]">
            <ToggleRow
              label="Auto-start breaks"
              checked={settings.autoStartBreaks}
              onChange={(v) => updateSettings({ autoStartBreaks: v })}
            />
            <ToggleRow
              label="Auto-start next focus"
              checked={settings.autoStartFocus}
              onChange={(v) => updateSettings({ autoStartFocus: v })}
            />
          </div>
        </Card>

        <Card>
          <h2 className="flex items-center gap-2 text-base font-bold text-zinc-100 mb-3">
            <Zap className="h-5 w-5 text-amber-400" />
            XP Rewards Config
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Focus XP / min</label>
              <input
                type="number"
                min={1}
                max={50}
                className="hud-input font-mono"
                value={settings.xpPerFocusMinute}
                onChange={(e) =>
                  updateSettings({
                    xpPerFocusMinute: Math.max(1, Math.min(50, Number.parseInt(e.target.value, 10) || 4)),
                  })
                }
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Daily Streak Bonus</label>
              <input
                type="number"
                min={0}
                max={500}
                className="hud-input font-mono"
                value={settings.streakDailyBonusXp}
                onChange={(e) =>
                  updateSettings({
                    streakDailyBonusXp: Math.max(0, Math.min(500, Number.parseInt(e.target.value, 10) || 0)),
                  })
                }
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Default Daily XP</label>
              <input
                type="number"
                min={5}
                max={1000}
                className="hud-input font-mono"
                value={settings.defaultDailyMissionXp}
                onChange={(e) =>
                  updateSettings({
                    defaultDailyMissionXp: Math.max(5, Math.min(1000, Number.parseInt(e.target.value, 10) || 40)),
                  })
                }
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Default Weekly XP</label>
              <input
                type="number"
                min={10}
                max={2000}
                className="hud-input font-mono"
                value={settings.defaultWeeklyMissionXp}
                onChange={(e) =>
                  updateSettings({
                    defaultWeeklyMissionXp: Math.max(10, Math.min(2000, Number.parseInt(e.target.value, 10) || 120)),
                  })
                }
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs text-zinc-400 mb-1">Default Custom Mission XP</label>
              <input
                type="number"
                min={5}
                max={2000}
                className="hud-input font-mono"
                value={settings.defaultCustomMissionXp}
                onChange={(e) =>
                  updateSettings({
                    defaultCustomMissionXp: Math.max(5, Math.min(2000, Number.parseInt(e.target.value, 10) || 60)),
                  })
                }
              />
            </div>
          </div>
        </Card>
      </div>

      {/* Data Management */}
      <Card>
        <h2 className="flex items-center gap-2 text-base font-bold text-zinc-100 mb-4">
          <Database className="h-5 w-5 text-accent-bright" />
          Local Data Management (IndexedDB)
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-5">
          {[
            { label: 'Subjects', count: subjects.length },
            { label: 'Missions', count: missions.length },
            { label: 'Completions', count: missionCompletions.length },
            { label: 'Focus Logs', count: focusSessions.length },
            { label: 'Events', count: calendarEvents.length },
            { label: 'Gaming Logs', count: gamingSessions.length },
            { label: 'XP Ledger', count: xpLedger.length },
            { label: 'Badges', count: achievements.length },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-white/[0.06] bg-black/30 px-3 py-2 text-center"
            >
              <div className="font-mono text-lg font-black text-white tabular-nums">{stat.count}</div>
              <div className="text-[10px] uppercase tracking-wider text-zinc-500">{stat.label}</div>
            </div>
          ))}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={handleFileChange}
        />

        {importError && (
          <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-200 space-y-1.5">
            <div className="flex items-center gap-2 font-bold">
              <AlertTriangle className="h-4 w-4 text-rose-400" />
              {importError.error}
            </div>
            {importError.details && importError.details.length > 0 && (
              <ul className="list-disc pl-5 text-rose-300/90 font-mono text-[11px] space-y-0.5">
                {importError.details.map((d, idx) => (
                  <li key={idx}>{d}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <Button variant="primary" onClick={exportBackup}>
            <Download className="h-4 w-4" />
            Export JSON Backup
          </Button>
          <Button variant="secondary" onClick={() => fileInputRef.current?.click()}>
            <Upload className="h-4 w-4" />
            Import & Validate Backup
          </Button>
          <Button variant="danger" onClick={() => setResetOpen(true)} className="sm:ml-auto">
            <ShieldAlert className="h-4 w-4" />
            Reset Progress
          </Button>
        </div>
        <p className="mt-3 text-[11px] text-zinc-500">
          All study data is saved automatically to your browser's local IndexedDB database. Export backups periodically for extra safety.
        </p>
      </Card>

      {/* Import Backup Preview Modal */}
      <Modal
        open={Boolean(importPreview)}
        onClose={() => setImportPreview(null)}
        title="Restore Backup Preview"
        subtitle="Backup file passed strict schema validation."
        footer={
          <>
            <Button variant="ghost" onClick={() => setImportPreview(null)} disabled={importing}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleConfirmImport} disabled={importing}>
              <RefreshCw className={`h-4 w-4 ${importing ? 'animate-spin' : ''}`} />
              {importing ? 'Restoring...' : 'Restore Backup'}
            </Button>
          </>
        }
      >
        {importPreview && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 rounded-xl border border-accent/35 bg-accent/10 px-3 py-2 text-xs text-accent-bright">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Valid Studyverse backup for <strong>{importPreview.summary.username}</strong> (
              {new Date(importPreview.summary.exportedAt).toLocaleString()})
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs font-mono">
              <div className="rounded-lg bg-black/30 p-2 border border-white/[0.06]">
                Subjects: <strong>{importPreview.summary.subjects}</strong>
              </div>
              <div className="rounded-lg bg-black/30 p-2 border border-white/[0.06]">
                Missions: <strong>{importPreview.summary.missions}</strong>
              </div>
              <div className="rounded-lg bg-black/30 p-2 border border-white/[0.06]">
                Sessions: <strong>{importPreview.summary.focusSessions}</strong>
              </div>
              <div className="rounded-lg bg-black/30 p-2 border border-white/[0.06]">
                Events: <strong>{importPreview.summary.calendarEvents}</strong>
              </div>
              <div className="rounded-lg bg-black/30 p-2 border border-white/[0.06]">
                Gaming: <strong>{importPreview.summary.gamingSessions}</strong>
              </div>
              <div className="rounded-lg bg-black/30 p-2 border border-white/[0.06]">
                Total XP: <strong className="text-accent-bright">{importPreview.summary.totalXp}</strong>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-zinc-400">Import Mode</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setImportMode('replace')}
                  className={`rounded-xl border p-2.5 text-left text-xs transition-all ${
                    importMode === 'replace'
                      ? 'border-accent/55 bg-accent/15 text-accent-bright'
                      : 'border-white/10 bg-black/30 text-zinc-300'
                  }`}
                >
                  <div className="font-bold">Replace All</div>
                  <div className="text-[11px] text-zinc-400">Overwrites existing data cleanly.</div>
                </button>
                <button
                  type="button"
                  onClick={() => setImportMode('merge')}
                  className={`rounded-xl border p-2.5 text-left text-xs transition-all ${
                    importMode === 'merge'
                      ? 'border-accent/55 bg-accent/15 text-accent-bright'
                      : 'border-white/10 bg-black/30 text-zinc-300'
                  }`}
                >
                  <div className="font-bold">Merge</div>
                  <div className="text-[11px] text-zinc-400">Adds/updates records by ID.</div>
                </button>
              </div>
            </div>

            {importPreview.data.settings && (
              <ToggleRow
                label="Also restore saved settings"
                description="Applies theme, timer, and XP configuration from backup."
                checked={importApplySettings}
                onChange={setImportApplySettings}
              />
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={async () => {
          await resetAllData(true);
        }}
        title="Reset All Progress"
        message="This permanently deletes all subjects, missions, focus sessions, calendar events, gaming logs, XP history, and achievements from local IndexedDB storage. Your theme and timer preferences will be kept. Export a backup first if you want to keep your records."
        confirmLabel="Erase Everything"
        requireText="RESET"
      />
    </div>
  );
};

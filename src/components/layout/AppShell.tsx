import React, { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Download,
  Flame,
  Gamepad2,
  LayoutDashboard,
  Menu,
  Settings,
  Swords,
  Timer,
  Trophy,
  X,
} from 'lucide-react';
import { useStudyverse } from '../../context/StudyverseContext';
import { formatSecondsClock } from '../../lib/dates';
import type { NavRoute } from '../../types/models';
import { ProgressBar } from '../ui/ProgressBar';
import { SubjectIcon } from '../ui/SubjectIcon';

interface NavItem {
  id: NavRoute;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'focus', label: 'Focus System', shortLabel: 'Focus', icon: Timer },
  { id: 'missions', label: 'Missions', shortLabel: 'Missions', icon: Swords },
  { id: 'subjects', label: 'Subjects', shortLabel: 'Subjects', icon: BookOpen },
  { id: 'calendar', label: 'Calendar', shortLabel: 'Calendar', icon: CalendarDays },
  { id: 'analytics', label: 'Analytics', shortLabel: 'Stats', icon: BarChart3 },
  { id: 'progression', label: 'Progression', shortLabel: 'RPG', icon: Trophy },
  { id: 'gaming', label: 'Gaming Tracker', shortLabel: 'Gaming', icon: Gamepad2 },
  { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
];

const MOBILE_PRIMARY_IDS: NavRoute[] = ['dashboard', 'focus', 'missions', 'subjects'];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    route,
    setRoute,
    profile,
    progression,
    timerState,
    timerDisplay,
    settings,
    updateSettings,
    canInstallPwa,
    installPwa,
  } = useStudyverse();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const collapsed = settings.sidebarCollapsed;
  const isTimerActive = timerState.status === 'running' || timerState.status === 'paused';
  const liveClockSec =
    timerState.mode === 'stopwatch'
      ? Math.floor(timerDisplay.elapsedMs / 1000)
      : Math.ceil(timerDisplay.remainingMs / 1000);

  const handleNav = (id: NavRoute) => {
    setRoute(id);
    setMobileMenuOpen(false);
  };

  const currentNav = NAV_ITEMS.find((n) => n.id === route) ?? NAV_ITEMS[0];

  return (
    <div className="relative z-10 min-h-screen flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 z-30 border-r border-accent/15 bg-[#040807]/90 backdrop-blur-xl transition-all duration-200 ${
          collapsed ? 'lg:w-[78px]' : 'lg:w-[258px]'
        }`}
      >
        {/* Brand */}
        <div className="flex items-center justify-between px-4 h-16 border-b border-white/[0.06]">
          <button
            type="button"
            onClick={() => handleNav('dashboard')}
            className="flex items-center gap-2.5 min-w-0 group"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-accent/45 bg-accent/15 text-accent-bright shadow-glow group-hover:scale-105 transition-transform">
              <svg viewBox="0 0 32 32" className="h-5 w-5" fill="none">
                <path
                  d="M16 3 L28 10 L28 22 L16 29 L4 22 L4 10 Z"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
                <path
                  d="M11 12.5 L16 9.5 L21 12.5 L16 16 L11 19.5 L16 22.5 L21 19.5"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            {!collapsed && (
              <div className="text-left min-w-0">
                <div className="text-sm font-black tracking-[0.14em] text-zinc-100 truncate">
                  STUDY<span className="text-accent-bright">VERSE</span>
                </div>
                <div className="text-[10px] font-mono uppercase tracking-[0.18em] text-zinc-500">
                  RPG Productivity
                </div>
              </div>
            )}
          </button>
          <button
            type="button"
            onClick={() => updateSettings({ sidebarCollapsed: !collapsed })}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="rounded-lg p-1.5 text-zinc-500 hover:text-zinc-200 hover:bg-white/5 transition-colors"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        {/* Player Card */}
        <div className={`px-3 pt-3 pb-2 ${collapsed ? 'flex justify-center' : ''}`}>
          {collapsed ? (
            <button
              type="button"
              onClick={() => handleNav('progression')}
              title={`${profile.username} • Lv ${progression.level}`}
              className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-accent/35 bg-accent/10 text-accent-bright"
            >
              <SubjectIcon name={profile.avatarIcon} className="h-5 w-5" style={{ color: profile.avatarColor }} />
              <span className="absolute -bottom-1 -right-1 rounded-md bg-accent px-1 text-[9px] font-black text-obsidian-950 font-mono">
                {progression.level}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleNav('progression')}
              className="w-full text-left rounded-xl border border-accent/20 bg-white/[0.025] p-3 hover:border-accent/40 transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                  style={{
                    borderColor: `${profile.avatarColor}66`,
                    backgroundColor: `${profile.avatarColor}1c`,
                    color: profile.avatarColor,
                  }}
                >
                  <SubjectIcon name={profile.avatarIcon} className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-bold text-zinc-100">{profile.username}</span>
                    <span className="shrink-0 rounded-md bg-accent/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-accent-bright border border-accent/30">
                      LV {progression.level}
                    </span>
                  </div>
                  <div className="text-[11px] text-zinc-400 truncate">{progression.title}</div>
                </div>
              </div>
              <div className="mt-2.5 space-y-1">
                <ProgressBar value={progression.progressPercent} height="xs" label="Level XP progress" />
                <div className="flex justify-between font-mono text-[10px] text-zinc-500 tabular-nums">
                  <span>{progression.currentLevelXp} XP</span>
                  <span>{progression.nextLevelXp} XP</span>
                </div>
              </div>
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-1" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                title={collapsed ? item.label : undefined}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                  collapsed ? 'justify-center px-0' : ''
                } ${
                  active
                    ? 'bg-accent/15 text-accent-bright border border-accent/35 shadow-[0_0_20px_-8px_rgb(var(--accent-rgb)/0.6)]'
                    : 'text-zinc-400 border border-transparent hover:text-zinc-100 hover:bg-white/[0.04]'
                }`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
                {!collapsed && item.id === 'focus' && isTimerActive && (
                  <span className="ml-auto font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-accent/20 text-accent-bright tabular-nums animate-pulse-slow">
                    {formatSecondsClock(liveClockSec)}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom sidebar status */}
        <div className="p-3 border-t border-white/[0.06] space-y-2">
          {canInstallPwa && (
            <button
              type="button"
              onClick={installPwa}
              className={`w-full flex items-center justify-center gap-2 rounded-xl border border-accent/35 bg-accent/10 px-3 py-2 text-xs font-semibold text-accent-bright hover:bg-accent/20 transition-colors ${
                collapsed ? 'px-0' : ''
              }`}
              title="Install STUDYVERSE App"
            >
              <Download className="h-4 w-4 shrink-0" />
              {!collapsed && <span>Install App</span>}
            </button>
          )}
          {!collapsed && (
            <div className="flex items-center justify-between px-2 py-1 text-xs text-zinc-400">
              <span className="inline-flex items-center gap-1.5">
                <Flame className="h-3.5 w-3.5 text-amber-400" />
                Streak
              </span>
              <span className="font-mono font-bold text-zinc-100 tabular-nums">
                {progression.currentStreak}d
              </span>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ${
          collapsed ? 'lg:pl-[78px]' : 'lg:pl-[258px]'
        }`}
      >
        {/* Top HUD Header */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 h-14 sm:h-16 px-4 sm:px-6 border-b border-white/[0.06] bg-[#040807]/80 backdrop-blur-xl safe-top">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => handleNav('dashboard')}
              className="lg:hidden flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-accent/40 bg-accent/15 text-accent-bright"
              aria-label="STUDYVERSE Home"
            >
              <svg viewBox="0 0 32 32" className="h-4 w-4" fill="none">
                <path d="M16 3 L28 10 L28 22 L16 29 L4 22 L4 10 Z" stroke="currentColor" strokeWidth="2.5" />
                <path d="M11 12.5 L16 9.5 L21 12.5 L16 16 L11 19.5 L16 22.5 L21 19.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-bold tracking-tight text-zinc-100 truncate">
                {currentNav.label}
              </div>
              <div className="hidden sm:block text-[11px] font-mono text-zinc-500">
                LOCAL-FIRST • OFFLINE READY
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {isTimerActive && route !== 'focus' && (
              <button
                type="button"
                onClick={() => handleNav('focus')}
                className="inline-flex items-center gap-1.5 rounded-full border border-accent/50 bg-accent/15 px-3 py-1 font-mono text-xs font-bold text-accent-bright shadow-glow tabular-nums"
              >
                <span className={`h-2 w-2 rounded-full bg-accent-bright ${timerState.status === 'running' ? 'animate-pulse' : ''}`} />
                {formatSecondsClock(liveClockSec)}
              </button>
            )}
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/25 bg-amber-500/10 px-2.5 py-1 font-mono text-xs font-semibold text-amber-300 tabular-nums">
              <Flame className="h-3.5 w-3.5" />
              {progression.currentStreak}d
            </div>
            <button
              type="button"
              onClick={() => handleNav('progression')}
              className="hidden sm:inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 font-mono text-xs font-bold text-accent-bright hover:bg-accent/20 transition-colors tabular-nums"
            >
              <span>LV {progression.level}</span>
              <span className="text-zinc-500">•</span>
              <span>{progression.totalXp} XP</span>
            </button>
            {canInstallPwa && (
              <button
                type="button"
                onClick={installPwa}
                className="lg:hidden inline-flex items-center justify-center h-8 w-8 rounded-lg border border-accent/40 bg-accent/15 text-accent-bright"
                aria-label="Install app"
              >
                <Download className="h-4 w-4" />
              </button>
            )}
          </div>
        </header>

        {/* Page Container */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-3.5 sm:px-6 py-4 sm:py-6 pb-24 lg:pb-10">
          <div key={route} className="animate-fade-in">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-accent/15 bg-[#040807]/95 backdrop-blur-xl safe-bottom"
        aria-label="Mobile navigation"
      >
        <div className="grid grid-cols-5 h-16">
          {MOBILE_PRIMARY_IDS.map((id) => {
            const item = NAV_ITEMS.find((n) => n.id === id)!;
            const Icon = item.icon;
            const active = route === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNav(id)}
                className={`relative flex flex-col items-center justify-center gap-1 transition-colors ${
                  active ? 'text-accent-bright' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                {active && (
                  <span className="absolute top-0 h-0.5 w-8 rounded-full bg-accent-bright shadow-[0_0_10px_rgb(var(--accent-bright-rgb))]" />
                )}
                <Icon className="h-5 w-5" />
                <span className="text-[10px] font-medium">{item.shortLabel}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className={`relative flex flex-col items-center justify-center gap-1 transition-colors ${
              !MOBILE_PRIMARY_IDS.includes(route) ? 'text-accent-bright' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            {!MOBILE_PRIMARY_IDS.includes(route) && (
              <span className="absolute top-0 h-0.5 w-8 rounded-full bg-accent-bright shadow-[0_0_10px_rgb(var(--accent-bright-rgb))]" />
            )}
            <Menu className="h-5 w-5" />
            <span className="text-[10px] font-medium">More</span>
          </button>
        </div>
      </nav>

      {/* Mobile More Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end animate-fade-in">
          <div
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 rounded-t-3xl border-t border-accent/30 bg-[#060c0a] p-5 safe-bottom animate-slide-up">
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="text-sm font-bold text-zinc-100">{profile.username}</div>
                <div className="text-xs font-mono text-accent-bright">
                  LV {progression.level} • {progression.title} • {progression.totalXp} XP
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-2 text-zinc-400 hover:bg-white/10"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {NAV_ITEMS.filter((i) => !MOBILE_PRIMARY_IDS.includes(i.id)).map((item) => {
                const Icon = item.icon;
                const active = route === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`flex flex-col items-center gap-2 rounded-2xl border p-3.5 transition-colors ${
                      active
                        ? 'border-accent/45 bg-accent/15 text-accent-bright'
                        : 'border-white/[0.08] bg-white/[0.03] text-zinc-300 hover:border-accent/30'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    <span className="text-xs font-medium text-center">{item.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

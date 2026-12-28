import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Clock, Flame, Gamepad2, Swords, Timer } from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { useStudyverse } from '../context/StudyverseContext';
import {
  buildActivityHeatmap,
  buildDailySeries,
  buildMonthlySeries,
  buildSubjectBreakdown,
  buildWeeklySeries,
} from '../lib/analytics';
import { formatMinutes, formatShortDate } from '../lib/dates';

type RangeMode = 'daily' | 'weekly' | 'monthly';

export const AnalyticsPage: React.FC = () => {
  const {
    focusSessions,
    missionCompletions,
    gamingSessions,
    subjects,
    studyTotals,
    progression,
    todayKey,
  } = useStudyverse();

  const [range, setRange] = useState<RangeMode>('daily');

  const chartData = useMemo(() => {
    if (range === 'daily') return buildDailySeries(14, focusSessions, missionCompletions, gamingSessions, todayKey);
    if (range === 'weekly') return buildWeeklySeries(10, focusSessions, missionCompletions, gamingSessions, todayKey);
    return buildMonthlySeries(6, focusSessions, missionCompletions, gamingSessions, todayKey);
  }, [range, focusSessions, missionCompletions, gamingSessions, todayKey]);

  const subjectBreakdown = useMemo(
    () => buildSubjectBreakdown(subjects, focusSessions),
    [subjects, focusSessions],
  );

  const heatmap = useMemo(
    () => buildActivityHeatmap(14, focusSessions, missionCompletions, todayKey),
    [focusSessions, missionCompletions, todayKey],
  );

  const totalGamingMinutes = useMemo(
    () => gamingSessions.reduce((s, g) => s + g.durationMinutes, 0),
    [gamingSessions],
  );

  const hasAnyData = focusSessions.length > 0 || missionCompletions.length > 0 || gamingSessions.length > 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">Analytics</h1>
          <p className="text-xs sm:text-sm text-zinc-400">
            Real-time statistics derived strictly from your locally stored study and mission logs.
          </p>
        </div>
        <div className="inline-flex rounded-xl border border-white/10 bg-black/40 p-1">
          {(['daily', 'weekly', 'monthly'] as RangeMode[]).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider transition-all ${
                range === r
                  ? 'bg-accent text-obsidian-950 shadow-glow'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Summary KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-zinc-400">
            <Clock className="h-3.5 w-3.5 text-accent-bright" />
            Total Study
          </div>
          <div className="font-mono text-2xl font-black text-white tabular-nums">
            {formatMinutes(studyTotals.totalMinutes)}
          </div>
          <div className="text-[11px] font-mono text-zinc-500">
            Avg {formatMinutes(studyTotals.averageSessionMinutes)} / session
          </div>
        </Card>
        <Card className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-zinc-400">
            <Timer className="h-3.5 w-3.5 text-cyan-400" />
            Focus Sessions
          </div>
          <div className="font-mono text-2xl font-black text-white tabular-nums">
            {studyTotals.totalSessions}
          </div>
          <div className="text-[11px] font-mono text-zinc-500">
            This month: {formatMinutes(studyTotals.monthMinutes)}
          </div>
        </Card>
        <Card className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-zinc-400">
            <Swords className="h-3.5 w-3.5 text-violet-400" />
            Completed Missions
          </div>
          <div className="font-mono text-2xl font-black text-white tabular-nums">
            {missionCompletions.length}
          </div>
          <div className="text-[11px] font-mono text-zinc-500">
            {progression.totalXp.toLocaleString()} total XP
          </div>
        </Card>
        <Card className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-zinc-400">
            <Flame className="h-3.5 w-3.5 text-amber-400" />
            Active Days
          </div>
          <div className="font-mono text-2xl font-black text-white tabular-nums">
            {progression.activeDates.size}
          </div>
          <div className="text-[11px] font-mono text-zinc-500">
            Best streak: {progression.longestStreak}d
          </div>
        </Card>
      </div>

      {!hasAnyData ? (
        <EmptyState
          icon={<BarChart3 className="h-6 w-6" />}
          title="No analytics data recorded yet"
          description="STUDYVERSE never shows fake charts. Complete a focus session, finish a mission, or log a gaming session to see live visual analytics."
        />
      ) : (
        <>
          {/* Study Time Bar Chart */}
          <Card glow>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h2 className="text-base font-bold text-zinc-100 capitalize">{range} Study Time (minutes)</h2>
              <Badge variant="accent">
                {range === 'daily' ? 'Last 14 days' : range === 'weekly' ? 'Last 10 weeks' : 'Last 6 months'}
              </Badge>
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="label" stroke="#71717a" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#71717a" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip
                    cursor={{ fill: 'rgba(16,185,129,0.08)' }}
                    contentStyle={{
                      backgroundColor: '#060c0a',
                      border: '1px solid rgba(16,185,129,0.35)',
                      borderRadius: '12px',
                      color: '#f4f4f5',
                      fontSize: '12px',
                    }}
                    formatter={(val: unknown, name: unknown) => {
                      const num = Number(val) || 0;
                      if (name === 'minutes') return [`${formatMinutes(num)}`, 'Study Time'];
                      if (name === 'gamingMinutes') return [`${formatMinutes(num)}`, 'Gaming'];
                      return [num, String(name)];
                    }}
                  />
                  <Bar dataKey="minutes" fill="rgb(var(--accent-bright-rgb))" radius={[6, 6, 0, 0]} maxBarSize={38} />
                  {totalGamingMinutes > 0 && (
                    <Bar dataKey="gamingMinutes" fill="#f43f5e" radius={[6, 6, 0, 0]} maxBarSize={38} />
                  )}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Missions Completed Chart + Subject Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card>
              <h2 className="text-base font-bold text-zinc-100 mb-4">Missions Completed</h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                    <XAxis dataKey="label" stroke="#71717a" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis stroke="#71717a" fontSize={11} allowDecimals={false} tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#060c0a',
                        border: '1px solid rgba(16,185,129,0.35)',
                        borderRadius: '12px',
                        color: '#f4f4f5',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="missions" name="Missions" fill="#38bdf8" radius={[6, 6, 0, 0]} maxBarSize={34} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card>
              <h2 className="text-base font-bold text-zinc-100 mb-4">Subject-Wise Study Time</h2>
              {subjectBreakdown.length === 0 ? (
                <EmptyState
                  compact
                  icon={<BarChart3 className="h-5 w-5" />}
                  title="No subject study data yet"
                  description="Record focus sessions linked to subjects to visualize distribution."
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={subjectBreakdown}
                          dataKey="minutes"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={48}
                          outerRadius={80}
                          paddingAngle={3}
                        >
                          {subjectBreakdown.map((entry) => (
                            <Cell key={entry.id} fill={entry.color} stroke="rgba(0,0,0,0.6)" />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#060c0a',
                            border: '1px solid rgba(16,185,129,0.35)',
                            borderRadius: '12px',
                            color: '#f4f4f5',
                            fontSize: '12px',
                          }}
                          formatter={(val: unknown) => [formatMinutes(Number(val) || 0), 'Time']}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                    {subjectBreakdown.map((item) => (
                      <div key={item.id} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-2 text-zinc-200 truncate">
                            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
                            <span className="truncate">{item.name}</span>
                          </span>
                          <span className="font-mono font-semibold text-zinc-300 tabular-nums shrink-0 ml-2">
                            {formatMinutes(item.minutes)} ({item.sharePercent}%)
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${item.sharePercent}%`, backgroundColor: item.color }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          </div>

          {/* Streak Heatmap */}
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-bold text-zinc-100">Streak & Activity Heatmap</h2>
                <p className="text-xs text-zinc-400">Last 14 weeks of real focus sessions and completed missions.</p>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-500">
                <span>Less</span>
                {[0, 1, 2, 3, 4].map((lv) => (
                  <span
                    key={lv}
                    className="h-3 w-3 rounded-sm border border-white/[0.06]"
                    style={{
                      backgroundColor:
                        lv === 0
                          ? 'rgba(255,255,255,0.04)'
                          : `rgb(var(--accent-rgb) / ${[0, 0.25, 0.48, 0.72, 1][lv]})`,
                    }}
                  />
                ))}
                <span>More</span>
              </div>
            </div>
            <div className="overflow-x-auto pb-2">
              <div className="grid grid-flow-col grid-rows-7 gap-1.5 w-max">
                {heatmap.map((cell) => (
                  <div
                    key={cell.dateKey}
                    title={`${formatShortDate(cell.dateKey)}: ${formatMinutes(cell.minutes)} • ${cell.missions} mission${cell.missions === 1 ? '' : 's'}`}
                    className="h-4 w-4 rounded-[4px] border border-white/[0.05] transition-transform hover:scale-125"
                    style={{
                      backgroundColor:
                        cell.intensity === 0
                          ? 'rgba(255,255,255,0.04)'
                          : `rgb(var(--accent-rgb) / ${[0, 0.28, 0.5, 0.75, 1][cell.intensity]})`,
                    }}
                  />
                ))}
              </div>
            </div>
          </Card>

          {/* Study vs Gaming Balance */}
          {totalGamingMinutes > 0 && (
            <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-500/15 border border-rose-500/35 text-rose-400">
                  <Gamepad2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-zinc-100">Study vs Gaming Balance (All-Time)</h3>
                  <p className="text-xs text-zinc-400">
                    Study: <span className="font-mono text-accent-bright font-semibold">{formatMinutes(studyTotals.totalMinutes)}</span>
                    {' • '}
                    Gaming: <span className="font-mono text-rose-300 font-semibold">{formatMinutes(totalGamingMinutes)}</span>
                  </p>
                </div>
              </div>
              <div className="font-mono text-sm font-bold text-zinc-100 tabular-nums">
                Ratio:{' '}
                <span className="text-accent-bright">
                  {(studyTotals.totalMinutes / Math.max(1, totalGamingMinutes)).toFixed(2)} : 1
                </span>
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
};

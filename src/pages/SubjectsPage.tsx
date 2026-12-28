import React, { useMemo, useState } from 'react';
import { BookOpen, Clock, Pencil, Play, Plus, Trash2, Trophy } from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { ProgressBar } from '../components/ui/ProgressBar';
import { SubjectIcon } from '../components/ui/SubjectIcon';
import { useStudyverse } from '../context/StudyverseContext';
import { formatMinutes, formatShortDate } from '../lib/dates';
import {
  SUBJECT_COLORS,
  SUBJECT_ICON_OPTIONS,
  type Subject,
  type SubjectIconName,
} from '../types/models';

export const SubjectsPage: React.FC = () => {
  const {
    subjectStats,
    focusSessions,
    missionCompletions,
    saveSubject,
    removeSubject,
    startFocusForSubject,
  } = useStudyverse();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Subject | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Subject | null>(null);

  // Form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState<SubjectIconName>('BookOpen');
  const [color, setColor] = useState<string>('#10b981');
  const [targetHours, setTargetHours] = useState('5');
  const [formError, setFormError] = useState('');

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setIcon('BookOpen');
    setColor('#10b981');
    setTargetHours('5');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (subject: Subject) => {
    setEditing(subject);
    setName(subject.name);
    setDescription(subject.description);
    setIcon(subject.icon);
    setColor(subject.color);
    setTargetHours(String(Math.round((subject.targetWeeklyMinutes / 60) * 10) / 10));
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!name.trim()) {
      setFormError('Subject name is required.');
      return;
    }
    const hrs = Math.max(0, Number.parseFloat(targetHours) || 0);
    await saveSubject({
      id: editing?.id,
      name: name.trim(),
      description: description.trim(),
      icon,
      color,
      targetWeeklyMinutes: Math.round(hrs * 60),
    });
    setModalOpen(false);
  };

  const detailStat = useMemo(
    () => (detailId ? subjectStats.find((s) => s.subject.id === detailId) ?? null : null),
    [detailId, subjectStats],
  );

  const detailSessions = useMemo(
    () => (detailId ? focusSessions.filter((s) => s.subjectId === detailId).slice(0, 20) : []),
    [detailId, focusSessions],
  );

  const detailMissions = useMemo(
    () => (detailId ? missionCompletions.filter((c) => c.subjectId === detailId).slice(0, 15) : []),
    [detailId, missionCompletions],
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">Subjects</h1>
          <p className="text-xs sm:text-sm text-zinc-400">
            Track individual mastery, XP levels, weekly targets, and full history per subject.
          </p>
        </div>
        <Button variant="primary" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          New Subject
        </Button>
      </div>

      {subjectStats.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="Build your knowledge arsenal"
          description="Create custom subjects with icons, colors, and weekly hour targets. Every focus session and mission you link feeds directly into subject XP."
          actionLabel="Create First Subject"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {subjectStats.map((stat) => {
            const targetPct =
              stat.subject.targetWeeklyMinutes > 0
                ? Math.min(100, Math.round((stat.weekMinutes / stat.subject.targetWeeklyMinutes) * 100))
                : null;
            return (
              <Card
                key={stat.subject.id}
                interactive
                className="flex flex-col gap-4 cursor-pointer"
                onClick={() => setDetailId(stat.subject.id)}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border"
                      style={{
                        borderColor: `${stat.subject.color}66`,
                        backgroundColor: `${stat.subject.color}1c`,
                        color: stat.subject.color,
                        boxShadow: `0 0 22px -8px ${stat.subject.color}99`,
                      }}
                    >
                      <SubjectIcon name={stat.subject.icon} className="h-6 w-6" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-zinc-100 truncate">{stat.subject.name}</h3>
                      <div className="mt-0.5 flex items-center gap-2 font-mono text-xs text-zinc-400">
                        <span style={{ color: stat.subject.color }} className="font-bold">
                          LV {stat.level}
                        </span>
                        <span>•</span>
                        <span className="tabular-nums">{stat.xp} XP</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => startFocusForSubject(stat.subject.id)}
                      title={`Start focus session for ${stat.subject.name}`}
                      aria-label={`Focus ${stat.subject.name}`}
                    >
                      <Play className="h-4 w-4 text-accent-bright" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEdit(stat.subject)}
                      aria-label={`Edit ${stat.subject.name}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeleteTarget(stat.subject)}
                      aria-label={`Delete ${stat.subject.name}`}
                    >
                      <Trash2 className="h-4 w-4 text-rose-400" />
                    </Button>
                  </div>
                </div>

                {stat.subject.description && (
                  <p className="text-xs text-zinc-400 line-clamp-2">{stat.subject.description}</p>
                )}

                <div className="space-y-1.5">
                  <div className="flex justify-between font-mono text-[11px] text-zinc-400 tabular-nums">
                    <span>Mastery Progress</span>
                    <span>
                      {stat.currentLevelXp} / {stat.nextLevelXp} XP
                    </span>
                  </div>
                  <ProgressBar value={stat.progressPercent} color={stat.subject.color} height="sm" />
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/[0.06] text-center">
                  <div>
                    <div className="font-mono text-sm font-bold text-white tabular-nums">
                      {formatMinutes(stat.totalMinutes)}
                    </div>
                    <div className="text-[10px] uppercase tracking-wider text-zinc-500">Total</div>
                  </div>
                  <div>
                    <div className="font-mono text-sm font-bold text-white tabular-nums">
                      {stat.sessionCount}
                    </div>
                    <div className="text-[10px] uppercase tracking-wider text-zinc-500">Sessions</div>
                  </div>
                  <div>
                    <div className="font-mono text-sm font-bold text-white tabular-nums">
                      {stat.completedMissions}
                    </div>
                    <div className="text-[10px] uppercase tracking-wider text-zinc-500">Missions</div>
                  </div>
                </div>

                {targetPct !== null && (
                  <div className="space-y-1 rounded-xl bg-black/30 p-2.5 border border-white/[0.05]">
                    <div className="flex justify-between text-[11px] font-mono tabular-nums">
                      <span className="text-zinc-400">Weekly target</span>
                      <span className="text-zinc-200">
                        {formatMinutes(stat.weekMinutes)} / {formatMinutes(stat.subject.targetWeeklyMinutes)} ({targetPct}%)
                      </span>
                    </div>
                    <ProgressBar value={targetPct} color={stat.subject.color} height="xs" />
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Create / Edit Subject Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Subject' : 'Create Subject'}
        subtitle="Customize name, icon, color, and weekly study goal."
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={() => handleSubmit()}>
              {editing ? 'Save Changes' : 'Create Subject'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {formError}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Subject Name *</label>
            <input
              type="text"
              className="hud-input"
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Linear Algebra, Systems Programming..."
              autoFocus
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Description</label>
            <textarea
              className="hud-input min-h-[70px] resize-y"
              maxLength={400}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Goals, topics, or textbook notes..."
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Weekly Target (hours)</label>
            <input
              type="number"
              step="0.5"
              min="0"
              max="100"
              className="hud-input font-mono"
              value={targetHours}
              onChange={(e) => setTargetHours(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-2">Color Theme</label>
            <div className="flex flex-wrap gap-2">
              {SUBJECT_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setColor(c.hex)}
                  aria-label={c.label}
                  title={c.label}
                  className={`h-8 w-8 rounded-xl border-2 transition-transform ${
                    color === c.hex ? 'scale-110 border-white' : 'border-transparent hover:scale-105'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-2">Icon</label>
            <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
              {SUBJECT_ICON_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setIcon(opt)}
                  aria-label={opt}
                  className={`flex h-10 w-full items-center justify-center rounded-xl border transition-all ${
                    icon === opt
                      ? 'border-white bg-white/10 scale-105'
                      : 'border-white/10 bg-black/30 text-zinc-400 hover:border-white/30'
                  }`}
                  style={icon === opt ? { color } : undefined}
                >
                  <SubjectIcon name={opt} className="h-4 w-4" />
                </button>
              ))}
            </div>
          </div>
        </form>
      </Modal>

      {/* Subject Progress History Drawer/Modal */}
      <Modal
        open={Boolean(detailStat)}
        onClose={() => setDetailId(null)}
        title={detailStat?.subject.name ?? 'Subject History'}
        subtitle={
          detailStat
            ? `Level ${detailStat.level} • ${detailStat.xp} XP • ${formatMinutes(detailStat.totalMinutes)} total`
            : undefined
        }
        size="lg"
        footer={
          detailStat && (
            <>
              <Button
                variant="secondary"
                onClick={() => {
                  const sub = detailStat.subject;
                  setDetailId(null);
                  openEdit(sub);
                }}
              >
                <Pencil className="h-4 w-4" />
                Edit Subject
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  const id = detailStat.subject.id;
                  setDetailId(null);
                  startFocusForSubject(id);
                }}
              >
                <Play className="h-4 w-4" />
                Start Focus
              </Button>
            </>
          )
        }
      >
        {detailStat && (
          <div className="space-y-5">
            <div className="rounded-xl border border-white/[0.08] bg-black/30 p-4 space-y-2">
              <div className="flex justify-between font-mono text-xs tabular-nums">
                <span style={{ color: detailStat.subject.color }} className="font-bold">
                  LEVEL {detailStat.level}
                </span>
                <span className="text-zinc-400">
                  {detailStat.currentLevelXp} / {detailStat.nextLevelXp} XP
                </span>
              </div>
              <ProgressBar value={detailStat.progressPercent} color={detailStat.subject.color} height="md" />
            </div>

            <div>
              <h4 className="flex items-center gap-2 text-sm font-bold text-zinc-100 mb-2.5">
                <Clock className="h-4 w-4 text-accent-bright" />
                Recent Focus Sessions ({detailSessions.length})
              </h4>
              {detailSessions.length === 0 ? (
                <p className="text-xs text-zinc-500 rounded-xl border border-dashed border-white/10 p-4 text-center">
                  No focus sessions linked to this subject yet.
                </p>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {detailSessions.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-zinc-200">
                          {formatMinutes(Math.round(s.durationSeconds / 60))}{' '}
                          <span className="text-zinc-500 font-normal">• {s.mode}</span>
                        </div>
                        {s.notes && <div className="text-zinc-400 truncate">{s.notes}</div>}
                      </div>
                      <div className="shrink-0 text-right font-mono tabular-nums">
                        <div className="text-accent-bright font-semibold">+{s.xpAwarded} XP</div>
                        <div className="text-[10px] text-zinc-500">{formatShortDate(s.localDate)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 className="flex items-center gap-2 text-sm font-bold text-zinc-100 mb-2.5">
                <Trophy className="h-4 w-4 text-amber-400" />
                Completed Missions ({detailMissions.length})
              </h4>
              {detailMissions.length === 0 ? (
                <p className="text-xs text-zinc-500 rounded-xl border border-dashed border-white/10 p-4 text-center">
                  No completed missions linked to this subject yet.
                </p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {detailMissions.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-zinc-200 truncate">{m.missionTitle}</div>
                        <div className="text-[10px] text-zinc-500 capitalize">{m.missionType}</div>
                      </div>
                      <div className="shrink-0 text-right font-mono tabular-nums">
                        <Badge variant="accent">+{m.xpAwarded} XP</Badge>
                        <div className="mt-0.5 text-[10px] text-zinc-500">{formatShortDate(m.localDate)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) await removeSubject(deleteTarget.id);
        }}
        title="Delete Subject"
        message={`Delete "${deleteTarget?.name}"? Existing focus sessions and mission completions will be preserved safely as unassigned.`}
        confirmLabel="Delete Subject"
      />
    </div>
  );
};

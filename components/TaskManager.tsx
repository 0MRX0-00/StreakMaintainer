'use client';

import { useMemo, useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  Check,
  CheckCircle2,
  ListTodo,
  Pencil,
  Plus,
  Repeat,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { DailyLog, Priority, Task } from '@/types/streak';
import { formatDisplayDate, getCompletionPercentage } from '@/lib/streakEngine';

export interface TaskManagerProps {
  todayKey: string;
  todayLog: DailyLog;
  onAddTask: (title: string, priority: Priority, isRecurring: boolean) => void;
  onToggleTask: (id: string) => void;
  onUpdateTask: (
    id: string,
    updates: Partial<Pick<Task, 'title' | 'priority'>>,
  ) => void;
  onDeleteTask: (id: string) => void;
  onToggleRecurring: (id: string) => void;
}

type FilterMode = 'all' | 'remaining' | 'completed';

const PRIORITIES: readonly Priority[] = ['Low', 'Medium', 'High'];

const PRIORITY_SHORT: Record<Priority, string> = {
  Low: 'Low',
  Medium: 'Med',
  High: 'High',
};

const PRIORITY_STYLES: Record<
  Priority,
  { pill: string; active: string; bar: string }
> = {
  Low: {
    pill: 'border-indigo-400/25 bg-indigo-500/10 text-[#818cf8]',
    active: 'border-[#818cf8]/60 bg-[#818cf8]/20 text-indigo-200',
    bar: 'bg-[#818cf8]/80',
  },
  Medium: {
    pill: 'border-[#f59e0b]/30 bg-[#f59e0b]/10 text-[#fbbf24]',
    active: 'border-[#f59e0b]/60 bg-[#f59e0b]/20 text-amber-200',
    bar: 'bg-[#f59e0b]/90',
  },
  High: {
    pill: 'border-[#f97316]/35 bg-[#f97316]/12 text-[#fb923c]',
    active: 'border-[#f97316]/65 bg-[#f97316]/22 text-orange-200',
    bar: 'bg-[#f97316]',
  },
};

const QUICK_START_HABITS: readonly { title: string; priority: Priority }[] = [
  { title: 'Drink 2L Water', priority: 'Low' },
  { title: '30m Workout', priority: 'High' },
  { title: 'Read 20 Pages', priority: 'Medium' },
  { title: 'Deep Focus 1h', priority: 'High' },
];

export function TaskManager({
  todayKey,
  todayLog,
  onAddTask,
  onToggleTask,
  onUpdateTask,
  onDeleteTask,
  onToggleRecurring,
}: TaskManagerProps) {
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<Priority>('Medium');
  const [isRecurring, setIsRecurring] = useState(false);
  const [filter, setFilter] = useState<FilterMode>('all');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [editingPriority, setEditingPriority] = useState<Priority>('Medium');

  const { tasks, completedCount, totalCount, isStreakDay } = todayLog;
  const remaining = Math.max(0, totalCount - completedCount);
  const progressPct = getCompletionPercentage(completedCount, totalCount);

  const filteredTasks = useMemo(() => {
    if (filter === 'remaining') return tasks.filter((t) => !t.completed);
    if (filter === 'completed') return tasks.filter((t) => t.completed);
    return tasks;
  }, [tasks, filter]);

  let progressMessage = 'Add a daily task to start tracking today';
  if (isStreakDay) {
    progressMessage = `All ${totalCount} ${totalCount === 1 ? 'task' : 'tasks'} done — Streak locked in!`;
  } else if (totalCount > 0) {
    progressMessage = `${remaining} left to lock in today’s streak`;
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    onAddTask(trimmed, priority, isRecurring);
    setTitle('');
  };

  const startEditing = (task: Task) => {
    setEditingId(task.id);
    setEditingTitle(task.title);
    setEditingPriority(task.priority);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditingTitle('');
  };

  const commitEditing = (id: string) => {
    const trimmed = editingTitle.trim();
    if (!trimmed) {
      cancelEditing();
      return;
    }
    onUpdateTask(id, { title: trimmed, priority: editingPriority });
    setEditingId(null);
    setEditingTitle('');
  };

  const handleEditKeyDown = (
    event: KeyboardEvent<HTMLInputElement>,
    id: string,
  ) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      commitEditing(id);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      cancelEditing();
    }
  };

  return (
    <section
      aria-labelledby="today-tasks-heading"
      className="glass-card animate-fade-up flex flex-col rounded-2xl p-4 sm:p-5"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#34d399]/25 bg-[#34d399]/10 text-[#34d399]">
              <ListTodo className="h-4 w-4" aria-hidden="true" />
            </div>
            <h2
              id="today-tasks-heading"
              className="text-base font-semibold tracking-tight text-[#f1f5f9]"
            >
              Today&apos;s Tasks
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#64748b]">
            {formatDisplayDate(todayKey)}
          </p>
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold tabular-nums ${
            isStreakDay
              ? 'border-[#34d399]/40 bg-[#34d399]/15 text-[#34d399]'
              : totalCount > 0
                ? 'border-[#f59e0b]/35 bg-[#f59e0b]/12 text-[#fbbf24]'
                : 'border-white/[0.08] bg-white/[0.04] text-[#94a3b8]'
          }`}
        >
          {completedCount} / {totalCount} done
        </span>
      </div>

      {/* Live Daily Progress Bar */}
      <div
        className={`glass-inset mt-4 rounded-xl p-3 transition-colors ${
          isStreakDay ? 'border-[#34d399]/35 bg-[#10b981]/[0.08]' : ''
        }`}
      >
        <div className="flex items-center justify-between gap-2 text-xs">
          <span
            className={`truncate font-medium ${
              isStreakDay ? 'text-[#34d399]' : 'text-[#f1f5f9]'
            }`}
          >
            {progressMessage}
          </span>
          <span
            className={`shrink-0 text-xs font-semibold tabular-nums ${
              isStreakDay ? 'text-[#34d399]' : 'text-[#94a3b8]'
            }`}
          >
            {progressPct}%
          </span>
        </div>
        <div
          className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/[0.06]"
          role="progressbar"
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Daily task completion progress"
        >
          <div
            className={`h-full rounded-full transition-[width] duration-400 ease-out ${
              isStreakDay
                ? 'animate-progress-shimmer shadow-[0_0_12px_rgba(52,211,153,0.55)]'
                : 'bg-gradient-to-r from-[#f97316] via-[#f59e0b] to-[#34d399]'
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Quick-Add Composer */}
      <form onSubmit={handleSubmit} className="mt-4 space-y-2.5">
        <div className="flex gap-2">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Add a daily non-negotiable..."
            aria-label="New task title"
            className="glass-inset min-w-0 flex-1 rounded-xl px-3.5 py-2.5 text-sm text-[#f1f5f9] placeholder-[#64748b] transition-all focus:border-[#34d399]/60 focus:outline-none focus:ring-2 focus:ring-[#34d399]/20"
          />
          <button
            type="submit"
            disabled={!title.trim()}
            aria-label="Add task"
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#10b981] to-[#22c55e] px-4 py-2.5 text-sm font-semibold text-[#04140a] shadow-[0_6px_18px_rgba(16,185,129,0.28)] transition-all hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399]/70 disabled:cursor-not-allowed disabled:bg-white/[0.06] disabled:from-transparent disabled:to-transparent disabled:text-[#64748b] disabled:shadow-none"
          >
            <Plus className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
            <span>Add</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Segmented Priority Pills */}
          <div
            className="glass-inset inline-flex items-center gap-0.5 rounded-xl p-1"
            role="group"
            aria-label="Task priority"
          >
            {PRIORITIES.map((level) => {
              const selected = priority === level;
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => setPriority(level)}
                  aria-pressed={selected}
                  className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399]/50 ${
                    selected
                      ? PRIORITY_STYLES[level].active
                      : 'border-transparent text-[#64748b] hover:text-[#f1f5f9]'
                  }`}
                >
                  {PRIORITY_SHORT[level]}
                </button>
              );
            })}
          </div>

          {/* Repeat Daily Toggle Pill */}
          <button
            type="button"
            onClick={() => setIsRecurring((prev) => !prev)}
            aria-pressed={isRecurring}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399]/50 ${
              isRecurring
                ? 'border-[#34d399]/45 bg-[#34d399]/15 text-[#34d399]'
                : 'border-white/[0.08] bg-[#0c1018]/90 text-[#94a3b8] hover:border-white/[0.18] hover:text-[#f1f5f9]'
            }`}
          >
            <Repeat className="h-3 w-3" aria-hidden="true" />
            <span>Daily</span>
          </button>
        </div>
      </form>

      {/* Filter Pills */}
      {tasks.length > 0 && (
        <div
          className="mt-4 flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filter tasks"
        >
          {(
            [
              { id: 'all', label: 'All', count: totalCount },
              { id: 'remaining', label: 'Remaining', count: remaining },
              { id: 'completed', label: 'Completed', count: completedCount },
            ] as const
          ).map((item) => {
            const active = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                aria-pressed={active}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399]/50 ${
                  active
                    ? 'border-[#34d399]/40 bg-[#34d399]/12 text-[#34d399]'
                    : 'border-white/[0.07] bg-white/[0.02] text-[#94a3b8] hover:border-white/[0.14] hover:text-[#f1f5f9]'
                }`}
              >
                <span>{item.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums leading-none ${
                    active
                      ? 'bg-[#34d399]/20 text-[#34d399]'
                      : 'bg-white/[0.06] text-[#64748b]'
                  }`}
                >
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Task List or Empty State */}
      <div className="mt-3.5">
        {tasks.length === 0 ? (
          <div className="glass-inset flex flex-col items-center justify-center rounded-2xl border-dashed border-white/[0.12] px-4 py-7 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#f97316]/30 bg-gradient-to-br from-[#f97316]/20 to-[#10b981]/15 text-[#fb923c]">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="mt-3 text-sm font-semibold text-[#f1f5f9]">
              Build your daily ritual
            </p>
            <p className="mt-1 max-w-xs text-xs text-[#94a3b8]">
              Add tasks above or tap a quick-start habit below to add it as a
              daily recurring goal.
            </p>

            {/* Quick-Start Habit Chips (add real user tasks, NOT demo data) */}
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {QUICK_START_HABITS.map((habit) => (
                <button
                  key={habit.title}
                  type="button"
                  onClick={() => onAddTask(habit.title, habit.priority, true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.1] bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-[#f1f5f9] transition-all hover:border-[#34d399]/45 hover:bg-[#34d399]/12 hover:text-[#34d399] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399]/50"
                >
                  <Plus className="h-3 w-3 text-[#34d399]" aria-hidden="true" />
                  <span>{habit.title}</span>
                </button>
              ))}
            </div>
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="glass-inset flex flex-col items-center justify-center rounded-xl px-4 py-6 text-center">
            <CheckCircle2
              className="h-5 w-5 text-[#34d399]"
              aria-hidden="true"
            />
            <p className="mt-2 text-xs font-medium text-[#94a3b8]">
              {filter === 'remaining'
                ? 'Everything is completed for today!'
                : 'No completed tasks yet — check off your first win!'}
            </p>
          </div>
        ) : (
          <ul className="space-y-2" aria-label="Task list for today">
            {filteredTasks.map((task) => {
              const isEditing = editingId === task.id;
              const pStyle = PRIORITY_STYLES[task.priority];

              return (
                <li
                  key={task.id}
                  className={`relative overflow-hidden rounded-xl border transition-all duration-200 ${
                    task.completed
                      ? 'border-[#34d399]/20 bg-[#0c1018]/60'
                      : 'border-white/[0.08] bg-[#0c1018]/90 hover:border-white/[0.16]'
                  }`}
                >
                  {/* Subtle left priority indicator bar */}
                  <span
                    aria-hidden="true"
                    className={`absolute inset-y-2 left-0 w-[3px] rounded-r-full transition-opacity ${
                      task.completed ? 'opacity-25' : 'opacity-90'
                    } ${pStyle.bar}`}
                  />

                  <div className="py-2.5 pl-3.5 pr-2.5">
                    {isEditing ? (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={editingTitle}
                          onChange={(e) => setEditingTitle(e.target.value)}
                          onKeyDown={(e) => handleEditKeyDown(e, task.id)}
                          autoFocus
                          aria-label="Edit task title"
                          className="w-full rounded-lg border border-[#34d399]/55 bg-[#111622] px-2.5 py-1.5 text-sm text-[#f1f5f9] focus:outline-none focus:ring-2 focus:ring-[#34d399]/25"
                        />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="inline-flex items-center gap-1">
                            {PRIORITIES.map((level) => (
                              <button
                                key={level}
                                type="button"
                                onClick={() => setEditingPriority(level)}
                                aria-pressed={editingPriority === level}
                                className={`cursor-pointer rounded-md border px-2 py-0.5 text-[10px] font-medium transition-colors ${
                                  editingPriority === level
                                    ? PRIORITY_STYLES[level].active
                                    : 'border-white/[0.08] bg-white/[0.03] text-[#94a3b8] hover:text-[#f1f5f9]'
                                }`}
                              >
                                {PRIORITY_SHORT[level]}
                              </button>
                            ))}
                          </div>
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={cancelEditing}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/[0.08] bg-white/[0.04] px-2.5 py-1 text-xs font-medium text-[#94a3b8] transition-colors hover:text-[#f1f5f9]"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Cancel</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => commitEditing(task.id)}
                              disabled={!editingTitle.trim()}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#10b981] px-2.5 py-1 text-xs font-semibold text-[#04140a] transition-colors hover:bg-[#34d399] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Save</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start gap-3 sm:items-center">
                        {/* Tactile Rounded Checkbox */}
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={task.completed}
                          aria-label={`Mark "${task.title}" as ${task.completed ? 'incomplete' : 'complete'}`}
                          onClick={() => onToggleTask(task.id)}
                          className={`mt-0.5 flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-lg border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399]/60 sm:mt-0 ${
                            task.completed
                              ? 'animate-checkbox-pop border-[#34d399] bg-gradient-to-br from-[#34d399] to-[#10b981] text-[#04140a] shadow-[0_0_12px_rgba(52,211,153,0.4)]'
                              : 'border-white/[0.18] bg-[#111622] hover:border-[#34d399]/70'
                          }`}
                        >
                          {task.completed && (
                            <Check
                              className="h-3.5 w-3.5"
                              strokeWidth={3.2}
                              aria-hidden="true"
                            />
                          )}
                        </button>

                        {/* Task Title & Badges */}
                        <div className="min-w-0 flex-1">
                          <span
                            className={`block break-words text-sm leading-snug transition-colors ${
                              task.completed
                                ? 'text-[#64748b] line-through'
                                : 'text-[#f1f5f9]'
                            }`}
                          >
                            {task.title}
                          </span>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-medium leading-none ${pStyle.pill}`}
                            >
                              {PRIORITY_SHORT[task.priority]}
                            </span>
                            {task.isRecurring && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-[#34d399]/30 bg-[#34d399]/10 px-2 py-0.5 text-[10px] font-medium leading-none text-[#34d399]">
                                <Repeat
                                  className="h-2.5 w-2.5"
                                  aria-hidden="true"
                                />
                                Daily
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Always-visible mobile-friendly actions */}
                        <div className="flex shrink-0 items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => onToggleRecurring(task.id)}
                            aria-pressed={task.isRecurring}
                            title={
                              task.isRecurring
                                ? 'Recurring daily — tap to make one-time'
                                : 'One-time — tap to repeat daily'
                            }
                            aria-label={
                              task.isRecurring
                                ? `Stop repeating "${task.title}" daily`
                                : `Repeat "${task.title}" daily`
                            }
                            className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399]/50 ${
                              task.isRecurring
                                ? 'text-[#34d399] hover:bg-[#34d399]/12'
                                : 'text-[#64748b] hover:bg-white/[0.06] hover:text-[#f1f5f9]'
                            }`}
                          >
                            <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => startEditing(task)}
                            aria-label={`Edit "${task.title}"`}
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#64748b] transition-colors hover:bg-white/[0.06] hover:text-[#f1f5f9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399]/50"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteTask(task.id)}
                            aria-label={`Delete "${task.title}"`}
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#64748b] transition-colors hover:bg-rose-500/15 hover:text-rose-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/50"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}

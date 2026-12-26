'use client';

import { useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  Check,
  CheckCircle2,
  ListTodo,
  Pencil,
  Plus,
  Repeat,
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

const PRIORITIES: readonly Priority[] = ['Low', 'Medium', 'High'];

const PRIORITY_STYLES: Record<Priority, { pill: string; active: string }> = {
  Low: {
    pill: 'border-sky-500/30 bg-sky-500/10 text-sky-400',
    active: 'border-sky-400/60 bg-sky-500/20 text-sky-300',
  },
  Medium: {
    pill: 'border-[#eab308]/35 bg-[#eab308]/10 text-[#eab308]',
    active: 'border-[#eab308]/65 bg-[#eab308]/20 text-amber-300',
  },
  High: {
    pill: 'border-rose-500/35 bg-rose-500/10 text-rose-400',
    active: 'border-rose-400/65 bg-rose-500/20 text-rose-300',
  },
};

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

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [editingPriority, setEditingPriority] = useState<Priority>('Medium');

  const { tasks, completedCount, totalCount, isStreakDay } = todayLog;
  const remaining = Math.max(0, totalCount - completedCount);
  const progressPct = getCompletionPercentage(completedCount, totalCount);

  let statusPill = {
    label: 'Add a task to start',
    className: 'border-[#30363d] bg-[#21262d] text-[#8b949e]',
  };
  if (isStreakDay) {
    statusPill = {
      label: '100% Locked In',
      className: 'border-[#39d353]/40 bg-[#39d353]/15 text-[#39d353]',
    };
  } else if (totalCount > 0) {
    statusPill = {
      label: 'Pending Today',
      className: 'border-[#eab308]/40 bg-[#eab308]/10 text-[#eab308]',
    };
  }

  let progressMessage = "Add at least 1 task to start tracking today's streak";
  if (isStreakDay) {
    progressMessage = `All ${totalCount} ${totalCount === 1 ? 'task' : 'tasks'} done — Today's streak is locked in!`;
  } else if (totalCount > 0) {
    progressMessage = `${completedCount} of ${totalCount} tasks done — ${remaining} left to lock in your streak`;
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
      className="flex flex-col rounded-xl border border-[#30363d] bg-[#161b22] p-4 sm:p-5"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <ListTodo
              className="h-4.5 w-4.5 shrink-0 text-[#39d353]"
              aria-hidden="true"
            />
            <h2
              id="today-tasks-heading"
              className="text-base font-semibold text-[#e6edf3]"
            >
              Today&apos;s Tasks
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-[#8b949e]">
            {formatDisplayDate(todayKey)}
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusPill.className}`}
        >
          {statusPill.label}
        </span>
      </div>

      {/* Live Daily Progress Bar */}
      <div
        className={`mt-4 rounded-lg border p-3 transition-colors ${
          isStreakDay
            ? 'border-[#39d353]/35 bg-[#39d353]/8'
            : 'border-[#30363d] bg-[#0d1117]/60'
        }`}
      >
        <div className="flex items-center justify-between gap-2 text-xs">
          <span
            className={`font-medium ${
              isStreakDay ? 'text-[#39d353]' : 'text-[#e6edf3]'
            }`}
          >
            {progressMessage}
          </span>
          <span
            className={`shrink-0 font-mono text-xs font-semibold ${
              isStreakDay ? 'text-[#39d353]' : 'text-[#8b949e]'
            }`}
          >
            {progressPct}%
          </span>
        </div>
        <div
          className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#21262d]"
          role="progressbar"
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Daily task completion progress"
        >
          <div
            className={`h-full rounded-full transition-[width,background-color] duration-300 ease-out ${
              isStreakDay
                ? 'bg-[#39d353] shadow-[0_0_10px_rgba(57,211,83,0.45)]'
                : progressPct >= 67
                  ? 'bg-[#26a641]'
                  : progressPct >= 34
                    ? 'bg-[#006d32]'
                    : progressPct > 0
                      ? 'bg-[#0e4429]'
                      : 'bg-transparent'
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Quick-Add Form */}
      <form onSubmit={handleSubmit} className="mt-4 space-y-2.5">
        <div className="flex gap-2">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Add a task for today..."
            aria-label="New task title"
            className="min-w-0 flex-1 rounded-lg border border-[#30363d] bg-[#0d1117] px-3 py-2 text-sm text-[#e6edf3] placeholder-[#8b949e] transition-colors focus:border-[#39d353]/70 focus:outline-none focus:ring-2 focus:ring-[#39d353]/25"
          />
          <button
            type="submit"
            disabled={!title.trim()}
            aria-label="Add task"
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-[#238636] px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#2ea043] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#39d353]/60 disabled:cursor-not-allowed disabled:bg-[#21262d] disabled:text-[#8b949e]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Priority Selector */}
          <div
            className="inline-flex items-center gap-1"
            role="group"
            aria-label="Task priority"
          >
            <span className="mr-1 text-[11px] font-medium text-[#8b949e]">
              Priority:
            </span>
            {PRIORITIES.map((level) => {
              const selected = priority === level;
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => setPriority(level)}
                  aria-pressed={selected}
                  className={`cursor-pointer rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#39d353]/50 ${
                    selected
                      ? PRIORITY_STYLES[level].active
                      : 'border-[#30363d] bg-[#0d1117] text-[#8b949e] hover:border-[#484f58] hover:text-[#e6edf3]'
                  }`}
                >
                  {level}
                </button>
              );
            })}
          </div>

          {/* Repeat Daily Toggle */}
          <button
            type="button"
            onClick={() => setIsRecurring((prev) => !prev)}
            aria-pressed={isRecurring}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#39d353]/50 ${
              isRecurring
                ? 'border-[#39d353]/50 bg-[#39d353]/15 text-[#39d353]'
                : 'border-[#30363d] bg-[#0d1117] text-[#8b949e] hover:border-[#484f58] hover:text-[#e6edf3]'
            }`}
          >
            <Repeat className="h-3 w-3" aria-hidden="true" />
            <span>Repeat Daily</span>
          </button>
        </div>
      </form>

      {/* Interactive Task List */}
      <div className="mt-4">
        {tasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#30363d] bg-[#0d1117]/40 px-4 py-8 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#21262d] text-[#8b949e]">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="mt-2.5 text-sm font-medium text-[#e6edf3]">
              No tasks for today yet
            </p>
            <p className="mt-1 max-w-xs text-xs text-[#8b949e]">
              Add your daily non-negotiables above. Finish 100% of them to earn
              today&apos;s streak day.
            </p>
          </div>
        ) : (
          <ul className="space-y-2" aria-label="Task list for today">
            {tasks.map((task) => {
              const isEditing = editingId === task.id;
              return (
                <li
                  key={task.id}
                  className={`group rounded-lg border px-3 py-2.5 transition-colors ${
                    task.completed
                      ? 'border-[#39d353]/25 bg-[#0d1117]/50'
                      : 'border-[#30363d] bg-[#0d1117]/80 hover:border-[#484f58]'
                  }`}
                >
                  {isEditing ? (
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={editingTitle}
                        onChange={(e) => setEditingTitle(e.target.value)}
                        onKeyDown={(e) => handleEditKeyDown(e, task.id)}
                        autoFocus
                        aria-label="Edit task title"
                        className="w-full rounded-md border border-[#39d353]/60 bg-[#161b22] px-2.5 py-1.5 text-sm text-[#e6edf3] focus:outline-none focus:ring-2 focus:ring-[#39d353]/30"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-1">
                          {PRIORITIES.map((level) => (
                            <button
                              key={level}
                              type="button"
                              onClick={() => setEditingPriority(level)}
                              aria-pressed={editingPriority === level}
                              className={`cursor-pointer rounded border px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
                                editingPriority === level
                                  ? PRIORITY_STYLES[level].active
                                  : 'border-[#30363d] bg-[#21262d] text-[#8b949e] hover:text-[#e6edf3]'
                              }`}
                            >
                              {level}
                            </button>
                          ))}
                        </div>
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={cancelEditing}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#30363d] bg-[#21262d] px-2 py-1 text-xs font-medium text-[#8b949e] transition-colors hover:text-[#e6edf3]"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Cancel</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => commitEditing(task.id)}
                            disabled={!editingTitle.trim()}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[#238636] px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-[#2ea043] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Save</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start gap-2.5 sm:items-center">
                      {/* Custom Checkbox */}
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={task.completed}
                        aria-label={`Mark "${task.title}" as ${task.completed ? 'incomplete' : 'complete'}`}
                        onClick={() => onToggleTask(task.id)}
                        className={`mt-0.5 flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-md border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#39d353]/60 sm:mt-0 ${
                          task.completed
                            ? 'border-[#39d353] bg-[#39d353] text-[#0d1117]'
                            : 'border-[#484f58] bg-[#161b22] hover:border-[#39d353]/70'
                        }`}
                      >
                        {task.completed && (
                          <Check
                            className="h-3.5 w-3.5"
                            strokeWidth={3}
                            aria-hidden="true"
                          />
                        )}
                      </button>

                      {/* Task Content */}
                      <div className="min-w-0 flex-1">
                        <span
                          className={`block break-words text-sm leading-snug transition-colors ${
                            task.completed
                              ? 'text-[#8b949e] line-through'
                              : 'text-[#e6edf3]'
                          }`}
                        >
                          {task.title}
                        </span>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${PRIORITY_STYLES[task.priority].pill}`}
                          >
                            {task.priority}
                          </span>
                          <button
                            type="button"
                            onClick={() => onToggleRecurring(task.id)}
                            aria-pressed={task.isRecurring}
                            title={
                              task.isRecurring
                                ? 'Recurring daily — click to make one-time'
                                : 'One-time task — click to repeat daily'
                            }
                            className={`inline-flex cursor-pointer items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#39d353]/50 ${
                              task.isRecurring
                                ? 'border-[#39d353]/35 bg-[#39d353]/12 text-[#39d353] hover:bg-[#39d353]/20'
                                : 'border-[#30363d] bg-[#161b22] text-[#8b949e] hover:border-[#484f58] hover:text-[#e6edf3]'
                            }`}
                          >
                            <Repeat className="h-2.5 w-2.5" aria-hidden="true" />
                            <span>{task.isRecurring ? 'Daily' : 'Once'}</span>
                          </button>
                        </div>
                      </div>

                      {/* Edit & Delete Actions (always visible on mobile touch, hover reveal on sm+) */}
                      <div className="flex shrink-0 items-center gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                        <button
                          type="button"
                          onClick={() => startEditing(task)}
                          aria-label={`Edit "${task.title}"`}
                          className="cursor-pointer rounded-md p-1.5 text-[#8b949e] transition-colors hover:bg-[#21262d] hover:text-[#e6edf3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#39d353]/50"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTask(task.id)}
                          aria-label={`Delete "${task.title}"`}
                          className="cursor-pointer rounded-md p-1.5 text-[#8b949e] transition-colors hover:bg-rose-500/15 hover:text-rose-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/50"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}

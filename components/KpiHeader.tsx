'use client';

import { useEffect, useState } from 'react';
import {
  Bell,
  BellOff,
  CalendarCheck2,
  Database,
  Flame,
  RotateCcw,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import type { ReminderSettings, StreakMetrics } from '@/types/streak';
import { formatTime12h } from '@/lib/streakEngine';

export interface KpiHeaderProps {
  metrics: StreakMetrics;
  selectedMonthLabel: string;
  reminderSettings: ReminderSettings;
  hasData: boolean;
  onOpenReminderSettings: () => void;
  onLoadDemo: () => void;
  onReset: () => void;
}

const STREAK_BADGE_CONFIG = {
  active: {
    label: 'ACTIVE',
    className:
      'bg-[#39d353]/15 text-[#39d353] border-[#39d353]/35',
    caption: 'Streak locked in today',
  },
  pending: {
    label: 'PENDING',
    className:
      'bg-[#eab308]/15 text-[#eab308] border-[#eab308]/35',
    caption: 'Finish all tasks to keep it',
  },
  broken: {
    label: 'BROKEN',
    className:
      'bg-[#21262d] text-[#8b949e] border-[#30363d]',
    caption: 'Complete a 100% day to start',
  },
} as const;

export function KpiHeader({
  metrics,
  selectedMonthLabel,
  reminderSettings,
  hasData,
  onOpenReminderSettings,
  onLoadDemo,
  onReset,
}: KpiHeaderProps) {
  const [confirmingReset, setConfirmingReset] = useState(false);

  useEffect(() => {
    if (!confirmingReset) return;
    const timer = window.setTimeout(() => {
      setConfirmingReset(false);
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [confirmingReset]);

  const badge = STREAK_BADGE_CONFIG[metrics.streakState];
  const currentDayUnit = metrics.currentStreak === 1 ? 'day' : 'days';
  const maxDayUnit = metrics.maxStreak === 1 ? 'day' : 'days';
  const clampedRate = Math.max(0, Math.min(100, metrics.monthlyCompletionRate));

  const handleResetClick = () => {
    if (!confirmingReset) {
      setConfirmingReset(true);
      return;
    }
    setConfirmingReset(false);
    onReset();
  };

  return (
    <header className="space-y-4">
      {/* Top App Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#30363d] bg-[#161b22] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        {/* Brand */}
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#f97316]/30 bg-gradient-to-br from-[#f97316]/20 to-[#39d353]/10"
            aria-hidden="true"
          >
            <Flame className="h-5 w-5 text-[#f97316] fill-[#f97316]/80" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold tracking-tight text-[#e6edf3] sm:text-xl">
              StreakForge
            </h1>
            <p className="truncate text-xs text-[#8b949e]">
              All-or-Nothing Daily Streak &amp; Analytics
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenReminderSettings}
            aria-label="Open daily reminder settings"
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#39d353]/60 ${
              reminderSettings.enabled
                ? 'border-[#eab308]/40 bg-[#eab308]/10 text-[#eab308] hover:bg-[#eab308]/20'
                : 'border-[#30363d] bg-[#21262d] text-[#8b949e] hover:border-[#484f58] hover:text-[#e6edf3]'
            }`}
          >
            {reminderSettings.enabled ? (
              <>
                <Bell className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Reminder: {formatTime12h(reminderSettings.time)}</span>
              </>
            ) : (
              <>
                <BellOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Reminder Off</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setConfirmingReset(false);
              onLoadDemo();
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#30363d] bg-[#21262d] px-2.5 py-1.5 text-xs font-medium text-[#e6edf3] transition-colors hover:border-[#484f58] hover:bg-[#30363d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#39d353]/60"
          >
            <Database className="h-3.5 w-3.5 shrink-0 text-[#39d353]" aria-hidden="true" />
            <span>{hasData ? 'Reload Demo' : 'Load Demo Data'}</span>
          </button>

          {confirmingReset ? (
            <div className="inline-flex items-center gap-1 rounded-lg border border-rose-500/50 bg-rose-500/10 p-0.5">
              <button
                type="button"
                onClick={handleResetClick}
                className="cursor-pointer rounded-md bg-rose-500 px-2 py-1 text-xs font-semibold text-white transition-colors hover:bg-rose-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
              >
                Confirm Reset?
              </button>
              <button
                type="button"
                onClick={() => setConfirmingReset(false)}
                className="cursor-pointer rounded-md px-2 py-1 text-xs font-medium text-[#8b949e] transition-colors hover:text-[#e6edf3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#30363d]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleResetClick}
              disabled={!hasData}
              aria-label="Reset all data"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#30363d] bg-[#21262d] px-2.5 py-1.5 text-xs font-medium text-[#8b949e] transition-colors hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/60 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-[#30363d] disabled:hover:bg-[#21262d] disabled:hover:text-[#8b949e]"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* 4-Card LeetCode-Style KPI Bar */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {/* Card 1: Current Streak */}
        <div
          className={`relative overflow-hidden rounded-xl border bg-[#161b22] p-3.5 transition-colors sm:p-4 ${
            metrics.streakState === 'active'
              ? 'border-[#39d353]/40'
              : metrics.streakState === 'pending'
                ? 'border-[#eab308]/40'
                : 'border-[#30363d]'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-medium text-[#8b949e]">
              Current Streak
            </span>
            <span
              className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wider ${badge.className}`}
            >
              {badge.label}
            </span>
          </div>

          <div className="mt-2.5 flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#21262d]">
              {metrics.streakState === 'active' ? (
                <Flame
                  className="h-6 w-6 animate-flame-active fill-[#f97316] text-[#f97316]"
                  aria-hidden="true"
                />
              ) : metrics.streakState === 'pending' ? (
                <Flame
                  className="h-6 w-6 animate-flame-pending text-[#eab308]"
                  strokeWidth={2.2}
                  aria-hidden="true"
                />
              ) : (
                <Flame
                  className="h-6 w-6 text-[#6e7681]"
                  strokeWidth={1.9}
                  aria-hidden="true"
                />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-baseline gap-1.5">
                <span className="font-mono text-2xl font-bold leading-none text-[#e6edf3] sm:text-3xl">
                  {metrics.currentStreak}
                </span>
                <span className="text-xs font-medium text-[#8b949e]">
                  {currentDayUnit}
                </span>
              </div>
              <p className="mt-1 truncate text-[11px] text-[#8b949e]">
                {badge.caption}
              </p>
            </div>
          </div>
        </div>

        {/* Card 2: Max Streak */}
        <div className="rounded-xl border border-[#30363d] bg-[#161b22] p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#8b949e]">
              Max Streak
            </span>
            <Trophy
              className="h-4 w-4 shrink-0 text-[#eab308]"
              aria-hidden="true"
            />
          </div>
          <div className="mt-2.5 flex items-baseline gap-1.5">
            <span className="font-mono text-2xl font-bold leading-none text-[#e6edf3] sm:text-3xl">
              {metrics.maxStreak}
            </span>
            <span className="text-xs font-medium text-[#8b949e]">
              {maxDayUnit}
            </span>
          </div>
          <p className="mt-1.5 truncate text-[11px] text-[#8b949e]">
            All-time personal best
          </p>
        </div>

        {/* Card 3: Monthly Streak Days */}
        <div className="rounded-xl border border-[#30363d] bg-[#161b22] p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#8b949e]">
              Monthly Streak Days
            </span>
            <CalendarCheck2
              className="h-4 w-4 shrink-0 text-[#39d353]"
              aria-hidden="true"
            />
          </div>
          <div className="mt-2.5 flex items-baseline gap-1.5">
            <span className="font-mono text-2xl font-bold leading-none text-[#e6edf3] sm:text-3xl">
              {metrics.monthlyStreakDays}
            </span>
            <span className="font-mono text-sm font-medium text-[#8b949e]">
              / {metrics.daysInSelectedMonth}
            </span>
          </div>
          <p className="mt-1.5 truncate text-[11px] text-[#8b949e]">
            in {selectedMonthLabel}
          </p>
        </div>

        {/* Card 4: Monthly Completion Rate */}
        <div className="rounded-xl border border-[#30363d] bg-[#161b22] p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#8b949e]">
              Completion Rate
            </span>
            <TrendingUp
              className="h-4 w-4 shrink-0 text-[#39d353]"
              aria-hidden="true"
            />
          </div>
          <div className="mt-2.5 flex items-baseline gap-0.5">
            <span className="font-mono text-2xl font-bold leading-none text-[#e6edf3] sm:text-3xl">
              {clampedRate}
            </span>
            <span className="font-mono text-sm font-semibold text-[#8b949e]">
              %
            </span>
          </div>
          <div className="mt-2.5">
            <div
              className="h-1.5 w-full overflow-hidden rounded-full bg-[#21262d]"
              role="progressbar"
              aria-valuenow={clampedRate}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Monthly completion rate ${clampedRate}%`}
            >
              <div
                className="h-full rounded-full bg-[#39d353] transition-[width] duration-300 ease-out"
                style={{ width: `${clampedRate}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

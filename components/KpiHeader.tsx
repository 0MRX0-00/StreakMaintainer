'use client';

import {
  Bell,
  BellOff,
  CalendarCheck2,
  Flame,
  Sparkles,
  TrendingUp,
  Trophy,
  Zap,
} from 'lucide-react';
import type { DailyLog, ReminderSettings, StreakMetrics } from '@/types/streak';
import { formatTime12h, getCompletionPercentage } from '@/lib/streakEngine';

export interface KpiHeaderProps {
  metrics: StreakMetrics;
  todayLog: DailyLog;
  selectedMonthLabel: string;
  reminderSettings: ReminderSettings;
  nextScheduledLabel: string | null;
  onOpenReminderSettings: () => void;
}

interface TierSpec {
  name: string;
  days: number;
  accent: string;
  pillClass: string;
}

const STREAK_TIERS: readonly TierSpec[] = [
  {
    name: 'Spark',
    days: 3,
    accent: '#fb923c',
    pillClass: 'border-[#fb923c]/35 bg-[#fb923c]/12 text-[#fb923c]',
  },
  {
    name: 'Blaze',
    days: 7,
    accent: '#f97316',
    pillClass: 'border-[#f97316]/40 bg-[#f97316]/15 text-[#fb923c]',
  },
  {
    name: 'Inferno',
    days: 14,
    accent: '#f59e0b',
    pillClass: 'border-[#f59e0b]/40 bg-[#f59e0b]/15 text-[#fbbf24]',
  },
  {
    name: 'Titan',
    days: 30,
    accent: '#34d399',
    pillClass: 'border-[#34d399]/40 bg-[#34d399]/12 text-[#34d399]',
  },
  {
    name: 'Phoenix',
    days: 60,
    accent: '#818cf8',
    pillClass: 'border-[#818cf8]/40 bg-[#818cf8]/15 text-[#a5b4fc]',
  },
  {
    name: 'Legend',
    days: 100,
    accent: '#fde047',
    pillClass: 'border-amber-300/45 bg-amber-400/15 text-amber-200',
  },
];

function getTierProgress(currentStreak: number) {
  let currentTier: TierSpec | null = null;
  let nextTier: TierSpec | null = STREAK_TIERS[0];

  for (let i = 0; i < STREAK_TIERS.length; i += 1) {
    if (currentStreak >= STREAK_TIERS[i].days) {
      currentTier = STREAK_TIERS[i];
      nextTier = STREAK_TIERS[i + 1] ?? null;
    }
  }

  if (!nextTier) {
    return {
      currentTier,
      nextTier: null,
      progressPct: 100,
      daysRemaining: 0,
      prevMilestone: 100,
    };
  }

  const prevMilestone = currentTier ? currentTier.days : 0;
  const span = Math.max(1, nextTier.days - prevMilestone);
  const progressPct = Math.max(
    0,
    Math.min(100, Math.round(((currentStreak - prevMilestone) / span) * 100)),
  );

  return {
    currentTier,
    nextTier,
    progressPct,
    daysRemaining: Math.max(0, nextTier.days - currentStreak),
    prevMilestone,
  };
}

function formatLiveDatePill(dateKey: string): string {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return dateKey;
  const date = new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0, 0);
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

const STREAK_BADGE_CONFIG = {
  active: {
    label: 'ACTIVE',
    className:
      'border-[#34d399]/40 bg-[#34d399]/15 text-[#34d399] shadow-[0_0_16px_rgba(52,211,153,0.18)]',
    caption: 'Streak locked in for today',
  },
  pending: {
    label: 'PENDING',
    className:
      'border-[#f59e0b]/45 bg-[#f59e0b]/15 text-[#fbbf24] shadow-[0_0_16px_rgba(245,158,11,0.14)]',
    caption: 'Complete remaining tasks to keep it alive',
  },
  broken: {
    label: 'START TODAY',
    className: 'border-white/[0.12] bg-white/[0.05] text-[#94a3b8]',
    caption: 'Finish 100% of today’s tasks to ignite',
  },
} as const;

export interface TopBarProps {
  todayKey: string;
  reminderSettings: ReminderSettings;
  nextScheduledLabel: string | null;
  onOpenReminderSettings: () => void;
}

export function TopBar({
  todayKey,
  reminderSettings,
  nextScheduledLabel,
  onOpenReminderSettings,
}: TopBarProps) {
  const reminderChipText = reminderSettings.enabled
    ? nextScheduledLabel ?? formatTime12h(reminderSettings.time)
    : 'Set Reminder';

  return (
    <div className="glass-chrome flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 sm:px-5">
      {/* Brand */}
      <div className="flex min-w-0 items-center gap-3">
        <div
          className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#f97316]/35 bg-gradient-to-br from-[#f97316]/25 via-[#fb923c]/15 to-[#10b981]/10 shadow-[0_0_24px_rgba(249,115,22,0.28)]"
          aria-hidden="true"
        >
          <Flame className="h-5 w-5 fill-[#f97316] text-[#fb923c]" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="truncate bg-gradient-to-r from-[#f1f5f9] via-[#fde68a] to-[#fb923c] bg-clip-text text-lg font-bold tracking-tight text-transparent sm:text-xl">
              StreakForge
            </h1>
            <span className="hidden rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-0.5 text-[11px] font-medium text-[#94a3b8] sm:inline-flex">
              {formatLiveDatePill(todayKey)}
            </span>
          </div>
          <p className="truncate text-[11px] text-[#64748b] sm:text-xs">
            All-or-nothing daily habit momentum
          </p>
        </div>
      </div>

      {/* Right controls */}
      <div className="flex shrink-0 items-center gap-2">
        <span className="inline-flex rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-[#94a3b8] sm:hidden">
          {formatLiveDatePill(todayKey)}
        </span>

        <button
          type="button"
          onClick={onOpenReminderSettings}
          aria-label="Open daily reminder settings"
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399]/60 ${
            reminderSettings.enabled
              ? 'border-[#34d399]/35 bg-[#34d399]/10 text-[#34d399] hover:border-[#34d399]/55 hover:bg-[#34d399]/18'
              : 'border-white/[0.1] bg-white/[0.04] text-[#94a3b8] hover:border-[#f97316]/45 hover:bg-[#f97316]/10 hover:text-[#fb923c]'
          }`}
        >
          {reminderSettings.enabled ? (
            <Bell className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <BellOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          )}
          <span className="max-w-[140px] truncate tabular-nums sm:max-w-[190px]">
            {reminderChipText}
          </span>
        </button>
      </div>
    </div>
  );
}

export interface HeroStreakCardProps {
  metrics: StreakMetrics;
  todayLog: DailyLog;
}

export function HeroStreakCard({ metrics, todayLog }: HeroStreakCardProps) {
  const badge = STREAK_BADGE_CONFIG[metrics.streakState];
  const dayUnit = metrics.currentStreak === 1 ? 'day' : 'days';
  const todayPct = getCompletionPercentage(
    todayLog.completedCount,
    todayLog.totalCount,
  );
  const tier = getTierProgress(metrics.currentStreak);

  // SVG progress ring geometry
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - todayPct / 100);

  const ringGradientId =
    metrics.streakState === 'active'
      ? 'heroRingEmerald'
      : metrics.streakState === 'pending'
        ? 'heroRingEmber'
        : 'heroRingSlate';

  const cardAccentBorder =
    metrics.streakState === 'active'
      ? 'border-[#34d399]/30'
      : metrics.streakState === 'pending'
        ? 'border-[#f59e0b]/28'
        : 'border-white/[0.08]';

  return (
    <div
      className={`glass-card animate-fade-up relative overflow-hidden rounded-2xl p-4 sm:p-5 ${cardAccentBorder}`}
    >
      {/* Subtle radial glow wash inside hero */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -left-10 -top-12 h-40 w-40 rounded-full blur-3xl transition-opacity duration-500 ${
          metrics.streakState === 'active'
            ? 'bg-[#10b981]/20 opacity-100'
            : metrics.streakState === 'pending'
              ? 'bg-[#f97316]/20 opacity-100'
              : 'bg-[#818cf8]/10 opacity-70'
        }`}
      />

      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {/* Ring + Streak Count */}
        <div className="flex items-center gap-4">
          <div className="relative flex h-[104px] w-[104px] shrink-0 items-center justify-center">
            <svg
              className="h-full w-full -rotate-90"
              viewBox="0 0 100 100"
              aria-hidden="true"
            >
              <defs>
                <linearGradient
                  id="heroRingEmerald"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor="#34d399" />
                  <stop offset="100%" stopColor="#10b981" />
                </linearGradient>
                <linearGradient
                  id="heroRingEmber"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor="#f59e0b" />
                  <stop offset="100%" stopColor="#f97316" />
                </linearGradient>
                <linearGradient
                  id="heroRingSlate"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor="#64748b" />
                  <stop offset="100%" stopColor="#34d399" />
                </linearGradient>
              </defs>
              {/* Track */}
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.07)"
                strokeWidth="7"
              />
              {/* Active Arc */}
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke={`url(#${ringGradientId})`}
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-[stroke-dashoffset] duration-500 ease-out"
                style={{
                  filter:
                    todayPct === 100
                      ? 'drop-shadow(0 0 6px rgba(52,211,153,0.65))'
                      : todayPct > 0
                        ? 'drop-shadow(0 0 5px rgba(249,115,22,0.45))'
                        : undefined,
                }}
              />
            </svg>

            {/* Center Flame + Today % */}
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              {metrics.streakState === 'active' ? (
                <Flame
                  className="h-7 w-7 animate-flame-active fill-[#f97316] text-[#fb923c]"
                  aria-hidden="true"
                />
              ) : metrics.streakState === 'pending' ? (
                <Flame
                  className="h-7 w-7 animate-flame-pending fill-[#f59e0b]/25 text-[#f59e0b]"
                  strokeWidth={2.2}
                  aria-hidden="true"
                />
              ) : (
                <Flame
                  className="h-7 w-7 text-[#64748b]"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              )}
              <span className="mt-0.5 text-[11px] font-semibold tabular-nums text-[#f1f5f9]">
                {todayPct}%
              </span>
            </div>
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium uppercase tracking-wider text-[#94a3b8]">
                Current Streak
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-wider ${badge.className}`}
              >
                {badge.label}
              </span>
            </div>

            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-4xl font-bold leading-none tracking-tight tabular-nums text-[#f1f5f9] sm:text-5xl">
                {metrics.currentStreak}
              </span>
              <span className="text-base font-medium text-[#94a3b8]">
                {dayUnit}
              </span>
            </div>

            <p className="mt-1.5 text-xs text-[#94a3b8]">
              {todayLog.totalCount > 0 ? (
                <>
                  Today:{' '}
                  <span className="font-semibold tabular-nums text-[#f1f5f9]">
                    {todayLog.completedCount}/{todayLog.totalCount}
                  </span>{' '}
                  tasks · {badge.caption}
                </>
              ) : (
                badge.caption
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Tier & Milestone Progress Bar */}
      <div className="glass-inset relative mt-4 rounded-xl px-3.5 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            {tier.currentTier ? (
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${tier.currentTier.pillClass}`}
              >
                <Zap className="h-3 w-3" aria-hidden="true" />
                {tier.currentTier.name} Tier
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-white/[0.1] bg-white/[0.04] px-2 py-0.5 text-[11px] font-medium text-[#94a3b8]">
                <Sparkles className="h-3 w-3 text-[#fb923c]" aria-hidden="true" />
                First Milestone
              </span>
            )}
          </div>

          <span className="text-[11px] font-medium tabular-nums text-[#94a3b8]">
            {tier.nextTier ? (
              <>
                <span className="font-semibold text-[#f1f5f9]">
                  {tier.daysRemaining}
                </span>{' '}
                {tier.daysRemaining === 1 ? 'day' : 'days'} to{' '}
                <span className="font-semibold text-[#f1f5f9]">
                  {tier.nextTier.name}
                </span>{' '}
                ({tier.nextTier.days}d)
              </>
            ) : (
              <span className="font-semibold text-amber-200">
                Legend milestone unlocked
              </span>
            )}
          </span>
        </div>

        <div
          className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]"
          role="progressbar"
          aria-valuenow={tier.progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Progress toward next streak milestone"
        >
          <div
            className={`h-full rounded-full transition-[width] duration-500 ease-out ${
              metrics.streakState === 'active'
                ? 'bg-gradient-to-r from-[#f97316] via-[#f59e0b] to-[#34d399]'
                : 'bg-gradient-to-r from-[#fb923c] to-[#f59e0b]'
            }`}
            style={{ width: `${Math.max(tier.nextTier ? 2 : 100, tier.progressPct)}%` }}
          />
        </div>

        {/* Tier dots */}
        <div className="mt-2 flex items-center justify-between text-[10px] tabular-nums text-[#64748b]">
          {STREAK_TIERS.map((t) => {
            const unlocked = metrics.currentStreak >= t.days;
            return (
              <span
                key={t.name}
                className={`transition-colors ${
                  unlocked ? 'font-semibold text-[#f1f5f9]' : 'text-[#64748b]'
                }`}
              >
                {t.name}{' '}
                <span className="hidden sm:inline opacity-75">{t.days}d</span>
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export interface KpiBentoCardsProps {
  metrics: StreakMetrics;
  selectedMonthLabel: string;
}

export function KpiBentoCards({
  metrics,
  selectedMonthLabel,
}: KpiBentoCardsProps) {
  const maxDayUnit = metrics.maxStreak === 1 ? 'day' : 'days';
  const clampedRate = Math.max(0, Math.min(100, metrics.monthlyCompletionRate));

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
      {/* Max Streak */}
      <div className="glass-card animate-fade-up relative overflow-hidden rounded-2xl p-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full bg-[#f59e0b]/12 blur-2xl"
        />
        <div className="relative flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#94a3b8]">Max Streak</span>
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#f59e0b]/25 bg-[#f59e0b]/10 text-[#f59e0b]">
            <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
        </div>
        <div className="relative mt-2.5 flex items-baseline gap-1.5">
          <span className="text-3xl font-bold leading-none tabular-nums text-[#f1f5f9]">
            {metrics.maxStreak}
          </span>
          <span className="text-xs font-medium text-[#94a3b8]">
            {maxDayUnit}
          </span>
        </div>
        <p className="relative mt-1.5 text-[11px] text-[#64748b]">
          All-time personal best
        </p>
      </div>

      {/* Monthly Streak Days */}
      <div className="glass-card animate-fade-up relative overflow-hidden rounded-2xl p-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full bg-[#10b981]/12 blur-2xl"
        />
        <div className="relative flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#94a3b8]">
            Streak Days
          </span>
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#34d399]/25 bg-[#34d399]/10 text-[#34d399]">
            <CalendarCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
        </div>
        <div className="relative mt-2.5 flex items-baseline gap-1.5">
          <span className="text-3xl font-bold leading-none tabular-nums text-[#f1f5f9]">
            {metrics.monthlyStreakDays}
          </span>
          <span className="text-sm font-medium tabular-nums text-[#64748b]">
            / {metrics.daysInSelectedMonth}
          </span>
        </div>
        <p className="relative mt-1.5 truncate text-[11px] text-[#64748b]">
          in {selectedMonthLabel}
        </p>
      </div>

      {/* Monthly Completion Rate */}
      <div className="glass-card animate-fade-up relative overflow-hidden rounded-2xl p-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full bg-[#818cf8]/14 blur-2xl"
        />
        <div className="relative flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#94a3b8]">
            Completion Rate
          </span>
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#818cf8]/25 bg-[#818cf8]/12 text-[#818cf8]">
            <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
        </div>
        <div className="relative mt-2.5 flex items-baseline gap-0.5">
          <span className="text-3xl font-bold leading-none tabular-nums text-[#f1f5f9]">
            {clampedRate}
          </span>
          <span className="text-sm font-semibold tabular-nums text-[#64748b]">
            %
          </span>
        </div>
        <div
          className="relative mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]"
          role="progressbar"
          aria-valuenow={clampedRate}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Monthly completion rate ${clampedRate}%`}
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#818cf8] via-[#34d399] to-[#22c55e] transition-[width] duration-500 ease-out"
            style={{ width: `${clampedRate}%` }}
          />
        </div>
      </div>
    </div>
  );
}

export function KpiHeader({
  metrics,
  todayLog,
  selectedMonthLabel,
  reminderSettings,
  nextScheduledLabel,
  onOpenReminderSettings,
}: KpiHeaderProps) {
  return (
    <header className="space-y-4">
      <TopBar
        todayKey={todayLog.date}
        reminderSettings={reminderSettings}
        nextScheduledLabel={nextScheduledLabel}
        onOpenReminderSettings={onOpenReminderSettings}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-stretch">
        <div className="lg:col-span-6 xl:col-span-5">
          <HeroStreakCard metrics={metrics} todayLog={todayLog} />
        </div>
        <div className="lg:col-span-6 xl:col-span-7">
          <KpiBentoCards
            metrics={metrics}
            selectedMonthLabel={selectedMonthLabel}
          />
        </div>
      </div>
    </header>
  );
}

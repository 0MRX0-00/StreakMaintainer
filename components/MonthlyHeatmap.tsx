'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Flame } from 'lucide-react';
import type { IntensityLevel, MonthGridCell } from '@/types/streak';
import {
  formatDisplayDate,
  formatMonthYear,
  isValidDateKey,
  parseDateKey,
} from '@/lib/streakEngine';

export interface MonthlyHeatmapProps {
  grid: MonthGridCell[];
  selectedYear: number;
  selectedMonth: number;
  todayKey: string;
  monthlyStreakDays: number;
  daysInSelectedMonth: number;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onGoToToday: () => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

interface IntensityMeta {
  bg: string;
  border: string;
  glow?: string;
  dayText: string;
  label: string;
}

const INTENSITY_STYLES: Record<IntensityLevel, IntensityMeta> = {
  0: {
    bg: 'rgba(12, 16, 24, 0.85)',
    border: 'rgba(255, 255, 255, 0.06)',
    dayText: 'text-[#64748b]',
    label: '0%',
  },
  1: {
    bg: 'rgba(16, 185, 129, 0.18)',
    border: 'rgba(52, 211, 153, 0.28)',
    dayText: 'text-[#d1fae5]',
    label: '1–33%',
  },
  2: {
    bg: 'rgba(16, 185, 129, 0.36)',
    border: 'rgba(52, 211, 153, 0.45)',
    dayText: 'text-[#f1f5f9]',
    label: '34–66%',
  },
  3: {
    bg: 'rgba(34, 197, 94, 0.65)',
    border: 'rgba(74, 222, 128, 0.65)',
    dayText: 'text-[#04140a]',
    label: '67–99%',
  },
  4: {
    bg: '#34d399',
    border: 'rgba(110, 231, 183, 0.9)',
    glow: '0 0 12px rgba(52, 211, 153, 0.42)',
    dayText: 'text-[#04140a]',
    label: '100% Streak Day',
  },
};

const LEGEND_LEVELS: readonly IntensityLevel[] = [0, 1, 2, 3, 4];

function getStatusText(cell: MonthGridCell): { text: string; isEarned: boolean } {
  if (cell.isStreakDay) {
    return {
      text: `${cell.completedCount}/${cell.totalCount} tasks — Streak Earned`,
      isEarned: true,
    };
  }
  if (cell.totalCount > 0) {
    return {
      text: `${cell.completedCount}/${cell.totalCount} tasks completed`,
      isEarned: false,
    };
  }
  if (cell.isFuture) {
    return {
      text: 'Upcoming day',
      isEarned: false,
    };
  }
  return {
    text: 'No tasks logged',
    isEarned: false,
  };
}

export function MonthlyHeatmap({
  grid,
  selectedYear,
  selectedMonth,
  todayKey,
  monthlyStreakDays,
  daysInSelectedMonth,
  onPrevMonth,
  onNextMonth,
  onGoToToday,
}: MonthlyHeatmapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hoveredDate, setHoveredDate] = useState<string | null>(null);
  const [focusedDate, setFocusedDate] = useState<string | null>(null);
  const [pinnedDate, setPinnedDate] = useState<string | null>(null);

  useEffect(() => {
    setHoveredDate(null);
    setFocusedDate(null);
    setPinnedDate(null);
  }, [selectedYear, selectedMonth]);

  useEffect(() => {
    if (!pinnedDate) return;
    function handleOutsidePointer(event: MouseEvent | TouchEvent) {
      if (
        containerRef.current &&
        event.target instanceof Node &&
        !containerRef.current.contains(event.target)
      ) {
        setPinnedDate(null);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setPinnedDate(null);
        setHoveredDate(null);
        setFocusedDate(null);
      }
    }
    document.addEventListener('mousedown', handleOutsidePointer);
    document.addEventListener('touchstart', handleOutsidePointer);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsidePointer);
      document.removeEventListener('touchstart', handleOutsidePointer);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [pinnedDate]);

  const isCurrentMonth = useMemo(() => {
    if (!isValidDateKey(todayKey)) return false;
    const today = parseDateKey(todayKey);
    return today.year === selectedYear && today.month === selectedMonth;
  }, [todayKey, selectedYear, selectedMonth]);

  const activeDate = hoveredDate ?? focusedDate ?? pinnedDate;

  const activeCell = useMemo(() => {
    if (!activeDate) return null;
    return grid.find((cell) => cell.date === activeDate) ?? null;
  }, [activeDate, grid]);

  const monthLabel = formatMonthYear(selectedYear, selectedMonth);

  return (
    <section
      ref={containerRef}
      aria-label={`Activity heatmap for ${monthLabel}`}
      className="glass-card animate-fade-up w-full min-w-0 rounded-2xl p-4 sm:p-5"
    >
      {/* Header & Month Switcher */}
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#34d399]/25 bg-[#34d399]/10 text-[#34d399]">
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
            </div>
            <h2 className="text-base font-semibold tracking-tight text-[#f1f5f9] sm:text-lg">
              {monthLabel}
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#94a3b8]">
            <span className="font-semibold tabular-nums text-[#34d399]">
              {monthlyStreakDays}
            </span>
            {' / '}
            <span className="tabular-nums">{daysInSelectedMonth}</span> streak
            days
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onPrevMonth}
            aria-label="Previous month"
            title="Previous month"
            className="glass-inset inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-[#f1f5f9] transition-colors hover:border-white/[0.16] hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399]/60"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onGoToToday}
            disabled={isCurrentMonth}
            className={`inline-flex h-8 items-center justify-center rounded-xl border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399]/60 ${
              isCurrentMonth
                ? 'cursor-default border-white/[0.06] bg-white/[0.02] text-[#64748b]'
                : 'cursor-pointer border-white/[0.1] bg-[#0c1018]/90 text-[#f1f5f9] hover:border-[#34d399]/40 hover:text-[#34d399]'
            }`}
          >
            Today
          </button>

          <button
            type="button"
            onClick={onNextMonth}
            aria-label="Next month"
            title="Next month"
            className="glass-inset inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-[#f1f5f9] transition-colors hover:border-white/[0.16] hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399]/60"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Weekday Headers */}
      <div
        aria-hidden="true"
        className="mb-1.5 grid grid-cols-7 gap-1.5 sm:mb-2 sm:gap-2"
      >
        {WEEKDAYS.map((weekday) => (
          <div
            key={weekday}
            className="text-center text-[10px] font-semibold uppercase tracking-wider text-[#64748b] sm:text-[11px]"
          >
            {weekday}
          </div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {grid.map((cell, index) => {
          if (cell.date === null || cell.day === null) {
            return (
              <div
                key={`spacer-${index}`}
                aria-hidden="true"
                className="aspect-square w-full"
              />
            );
          }

          const cellDate = cell.date;
          const colIndex = index % 7;
          const rowIndex = Math.floor(index / 7);
          const styleMeta = INTENSITY_STYLES[cell.intensity];
          const isActive = activeDate === cellDate;
          const isPinned = pinnedDate === cellDate;
          const status = getStatusText(cell);

          const popoverHorizontalClass =
            colIndex <= 1
              ? 'left-0'
              : colIndex >= 5
                ? 'right-0'
                : 'left-1/2 -translate-x-1/2';

          const popoverVerticalClass =
            rowIndex === 0 ? 'top-full mt-2' : 'bottom-full mb-2';

          const boxShadow = cell.isToday
            ? styleMeta.glow
              ? `${styleMeta.glow}, 0 0 0 2px #f97316, 0 0 14px rgba(249,115,22,0.45)`
              : '0 0 0 2px #f97316, 0 0 12px rgba(249,115,22,0.38)'
            : styleMeta.glow;

          return (
            <div
              key={cellDate}
              className={`relative aspect-square w-full ${isActive ? 'z-20' : cell.isToday ? 'z-10' : 'z-0'}`}
            >
              <button
                type="button"
                onMouseEnter={() => setHoveredDate(cellDate)}
                onMouseLeave={() =>
                  setHoveredDate((prev) => (prev === cellDate ? null : prev))
                }
                onFocus={() => setFocusedDate(cellDate)}
                onBlur={() =>
                  setFocusedDate((prev) => (prev === cellDate ? null : prev))
                }
                onClick={() =>
                  setPinnedDate((prev) => (prev === cellDate ? null : cellDate))
                }
                aria-label={`${formatDisplayDate(cellDate)}: ${status.text}, ${cell.percentage}%`}
                aria-pressed={isPinned}
                style={{
                  backgroundColor: styleMeta.bg,
                  borderColor: styleMeta.border,
                  boxShadow,
                }}
                className={`flex h-full w-full cursor-pointer items-center justify-center rounded-xl border text-[11px] font-medium transition-all duration-150 focus:outline-none sm:text-xs ${
                  styleMeta.dayText
                } ${
                  cell.isFuture
                    ? cell.totalCount > 0
                      ? 'opacity-70'
                      : 'opacity-40'
                    : ''
                } ${
                  isActive && !cell.isToday
                    ? 'scale-[1.06] ring-2 ring-[#f1f5f9]/45'
                    : 'hover:brightness-110'
                } ${cell.intensity >= 3 ? 'font-semibold' : ''}`}
              >
                <span className="select-none tabular-nums leading-none">
                  {cell.day}
                </span>
              </button>

              {/* Floating Glass Popover Tooltip (sm+) */}
              {isActive && (
                <div
                  role="tooltip"
                  className={`pointer-events-none absolute hidden w-56 rounded-xl border border-white/[0.12] bg-[#0c1018]/95 p-3 text-left shadow-2xl shadow-black/60 backdrop-blur-xl sm:block ${popoverHorizontalClass} ${popoverVerticalClass}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#f1f5f9]">
                      {formatDisplayDate(cellDate)}
                    </span>
                    <span className="rounded-full bg-white/[0.08] px-2 py-0.5 text-[10px] font-semibold tabular-nums text-[#f1f5f9]">
                      {cell.percentage}%
                    </span>
                  </div>

                  <p
                    className={`mt-1.5 flex items-center gap-1 text-[11px] leading-snug ${
                      status.isEarned ? 'text-[#34d399]' : 'text-[#94a3b8]'
                    }`}
                  >
                    {status.isEarned && (
                      <Flame className="h-3 w-3 shrink-0 fill-[#34d399]/30 text-[#34d399]" />
                    )}
                    <span>{status.text}</span>
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Interactive Day Inspector Bar */}
      <div
        aria-live="polite"
        className="glass-inset mt-3.5 rounded-xl px-3.5 py-2.5 text-xs"
      >
        {activeCell && activeCell.date ? (
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="font-semibold text-[#f1f5f9]">
                  {formatDisplayDate(activeCell.date)}
                </span>
                {activeCell.isToday && (
                  <span className="rounded-full border border-[#f97316]/35 bg-[#f97316]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#fb923c]">
                    Today
                  </span>
                )}
                {activeCell.isStreakDay && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#34d399]/35 bg-[#34d399]/12 px-1.5 py-0.5 text-[10px] font-semibold text-[#34d399]">
                    <Flame className="h-2.5 w-2.5 fill-[#34d399]/30" />
                    Streak Earned
                  </span>
                )}
              </div>
              <div className="mt-1.5 flex items-center gap-2.5">
                <div className="h-1.5 max-w-[160px] flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                  <div
                    className={`h-full rounded-full transition-[width] duration-300 ${
                      activeCell.isStreakDay
                        ? 'bg-[#34d399]'
                        : 'bg-gradient-to-r from-[#f97316] to-[#34d399]'
                    }`}
                    style={{ width: `${activeCell.percentage}%` }}
                  />
                </div>
                <span className="truncate text-[11px] text-[#94a3b8]">
                  {getStatusText(activeCell).text}
                </span>
              </div>
            </div>

            <span className="shrink-0 rounded-full border border-white/[0.1] bg-white/[0.05] px-2.5 py-1 text-xs font-semibold tabular-nums text-[#f1f5f9]">
              {activeCell.percentage}%
            </span>
          </div>
        ) : (
          <p className="py-0.5 text-[11px] text-[#64748b]">
            Hover, focus, or tap any day to inspect completion details.
          </p>
        )}
      </div>

      {/* Intensity Legend */}
      <div className="mt-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[11px] text-[#94a3b8]">
          <span
            aria-hidden="true"
            className="inline-block h-2.5 w-2.5 rounded-sm bg-[#0c1018] ring-2 ring-[#f97316]"
          />
          <span>Today</span>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-[#64748b]">
          <span>Less</span>
          <div
            className="flex items-center gap-1"
            role="list"
            aria-label="Completion intensity scale"
          >
            {LEGEND_LEVELS.map((level) => {
              const meta = INTENSITY_STYLES[level];
              return (
                <span
                  key={level}
                  role="listitem"
                  title={meta.label}
                  aria-label={meta.label}
                  style={{
                    backgroundColor: meta.bg,
                    borderColor: meta.border,
                    boxShadow: meta.glow,
                  }}
                  className="inline-block h-3 w-3 rounded-[4px] border"
                />
              );
            })}
          </div>
          <span>More</span>
        </div>
      </div>
    </section>
  );
}

export default MonthlyHeatmap;

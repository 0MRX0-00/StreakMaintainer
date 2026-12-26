'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Flame } from 'lucide-react';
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
  dayText: string;
  label: string;
}

const INTENSITY_STYLES: Record<IntensityLevel, IntensityMeta> = {
  0: {
    bg: '#1c2128',
    border: 'rgba(48, 54, 61, 0.85)',
    dayText: 'text-[#8b949e]',
    label: '0%',
  },
  1: {
    bg: '#0e4429',
    border: 'rgba(25, 108, 62, 0.85)',
    dayText: 'text-[#e6edf3]',
    label: '1–33%',
  },
  2: {
    bg: '#006d32',
    border: 'rgba(35, 134, 54, 0.75)',
    dayText: 'text-[#f0f6fc]',
    label: '34–66%',
  },
  3: {
    bg: '#26a641',
    border: 'rgba(46, 160, 67, 0.85)',
    dayText: 'text-[#04140a]',
    label: '67–99%',
  },
  4: {
    bg: '#39d353',
    border: 'rgba(86, 227, 110, 0.9)',
    dayText: 'text-[#04140a]',
    label: '100% Streak Day',
  },
};

const LEGEND_LEVELS: readonly IntensityLevel[] = [0, 1, 2, 3, 4];

function getStatusText(cell: MonthGridCell): { text: string; isEarned: boolean } {
  if (cell.isStreakDay) {
    return {
      text: `${cell.completedCount}/${cell.totalCount} tasks completed — Streak Earned`,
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
      className="w-full min-w-0 rounded-xl border border-[#30363d] bg-[#161b22] p-4 sm:p-5"
    >
      {/* Header & Month Switcher */}
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-semibold tracking-tight text-[#e6edf3] sm:text-lg">
            {monthLabel}
          </h2>
          <p className="mt-0.5 text-xs text-[#8b949e] sm:text-sm">
            <span className="font-medium text-[#e6edf3]">{monthlyStreakDays}</span>
            {' / '}
            {daysInSelectedMonth} streak days
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onPrevMonth}
            aria-label="Previous month"
            title="Previous month"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#30363d] bg-[#21262d] text-[#e6edf3] transition-colors hover:border-[#484f58] hover:bg-[#292e36] focus:outline-none focus:ring-2 focus:ring-[#39d353]/60"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onGoToToday}
            disabled={isCurrentMonth}
            className={`inline-flex h-8 items-center justify-center rounded-md border px-2.5 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-[#39d353]/60 ${
              isCurrentMonth
                ? 'cursor-default border-[#30363d]/60 bg-[#1c2128] text-[#8b949e]/60'
                : 'border-[#30363d] bg-[#21262d] text-[#e6edf3] hover:border-[#484f58] hover:bg-[#292e36]'
            }`}
          >
            Today
          </button>

          <button
            type="button"
            onClick={onNextMonth}
            aria-label="Next month"
            title="Next month"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#30363d] bg-[#21262d] text-[#e6edf3] transition-colors hover:border-[#484f58] hover:bg-[#292e36] focus:outline-none focus:ring-2 focus:ring-[#39d353]/60"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Weekday Column Headers */}
      <div
        aria-hidden="true"
        className="mb-1.5 grid grid-cols-7 gap-1.5 sm:mb-2 sm:gap-2"
      >
        {WEEKDAYS.map((weekday) => (
          <div
            key={weekday}
            className="text-center text-[11px] font-medium uppercase tracking-wide text-[#8b949e]"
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
                }}
                className={`flex h-full w-full items-center justify-center rounded-md border text-[11px] font-medium transition-all duration-150 focus:outline-none sm:text-xs ${
                  styleMeta.dayText
                } ${
                  cell.isFuture
                    ? cell.totalCount > 0
                      ? 'opacity-70'
                      : 'opacity-45'
                    : ''
                } ${
                  cell.isToday
                    ? 'ring-2 ring-[#f97316] ring-offset-2 ring-offset-[#161b22]'
                    : isActive
                      ? 'ring-2 ring-[#e6edf3]/50'
                      : 'hover:brightness-110'
                } ${cell.intensity >= 3 ? 'font-semibold' : ''}`}
              >
                <span className="select-none tabular-nums leading-none">
                  {cell.day}
                </span>
              </button>

              {/* Floating Popover Tooltip (sm+ screens for zero edge clipping on tiny viewports) */}
              {isActive && (
                <div
                  role="tooltip"
                  className={`pointer-events-none absolute hidden w-56 rounded-lg border border-[#30363d] bg-[#1f242c] p-2.5 text-left shadow-xl shadow-black/50 sm:block ${popoverHorizontalClass} ${popoverVerticalClass}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#e6edf3]">
                      {formatDisplayDate(cellDate)}
                    </span>
                    <span className="rounded bg-[#21262d] px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-[#e6edf3]">
                      {cell.percentage}%
                    </span>
                  </div>

                  <p
                    className={`mt-1 flex items-start gap-1 text-[11px] leading-snug ${
                      status.isEarned ? 'text-[#39d353]' : 'text-[#8b949e]'
                    }`}
                  >
                    {status.isEarned && (
                      <Flame className="mt-0.5 h-3 w-3 shrink-0 text-[#39d353]" />
                    )}
                    <span>{status.text}</span>
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Interactive Detail Strip (crisp mobile tap fallback + persistent hover readout) */}
      <div
        aria-live="polite"
        className="mt-3 flex min-h-[42px] items-center justify-between gap-3 rounded-lg border border-[#30363d]/80 bg-[#0d1117]/70 px-3 py-2 text-xs"
      >
        {activeCell && activeCell.date ? (
          <>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="font-semibold text-[#e6edf3]">
                  {formatDisplayDate(activeCell.date)}
                </span>
                {activeCell.isToday && (
                  <span className="rounded bg-[#f97316]/15 px-1.5 py-0.5 text-[10px] font-medium text-[#f97316]">
                    Today
                  </span>
                )}
              </div>
              {(() => {
                const status = getStatusText(activeCell);
                return (
                  <p
                    className={`mt-0.5 flex items-center gap-1 text-[11px] ${
                      status.isEarned ? 'text-[#39d353]' : 'text-[#8b949e]'
                    }`}
                  >
                    {status.isEarned && (
                      <Flame className="h-3 w-3 shrink-0 text-[#39d353]" />
                    )}
                    <span className="truncate">{status.text}</span>
                  </p>
                );
              })()}
            </div>
            <span className="shrink-0 rounded-md border border-[#30363d] bg-[#1f242c] px-2 py-0.5 text-xs font-semibold tabular-nums text-[#e6edf3]">
              {activeCell.percentage}%
            </span>
          </>
        ) : (
          <p className="text-[11px] text-[#8b949e]">
            Hover, focus, or tap any day to inspect completion details.
          </p>
        )}
      </div>

      {/* Footer Intensity Legend */}
      <div className="mt-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 text-[11px] text-[#8b949e]">
          <span
            aria-hidden="true"
            className="inline-block h-2.5 w-2.5 rounded-[3px] ring-2 ring-[#f97316] ring-offset-1 ring-offset-[#161b22]"
          />
          <span>Today</span>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-[#8b949e]">
          <span>Less</span>
          <div className="flex items-center gap-1" role="list" aria-label="Completion intensity scale">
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
                  }}
                  className="inline-block h-3 w-3 rounded-[3px] border"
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

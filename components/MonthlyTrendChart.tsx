'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, Flame } from 'lucide-react';
import type { TrendPoint } from '@/types/streak';
import type { RecentDayItem } from '@/hooks/useStreakStore';
import { formatDisplayDate } from '@/lib/streakEngine';

export interface MonthlyTrendChartProps {
  series: TrendPoint[];
  monthLabel: string;
  recentDays?: RecentDayItem[];
}

interface CustomTooltipPayloadItem {
  payload?: TrendPoint;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
}

function TrendTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  return (
    <div className="min-w-[172px] rounded-xl border border-white/[0.12] bg-[#0c1018]/95 p-3 shadow-2xl shadow-black/60 backdrop-blur-xl">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold text-[#f1f5f9]">
          {formatDisplayDate(point.date)}
        </span>
        <span className="rounded-full bg-white/[0.08] px-2 py-0.5 text-[10px] font-semibold tabular-nums text-[#f1f5f9]">
          {point.percentage}%
        </span>
      </div>

      <p className="mt-1.5 text-[11px] text-[#94a3b8]">
        <span className="font-medium tabular-nums text-[#f1f5f9]">
          {point.completedCount}/{point.totalCount}
        </span>{' '}
        tasks
      </p>

      {point.isStreakDay && (
        <div className="mt-2 inline-flex items-center gap-1 rounded-full border border-[#34d399]/35 bg-[#34d399]/12 px-2 py-0.5 text-[10px] font-semibold text-[#34d399]">
          <Flame className="h-3 w-3 shrink-0 fill-[#34d399]/30" />
          <span>Streak Earned</span>
        </div>
      )}
    </div>
  );
}

interface CustomDotProps {
  cx?: number;
  cy?: number;
  payload?: TrendPoint;
}

function StreakDot({ cx, cy, payload }: CustomDotProps) {
  if (cx === undefined || cy === undefined || !payload?.isStreakDay) {
    return null;
  }
  return (
    <g>
      <circle
        cx={cx}
        cy={cy}
        r={5.5}
        fill="rgba(52, 211, 153, 0.25)"
      />
      <circle
        cx={cx}
        cy={cy}
        r={3}
        fill="#34d399"
        stroke="#07090e"
        strokeWidth={1.2}
      />
    </g>
  );
}

export function MonthlyTrendChart({
  series,
  monthLabel,
  recentDays = [],
}: MonthlyTrendChartProps) {
  const [mounted, setMounted] = useState(false);
  const [isCompact, setIsCompact] = useState(false);

  useEffect(() => {
    setMounted(true);
    const mq = window.matchMedia('(max-width: 480px)');
    const update = () => setIsCompact(mq.matches);
    update();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', update);
      return () => mq.removeEventListener('change', update);
    }
    mq.addListener(update);
    return () => mq.removeListener(update);
  }, []);

  const streakDayCount = useMemo(
    () => series.reduce((acc, point) => acc + (point.isStreakDay ? 1 : 0), 0),
    [series],
  );

  const xAxisTicks = useMemo(() => {
    if (!isCompact) return undefined;
    const lastDay = series.length > 0 ? series[series.length - 1].day : 0;
    return series
      .filter(
        (pt) =>
          pt.day === 1 ||
          (pt.day % 5 === 0 && lastDay - pt.day >= 3) ||
          pt.day === lastDay,
      )
      .map((pt) => pt.day);
  }, [isCompact, series]);

  return (
    <section
      aria-label={`Monthly completion trend for ${monthLabel}`}
      className="glass-card animate-fade-up w-full min-w-0 rounded-2xl p-4 sm:p-5"
    >
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#818cf8]/25 bg-[#818cf8]/12 text-[#818cf8]">
              <Activity className="h-4 w-4" aria-hidden="true" />
            </div>
            <h2 className="text-base font-semibold tracking-tight text-[#f1f5f9] sm:text-lg">
              Completion Trend
            </h2>
            <span className="rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-0.5 text-[11px] font-medium text-[#94a3b8]">
              {monthLabel}
            </span>
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-[#94a3b8]">
            <span
              aria-hidden="true"
              className="inline-block h-2 w-2 rounded-full bg-[#34d399] shadow-[0_0_8px_rgba(52,211,153,0.7)]"
            />
            <span>
              <span className="font-semibold tabular-nums text-[#f1f5f9]">
                {streakDayCount}
              </span>{' '}
              perfect {streakDayCount === 1 ? 'day' : 'days'} at 100%
            </span>
          </p>
        </div>
      </div>

      {/* Last 7 Days Momentum Strip */}
      {recentDays.length > 0 && (
        <div className="glass-inset mb-4 rounded-xl p-2.5 sm:p-3">
          <div className="mb-2 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#64748b]">
            <span>Last 7 Days Momentum</span>
            <span className="tabular-nums text-[#94a3b8]">
              {recentDays.filter((d) => d.isStreakDay).length} /{' '}
              {recentDays.length} earned
            </span>
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {recentDays.map((day) => {
              const barHeight =
                day.totalCount === 0
                  ? 8
                  : Math.max(12, Math.round(day.percentage));
              return (
                <div
                  key={day.date}
                  title={`${formatDisplayDate(day.date)}: ${day.percentage}%`}
                  className={`flex flex-col items-center gap-1 rounded-xl border px-1 py-1.5 transition-colors ${
                    day.isToday
                      ? 'border-[#f97316]/45 bg-[#f97316]/10'
                      : day.isStreakDay
                        ? 'border-[#34d399]/30 bg-[#34d399]/[0.08]'
                        : 'border-white/[0.05] bg-white/[0.02]'
                  }`}
                >
                  <span
                    className={`text-[10px] font-medium ${
                      day.isToday ? 'text-[#fb923c]' : 'text-[#64748b]'
                    }`}
                  >
                    {day.label}
                  </span>

                  {/* Mini vertical meter */}
                  <div className="flex h-7 w-2.5 items-end overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className={`w-full rounded-full transition-[height] duration-300 ${
                        day.isStreakDay
                          ? 'bg-[#34d399] shadow-[0_0_8px_rgba(52,211,153,0.65)]'
                          : day.percentage > 0
                            ? 'bg-gradient-to-t from-[#f97316] to-[#f59e0b]'
                            : 'bg-white/[0.08]'
                      }`}
                      style={{ height: `${barHeight}%` }}
                    />
                  </div>

                  <span
                    className={`text-[10px] font-semibold tabular-nums leading-none ${
                      day.isStreakDay
                        ? 'text-[#34d399]'
                        : day.isToday
                          ? 'text-[#f1f5f9]'
                          : 'text-[#94a3b8]'
                    }`}
                  >
                    {day.dayNum}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Sleek Area Chart */}
      <div className="h-[205px] w-full min-w-0">
        {mounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={series}
              margin={{ top: 10, right: 8, left: -10, bottom: 2 }}
            >
              <defs>
                <linearGradient id="trendAreaFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#34d399" stopOpacity={0.38} />
                  <stop offset="65%" stopColor="#10b981" stopOpacity={0.08} />
                  <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="rgba(255,255,255,0.06)"
              />
              <XAxis
                dataKey="day"
                ticks={xAxisTicks}
                interval={isCompact ? 0 : 'preserveStartEnd'}
                minTickGap={isCompact ? 6 : 14}
                tick={{ fill: '#64748b', fontSize: 11 }}
                axisLine={{ stroke: 'rgba(255,255,255,0.08)' }}
                tickLine={false}
              />
              <YAxis
                domain={[0, 100]}
                ticks={[0, 50, 100]}
                tickFormatter={(value: number) => `${value}%`}
                tick={{ fill: '#64748b', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={42}
              />
              <Tooltip
                content={<TrendTooltip />}
                cursor={{
                  stroke: 'rgba(52, 211, 153, 0.35)',
                  strokeWidth: 1,
                  strokeDasharray: '4 4',
                }}
              />
              <Area
                type="monotone"
                dataKey="percentage"
                stroke="#34d399"
                strokeWidth={2.2}
                fill="url(#trendAreaFill)"
                dot={<StreakDot />}
                activeDot={{
                  r: 5,
                  fill: '#34d399',
                  stroke: '#07090e',
                  strokeWidth: 2,
                }}
                isAnimationActive={true}
                animationDuration={420}
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div
            aria-hidden="true"
            className="flex h-full w-full items-end gap-1 rounded-xl border border-white/[0.06] bg-[#0c1018]/60 p-3"
          >
            {series.slice(0, 31).map((point) => (
              <div
                key={point.date}
                className="flex-1 rounded-t-sm bg-white/[0.07]"
                style={{
                  height: `${Math.max(6, Math.round(point.percentage * 0.78))}%`,
                }}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default MonthlyTrendChart;

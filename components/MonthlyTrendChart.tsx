'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Flame } from 'lucide-react';
import type { IntensityLevel, TrendPoint } from '@/types/streak';
import { formatDisplayDate, getIntensityLevel } from '@/lib/streakEngine';

export interface MonthlyTrendChartProps {
  series: TrendPoint[];
  monthLabel: string;
}

const BAR_COLORS: Record<IntensityLevel, string> = {
  0: '#21262d',
  1: '#0e4429',
  2: '#006d32',
  3: '#26a641',
  4: '#39d353',
};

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
    <div className="min-w-[168px] rounded-lg border border-[#30363d] bg-[#1f242c] p-2.5 shadow-xl shadow-black/50">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold text-[#e6edf3]">
          {formatDisplayDate(point.date)}
        </span>
        <span className="rounded bg-[#21262d] px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-[#e6edf3]">
          {point.percentage}%
        </span>
      </div>

      <p className="mt-1 text-[11px] text-[#8b949e]">
        <span className="font-medium tabular-nums text-[#e6edf3]">
          {point.completedCount}/{point.totalCount}
        </span>{' '}
        tasks
      </p>

      {point.isStreakDay && (
        <div className="mt-1.5 inline-flex items-center gap-1 rounded-md border border-[#39d353]/30 bg-[#39d353]/12 px-1.5 py-0.5 text-[10px] font-semibold text-[#39d353]">
          <Flame className="h-3 w-3 shrink-0" />
          <span>Streak Earned</span>
        </div>
      )}
    </div>
  );
}

export function MonthlyTrendChart({
  series,
  monthLabel,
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
      .filter((pt) => pt.day === 1 || pt.day % 5 === 0 || pt.day === lastDay)
      .map((pt) => pt.day);
  }, [isCompact, series]);

  return (
    <section
      aria-label={`Monthly completion trend for ${monthLabel}`}
      className="w-full min-w-0 rounded-xl border border-[#30363d] bg-[#161b22] p-4 sm:p-5"
    >
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold tracking-tight text-[#e6edf3] sm:text-lg">
              Monthly Completion Trend
            </h2>
            <span className="rounded-md border border-[#30363d] bg-[#21262d] px-2 py-0.5 text-[11px] font-medium text-[#8b949e]">
              {monthLabel}
            </span>
          </div>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#8b949e]">
            <span
              aria-hidden="true"
              className="inline-block h-2 w-2 rounded-full bg-[#39d353]"
            />
            <span>
              <span className="font-medium tabular-nums text-[#e6edf3]">
                {streakDayCount}
              </span>{' '}
              streak {streakDayCount === 1 ? 'day' : 'days'} at 100%
            </span>
          </p>
        </div>
      </div>

      {/* Chart Container */}
      <div className="h-[210px] w-full min-w-0">
        {mounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={series}
              margin={{ top: 8, right: 6, left: -8, bottom: 2 }}
              barCategoryGap={isCompact ? '22%' : '18%'}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#21262d"
              />
              <XAxis
                dataKey="day"
                ticks={xAxisTicks}
                interval={isCompact ? 0 : 'preserveStartEnd'}
                minTickGap={isCompact ? 6 : 12}
                tick={{ fill: '#8b949e', fontSize: 11 }}
                axisLine={{ stroke: '#30363d' }}
                tickLine={false}
              />
              <YAxis
                domain={[0, 100]}
                ticks={[0, 50, 100]}
                tickFormatter={(value: number) => `${value}%`}
                tick={{ fill: '#8b949e', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={42}
              />
              <Tooltip
                content={<TrendTooltip />}
                cursor={{ fill: 'rgba(139, 148, 158, 0.08)', radius: 4 }}
              />
              <Bar
                dataKey="percentage"
                radius={[3, 3, 0, 0]}
                maxBarSize={18}
                minPointSize={3}
                isAnimationActive={true}
                animationDuration={320}
              >
                {series.map((point) => {
                  const intensity = getIntensityLevel(
                    point.completedCount,
                    point.totalCount,
                  );
                  return (
                    <Cell
                      key={point.date}
                      fill={BAR_COLORS[intensity]}
                    />
                  );
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div
            aria-hidden="true"
            className="flex h-full w-full items-end gap-1 rounded-lg border border-[#30363d]/50 bg-[#0d1117]/40 p-3"
          >
            {series.slice(0, 31).map((point) => (
              <div
                key={point.date}
                className="flex-1 rounded-t-sm bg-[#21262d]"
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

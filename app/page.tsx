'use client';

import { useState } from 'react';
import { CelebrationToast } from '@/components/CelebrationToast';
import { InAppReminderBanner } from '@/components/InAppReminderBanner';
import { KpiHeader } from '@/components/KpiHeader';
import { MonthlyHeatmap } from '@/components/MonthlyHeatmap';
import { MonthlyTrendChart } from '@/components/MonthlyTrendChart';
import { ReminderSettingsModal } from '@/components/ReminderSettingsModal';
import { TaskManager } from '@/components/TaskManager';
import { useDailyReminder } from '@/hooks/useDailyReminder';
import { useStreakStore } from '@/hooks/useStreakStore';
import { formatMonthYear } from '@/lib/streakEngine';

function DashboardSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading StreakForge workspace"
      className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:py-8"
    >
      {/* Top Bar Skeleton */}
      <div className="space-y-4">
        <div className="flex flex-col gap-3 rounded-xl border border-[#30363d] bg-[#161b22] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 animate-pulse rounded-lg bg-[#21262d]" />
            <div className="space-y-2">
              <div className="h-4 w-28 animate-pulse rounded bg-[#21262d]" />
              <div className="h-3 w-48 animate-pulse rounded bg-[#21262d]" />
            </div>
          </div>
          <div className="flex gap-2">
            <div className="h-8 w-28 animate-pulse rounded-lg bg-[#21262d]" />
            <div className="h-8 w-28 animate-pulse rounded-lg bg-[#21262d]" />
            <div className="h-8 w-16 animate-pulse rounded-lg bg-[#21262d]" />
          </div>
        </div>

        {/* 4 KPI Cards Skeleton */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div
              key={index}
              className="rounded-xl border border-[#30363d] bg-[#161b22] p-4"
            >
              <div className="h-3 w-24 animate-pulse rounded bg-[#21262d]" />
              <div className="mt-3 h-8 w-16 animate-pulse rounded bg-[#21262d]" />
              <div className="mt-2 h-2.5 w-28 animate-pulse rounded bg-[#21262d]" />
            </div>
          ))}
        </div>
      </div>

      {/* Main Grid Skeleton */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="h-[460px] rounded-xl border border-[#30363d] bg-[#161b22] p-5 lg:col-span-5">
          <div className="h-5 w-32 animate-pulse rounded bg-[#21262d]" />
          <div className="mt-4 h-14 w-full animate-pulse rounded-lg bg-[#21262d]" />
          <div className="mt-4 h-10 w-full animate-pulse rounded-lg bg-[#21262d]" />
          <div className="mt-5 space-y-2.5">
            {Array.from({ length: 4 }, (_, index) => (
              <div
                key={index}
                className="h-14 w-full animate-pulse rounded-lg bg-[#21262d]"
              />
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-6 lg:col-span-7">
          <div className="h-[340px] rounded-xl border border-[#30363d] bg-[#161b22] p-5">
            <div className="h-5 w-40 animate-pulse rounded bg-[#21262d]" />
            <div className="mt-5 grid grid-cols-7 gap-2">
              {Array.from({ length: 35 }, (_, index) => (
                <div
                  key={index}
                  className="aspect-square animate-pulse rounded-md bg-[#21262d]"
                />
              ))}
            </div>
          </div>

          <div className="h-[290px] rounded-xl border border-[#30363d] bg-[#161b22] p-5">
            <div className="h-5 w-48 animate-pulse rounded bg-[#21262d]" />
            <div className="mt-4 h-[200px] w-full animate-pulse rounded-lg bg-[#21262d]" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  const store = useStreakStore();
  const [isReminderModalOpen, setIsReminderModalOpen] = useState(false);

  const reminder = useDailyReminder({
    settings: store.reminderSettings,
    todayLog: store.todayLog,
    metrics: store.metrics,
    todayKey: store.todayKey,
    onMarkNotified: store.markNotifiedToday,
    isPaused: isReminderModalOpen,
  });

  if (!store.isHydrated) {
    return (
      <main className="min-h-screen bg-[#0d1117]">
        <DashboardSkeleton />
      </main>
    );
  }

  const selectedMonthLabel = formatMonthYear(
    store.selectedMonth.year,
    store.selectedMonth.month,
  );

  return (
    <main className="min-h-screen bg-[#0d1117] text-[#e6edf3]">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 lg:py-8">
        <KpiHeader
          metrics={store.metrics}
          selectedMonthLabel={selectedMonthLabel}
          reminderSettings={store.reminderSettings}
          hasData={store.hasData}
          onOpenReminderSettings={() => setIsReminderModalOpen(true)}
          onLoadDemo={store.loadDemoData}
          onReset={store.resetAllData}
        />

        <InAppReminderBanner
          activeBanner={reminder.activeBanner}
          onDismiss={reminder.dismissBanner}
          onOpenSettings={() => setIsReminderModalOpen(true)}
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          <div className="min-w-0 lg:col-span-5">
            <TaskManager
              todayKey={store.todayKey}
              todayLog={store.todayLog}
              onAddTask={store.addTask}
              onToggleTask={store.toggleTask}
              onUpdateTask={store.updateTask}
              onDeleteTask={store.deleteTask}
              onToggleRecurring={store.toggleTaskRecurring}
            />
          </div>

          <div className="flex min-w-0 flex-col gap-6 lg:col-span-7">
            <MonthlyHeatmap
              grid={store.monthGrid}
              selectedYear={store.selectedMonth.year}
              selectedMonth={store.selectedMonth.month}
              todayKey={store.todayKey}
              monthlyStreakDays={store.metrics.monthlyStreakDays}
              daysInSelectedMonth={store.metrics.daysInSelectedMonth}
              onPrevMonth={store.prevMonth}
              onNextMonth={store.nextMonth}
              onGoToToday={store.goToTodayMonth}
            />

            <MonthlyTrendChart
              series={store.trendSeries}
              monthLabel={selectedMonthLabel}
            />
          </div>
        </div>

        <footer className="border-t border-[#21262d] pt-4 text-center text-xs text-[#8b949e]">
          <p>
            Stored locally in your browser using local-timezone{' '}
            <code className="rounded bg-[#161b22] px-1.5 py-0.5 font-mono text-[11px] text-[#e6edf3]">
              YYYY-MM-DD
            </code>{' '}
            date keys via a swappable{' '}
            <code className="rounded bg-[#161b22] px-1.5 py-0.5 font-mono text-[11px] text-[#e6edf3]">
              localStorage
            </code>{' '}
            repository abstraction ready for a REST API or database backend.
          </p>
        </footer>
      </div>

      <ReminderSettingsModal
        isOpen={isReminderModalOpen}
        onClose={() => setIsReminderModalOpen(false)}
        settings={store.reminderSettings}
        onUpdateSettings={store.updateReminderSettings}
        permissionStatus={reminder.permissionStatus}
        isNotificationSupported={reminder.isNotificationSupported}
        onRequestPermission={reminder.requestPermission}
        onTestReminder={reminder.triggerTestReminder}
      />

      <CelebrationToast
        event={store.justEarnedStreakEvent}
        onDismiss={store.clearCelebration}
      />
    </main>
  );
}

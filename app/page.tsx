'use client';

import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { CelebrationToast, ConfettiPoppers } from '@/components/CelebrationToast';
import { InAppReminderBanner } from '@/components/InAppReminderBanner';
import { HeroStreakCard, KpiBentoCards, TopBar } from '@/components/KpiHeader';
import { MobileNavBar, type MobileTab } from '@/components/MobileNavBar';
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
      className="mx-auto w-full max-w-6xl space-y-5 px-4 pb-24 pt-4 pt-safe sm:px-6 lg:pb-8 lg:pt-7"
    >
      {/* Top Bar Skeleton */}
      <div className="glass-chrome flex items-center justify-between gap-3 rounded-2xl px-4 py-3 sm:px-5">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 animate-pulse rounded-xl bg-white/[0.07]" />
          <div className="space-y-2">
            <div className="h-4 w-28 animate-pulse rounded-md bg-white/[0.07]" />
            <div className="h-2.5 w-40 animate-pulse rounded-md bg-white/[0.05]" />
          </div>
        </div>
        <div className="h-8 w-28 animate-pulse rounded-full bg-white/[0.06]" />
      </div>

      {/* Hero + KPI Bento Skeleton */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="glass-card rounded-2xl p-5 lg:col-span-6 xl:col-span-5">
          <div className="flex items-center gap-4">
            <div className="h-[104px] w-[104px] animate-pulse rounded-full bg-white/[0.06]" />
            <div className="flex-1 space-y-2.5">
              <div className="h-3 w-28 animate-pulse rounded bg-white/[0.06]" />
              <div className="h-10 w-24 animate-pulse rounded-lg bg-white/[0.08]" />
              <div className="h-3 w-44 animate-pulse rounded bg-white/[0.05]" />
            </div>
          </div>
          <div className="mt-4 h-14 w-full animate-pulse rounded-xl bg-white/[0.05]" />
        </div>

        <div className="hidden grid-cols-3 gap-3 lg:col-span-6 lg:grid lg:grid-cols-1 xl:col-span-7 xl:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className="glass-card rounded-2xl p-4">
              <div className="h-3 w-24 animate-pulse rounded bg-white/[0.06]" />
              <div className="mt-3 h-8 w-16 animate-pulse rounded-lg bg-white/[0.08]" />
              <div className="mt-2.5 h-2 w-full animate-pulse rounded-full bg-white/[0.05]" />
            </div>
          ))}
        </div>
      </div>

      {/* Main Content Skeleton */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="glass-card h-[420px] rounded-2xl p-5 lg:col-span-5">
          <div className="h-5 w-32 animate-pulse rounded bg-white/[0.07]" />
          <div className="mt-4 h-14 w-full animate-pulse rounded-xl bg-white/[0.05]" />
          <div className="mt-4 h-10 w-full animate-pulse rounded-xl bg-white/[0.05]" />
          <div className="mt-5 space-y-2.5">
            {Array.from({ length: 4 }, (_, index) => (
              <div
                key={index}
                className="h-14 w-full animate-pulse rounded-xl bg-white/[0.05]"
              />
            ))}
          </div>
        </div>

        <div className="hidden flex-col gap-5 lg:col-span-7 lg:flex">
          <div className="glass-card h-[340px] rounded-2xl p-5">
            <div className="h-5 w-40 animate-pulse rounded bg-white/[0.07]" />
            <div className="mt-5 grid grid-cols-7 gap-2">
              {Array.from({ length: 35 }, (_, index) => (
                <div
                  key={index}
                  className="aspect-square animate-pulse rounded-xl bg-white/[0.05]"
                />
              ))}
            </div>
          </div>

          <div className="glass-card h-[290px] rounded-2xl p-5">
            <div className="h-5 w-48 animate-pulse rounded bg-white/[0.07]" />
            <div className="mt-4 h-[200px] w-full animate-pulse rounded-xl bg-white/[0.05]" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  const store = useStreakStore();
  const [isReminderModalOpen, setIsReminderModalOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<MobileTab>('today');

  // Safely configure native Android/iOS status bar on mount.
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    void (async () => {
      try {
        await StatusBar.setBackgroundColor({ color: '#07090e' });
        await StatusBar.setStyle({ style: Style.Dark });
      } catch {
        // Ignore status bar errors on unsupported WebView environments.
      }
    })();
  }, []);

  const reminder = useDailyReminder({
    settings: store.reminderSettings,
    todayLog: store.todayLog,
    metrics: store.metrics,
    todayKey: store.todayKey,
    onMarkNotified: store.markNotifiedToday,
    isPaused: isReminderModalOpen,
  });

  const handleOpenReminderSettings = () => {
    if (
      typeof window !== 'undefined' &&
      !window.matchMedia('(min-width: 1024px)').matches
    ) {
      setMobileTab('reminders');
      return;
    }
    setIsReminderModalOpen(true);
  };

  if (!store.isHydrated) {
    return (
      <main className="min-h-screen">
        <DashboardSkeleton />
      </main>
    );
  }

  const selectedMonthLabel = formatMonthYear(
    store.selectedMonth.year,
    store.selectedMonth.month,
  );

  const reminderNeedsAttention =
    store.reminderSettings.enabled &&
    (reminder.permissionStatus === 'denied' ||
      reminder.runtimeInfo.exactAlarmStatus === 'denied');

  return (
    <main className="min-h-screen text-[#f1f5f9]">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 pb-28 pt-4 pt-safe sm:px-6 lg:pb-8 lg:pt-7">
        {/* Top App Bar */}
        <TopBar
          todayKey={store.todayKey}
          reminderSettings={store.reminderSettings}
          nextScheduledLabel={reminder.runtimeInfo.nextScheduledLabel}
          onOpenReminderSettings={handleOpenReminderSettings}
        />

        {/* In-App Foreground Reminder Banner */}
        <InAppReminderBanner
          activeBanner={reminder.activeBanner}
          onDismiss={reminder.dismissBanner}
          onOpenSettings={handleOpenReminderSettings}
        />

        {/* Top Summary Row: Hero Spotlight + 3 KPI Bento Cards */}
        <div
          className={`grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-stretch ${
            mobileTab === 'reminders' ? 'hidden lg:grid' : 'grid'
          }`}
        >
          <div
            className={`lg:col-span-6 xl:col-span-5 ${
              mobileTab === 'today' ? 'block' : 'hidden lg:block'
            }`}
          >
            <HeroStreakCard metrics={store.metrics} todayLog={store.todayLog} />
          </div>

          <div
            className={`lg:col-span-6 xl:col-span-7 ${
              mobileTab === 'insights' ? 'block' : 'hidden lg:block'
            }`}
          >
            <KpiBentoCards
              metrics={store.metrics}
              selectedMonthLabel={selectedMonthLabel}
            />
          </div>
        </div>

        {/* Main Bento Workspace */}
        <div
          className={`grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start ${
            mobileTab === 'reminders' ? 'hidden lg:grid' : 'grid'
          }`}
        >
          {/* Today's Tasks (Left column on desktop, Today tab on mobile) */}
          <div
            className={`min-w-0 lg:col-span-5 ${
              mobileTab === 'today' ? 'block' : 'hidden lg:block'
            }`}
          >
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

          {/* Analytics (Right column on desktop, Insights tab on mobile) */}
          <div
            className={`min-w-0 flex-col gap-5 lg:col-span-7 ${
              mobileTab === 'insights' ? 'flex' : 'hidden lg:flex'
            }`}
          >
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
              recentDays={store.recentDays}
            />
          </div>
        </div>

        {/* Mobile Inline Reminders Tab */}
        {mobileTab === 'reminders' && (
          <div className="animate-fade-up lg:hidden">
            <ReminderSettingsModal
              isOpen={true}
              onClose={() => setMobileTab('today')}
              settings={store.reminderSettings}
              onUpdateSettings={store.updateReminderSettings}
              permissionStatus={reminder.permissionStatus}
              isNotificationSupported={reminder.isNotificationSupported}
              runtimeInfo={reminder.runtimeInfo}
              onRequestPermission={reminder.requestPermission}
              onOpenExactAlarmSettings={reminder.openExactAlarmSettings}
              variant="inline"
            />
          </div>
        )}

        {/* Minimal Footer */}
        <footer className="flex items-center justify-center border-t border-white/[0.06] pt-4 text-center">
          <p className="inline-flex items-center gap-2 text-[11px] font-medium tracking-wide text-[#64748b]">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-[#34d399]/80 shadow-[0_0_8px_rgba(52,211,153,0.65)]"
            />
            <span>100% Offline · Saved on Device</span>
          </p>
        </footer>
      </div>

      {/* Mobile Fixed Glass Bottom Nav Bar */}
      <MobileNavBar
        activeTab={mobileTab}
        onChangeTab={setMobileTab}
        reminderEnabled={store.reminderSettings.enabled}
        reminderNeedsAttention={reminderNeedsAttention}
      />

      {/* Desktop Modal Reminder Settings */}
      <ReminderSettingsModal
        isOpen={isReminderModalOpen}
        onClose={() => setIsReminderModalOpen(false)}
        settings={store.reminderSettings}
        onUpdateSettings={store.updateReminderSettings}
        permissionStatus={reminder.permissionStatus}
        isNotificationSupported={reminder.isNotificationSupported}
        runtimeInfo={reminder.runtimeInfo}
        onRequestPermission={reminder.requestPermission}
        onOpenExactAlarmSettings={reminder.openExactAlarmSettings}
        variant="modal"
      />

      {/* Task Completion Confetti Poppers */}
      <ConfettiPoppers burstId={store.taskPopBurst} />

      {/* Celebration Toast */}
      <CelebrationToast
        event={store.justEarnedStreakEvent}
        onDismiss={store.clearCelebration}
      />
    </main>
  );
}

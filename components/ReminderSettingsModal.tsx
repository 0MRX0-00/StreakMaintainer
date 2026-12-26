'use client';

import { useEffect, useState } from 'react';
import {
  AlarmClock,
  Bell,
  BellRing,
  CalendarClock,
  Check,
  Clock,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  ReminderPermissionStatus,
  ReminderRuntimeInfo,
  ReminderSettings,
} from '@/types/streak';
import {
  formatDisplayDate,
  formatTime12h,
  isValidDateKey,
} from '@/lib/streakEngine';

export interface ReminderSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: ReminderSettings;
  onUpdateSettings: (partial: Partial<ReminderSettings>) => void;
  permissionStatus: ReminderPermissionStatus;
  isNotificationSupported: boolean;
  runtimeInfo: ReminderRuntimeInfo;
  onRequestPermission: () => Promise<ReminderPermissionStatus>;
  onOpenExactAlarmSettings: () => Promise<void>;
  onTestReminder: () => Promise<void>;
  variant?: 'modal' | 'inline';
}

const TIME_PRESETS = [
  { value: '08:00', label: '8:00 AM' },
  { value: '18:00', label: '6:00 PM' },
  { value: '20:00', label: '8:00 PM' },
  { value: '22:00', label: '10:00 PM' },
] as const;

function getPermissionMeta(
  status: ReminderPermissionStatus,
  runtimeInfo: ReminderRuntimeInfo,
): {
  label: string;
  badgeClass: string;
  description: string;
  actionLabel: string;
  heading: string;
} {
  const heading = runtimeInfo.isNative
    ? runtimeInfo.platform === 'android'
      ? 'Android Notifications'
      : 'iOS Notifications'
    : 'Browser Notifications';

  switch (status) {
    case 'granted':
      return {
        heading,
        label: 'Granted',
        badgeClass: 'border-[#22c55e]/35 bg-[#22c55e]/15 text-[#34d399]',
        description: runtimeInfo.isNative
          ? 'Native lock-screen reminders are active and queued even when the app is closed.'
          : 'Browser notifications are active alongside the in-app reminder banner.',
        actionLabel: '',
      };
    case 'default':
      return {
        heading,
        label: 'Not Requested',
        badgeClass: 'border-[#f59e0b]/40 bg-[#f59e0b]/15 text-[#fb923c]',
        description: runtimeInfo.isNative
          ? 'Grant notification permission so StreakForge can alert you while the app is closed.'
          : 'Allow browser notifications to get alerted even when this tab is in the background.',
        actionLabel: runtimeInfo.isNative
          ? 'Grant Notification Permission'
          : 'Allow Browser Notifications',
      };
    case 'denied':
      return {
        heading,
        label: 'Blocked',
        badgeClass: 'border-rose-500/40 bg-rose-500/15 text-rose-400',
        description: runtimeInfo.isNative
          ? 'Notifications are blocked in device app settings. In-app banners will still appear while open.'
          : 'Browser notifications are blocked in site settings. In-app reminder banners will still appear.',
        actionLabel: '',
      };
    case 'unsupported':
    default:
      return {
        heading,
        label: 'Unsupported',
        badgeClass: 'border-white/[0.1] bg-white/[0.05] text-[#94a3b8]',
        description:
          'System notifications are unavailable on this device. In-app reminder banners will still appear.',
        actionLabel: '',
      };
  }
}

export function ReminderSettingsModal({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  permissionStatus,
  isNotificationSupported,
  runtimeInfo,
  onRequestPermission,
  onOpenExactAlarmSettings,
  onTestReminder,
  variant = 'modal',
}: ReminderSettingsModalProps) {
  const [testSentFlash, setTestSentFlash] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);
  const [requestingPermission, setRequestingPermission] = useState(false);
  const [openingExactAlarm, setOpeningExactAlarm] = useState(false);

  const isInline = variant === 'inline';

  useEffect(() => {
    if (isInline || !isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isInline, isOpen, onClose]);

  useEffect(() => {
    if (!testSentFlash) return;
    const timer = window.setTimeout(() => setTestSentFlash(false), 2600);
    return () => window.clearTimeout(timer);
  }, [testSentFlash]);

  if (!isInline && !isOpen) return null;

  const permissionMeta = getPermissionMeta(permissionStatus, runtimeInfo);

  const handleToggleEnabled = () => {
    const nextEnabled = !settings.enabled;
    onUpdateSettings({ enabled: nextEnabled });
    if (
      nextEnabled &&
      isNotificationSupported &&
      permissionStatus === 'default'
    ) {
      setRequestingPermission(true);
      void onRequestPermission().finally(() => {
        setRequestingPermission(false);
      });
    }
  };

  const handleRequestPermission = async () => {
    setRequestingPermission(true);
    try {
      await onRequestPermission();
    } finally {
      setRequestingPermission(false);
    }
  };

  const handleOpenExactAlarm = async () => {
    setOpeningExactAlarm(true);
    try {
      await onOpenExactAlarmSettings();
    } finally {
      setOpeningExactAlarm(false);
    }
  };

  const handleTestClick = async () => {
    if (sendingTest) return;
    setSendingTest(true);
    try {
      await onTestReminder();
      setTestSentFlash(true);
    } finally {
      setSendingTest(false);
    }
  };

  const formattedLastNotified =
    settings.lastNotifiedDate && isValidDateKey(settings.lastNotifiedDate)
      ? formatDisplayDate(settings.lastNotifiedDate)
      : settings.lastNotifiedDate;

  const cardContent = (
    <div
      role={isInline ? undefined : 'dialog'}
      aria-modal={isInline ? undefined : 'true'}
      aria-labelledby="reminder-modal-title"
      onClick={isInline ? undefined : (e) => e.stopPropagation()}
      className={`overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111622]/85 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_12px_32px_rgba(0,0,0,0.45)] ${
        isInline
          ? 'w-full'
          : 'w-full max-w-md animate-toast-slide-in'
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-white/[0.07] px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#f97316]/35 bg-gradient-to-br from-[#f97316]/25 to-[#f59e0b]/10 text-[#fb923c] shadow-[0_0_20px_rgba(249,115,22,0.18)]">
            <Bell className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="reminder-modal-title"
              className="text-base font-semibold tracking-tight text-[#f1f5f9]"
            >
              Daily Streak Reminder
            </h2>
            <p className="text-xs text-[#94a3b8]">
              Protect your streak before midnight
            </p>
          </div>
        </div>
        {!isInline && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reminder settings"
            className="cursor-pointer rounded-xl p-1.5 text-[#94a3b8] transition-colors hover:bg-white/[0.08] hover:text-[#f1f5f9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399]/60"
          >
            <X className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Body */}
      <div
        className={`space-y-4 px-5 py-4 ${
          isInline ? '' : 'max-h-[75vh] overflow-y-auto'
        }`}
      >
        {/* Next Scheduled Live Status Pill */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-full border border-white/[0.08] bg-[#0c1018]/90 px-3.5 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${
                settings.enabled && runtimeInfo.nextScheduledLabel
                  ? 'bg-[#34d399] shadow-[0_0_8px_rgba(52,211,153,0.75)]'
                  : 'bg-[#64748b]'
              }`}
              aria-hidden="true"
            />
            <CalendarClock
              className="h-3.5 w-3.5 shrink-0 text-[#94a3b8]"
              aria-hidden="true"
            />
            <span className="truncate text-xs font-medium text-[#f1f5f9]">
              {settings.enabled && runtimeInfo.nextScheduledLabel
                ? `Next: ${runtimeInfo.nextScheduledLabel}`
                : 'Reminders paused'}
            </span>
          </div>
          {runtimeInfo.isNative &&
            settings.enabled &&
            runtimeInfo.scheduledCount > 0 && (
              <span className="shrink-0 rounded-full border border-[#22c55e]/30 bg-[#22c55e]/12 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-[#34d399]">
                {runtimeInfo.scheduledCount}{' '}
                {runtimeInfo.scheduledCount === 1 ? 'day' : 'days'} queued
              </span>
            )}
        </div>

        {/* Enable/Disable Switch */}
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-[#0c1018]/90 px-4 py-3.5">
          <div>
            <p className="text-sm font-medium text-[#f1f5f9]">
              Enable Daily Reminder
            </p>
            <p className="text-xs text-[#94a3b8]">
              Notify once a day if tasks are still incomplete
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.enabled}
            aria-label="Enable daily reminder"
            onClick={handleToggleEnabled}
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399]/60 ${
              settings.enabled
                ? 'border-[#22c55e]/70 bg-[#10b981] shadow-[0_0_14px_rgba(16,185,129,0.35)]'
                : 'border-white/[0.1] bg-white/[0.08]'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                settings.enabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* Time Picker + Quick Presets */}
        <div className="rounded-2xl border border-white/[0.07] bg-[#0c1018]/90 px-4 py-3.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="reminder-time-input"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#f1f5f9]"
            >
              <Clock className="h-4 w-4 text-[#fb923c]" aria-hidden="true" />
              <span>Reminder Time</span>
            </label>
            <span className="rounded-full border border-[#f97316]/35 bg-[#f97316]/12 px-2.5 py-0.5 font-mono text-sm font-bold text-[#fb923c] shadow-[0_0_16px_rgba(249,115,22,0.2)]">
              {formatTime12h(settings.time)}
            </span>
          </div>

          <div
            className="mt-3 grid grid-cols-4 gap-1.5"
            role="group"
            aria-label="Quick time presets"
          >
            {TIME_PRESETS.map((preset) => {
              const isSelected = settings.time === preset.value;
              return (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => onUpdateSettings({ time: preset.value })}
                  className={`cursor-pointer rounded-full border px-2 py-1.5 text-[11px] font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f97316]/50 ${
                    isSelected
                      ? 'border-[#f97316]/60 bg-[#f97316]/20 text-[#fb923c] shadow-[0_0_12px_rgba(249,115,22,0.18)]'
                      : 'border-white/[0.08] bg-white/[0.03] text-[#94a3b8] hover:border-white/[0.16] hover:text-[#f1f5f9]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <input
            id="reminder-time-input"
            type="time"
            value={settings.time}
            onChange={(e) => {
              if (e.target.value) {
                onUpdateSettings({ time: e.target.value });
              }
            }}
            style={{ colorScheme: 'dark' }}
            className="mt-3 w-full rounded-xl border border-white/[0.08] bg-[#111622] px-3.5 py-2.5 font-mono text-sm text-[#f1f5f9] transition-colors focus:border-[#34d399]/60 focus:outline-none focus:ring-2 focus:ring-[#34d399]/20"
          />
        </div>

        {/* Sound Toggle */}
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-[#0c1018]/90 px-4 py-3.5">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                settings.soundEnabled
                  ? 'border-[#22c55e]/30 bg-[#22c55e]/12 text-[#34d399]'
                  : 'border-white/[0.08] bg-white/[0.04] text-[#64748b]'
              }`}
            >
              {settings.soundEnabled ? (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              )}
            </div>
            <div>
              <p className="text-sm font-medium text-[#f1f5f9]">
                Alert Chime Sound
              </p>
              <p className="text-xs text-[#94a3b8]">
                Play a gentle chime when the reminder fires
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.soundEnabled}
            aria-label="Toggle alert chime sound"
            onClick={() =>
              onUpdateSettings({ soundEnabled: !settings.soundEnabled })
            }
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399]/60 ${
              settings.soundEnabled
                ? 'border-[#22c55e]/70 bg-[#10b981] shadow-[0_0_14px_rgba(16,185,129,0.35)]'
                : 'border-white/[0.1] bg-white/[0.08]'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                settings.soundEnabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* Platform-Aware Permission Card */}
        <div className="space-y-3 rounded-2xl border border-white/[0.07] bg-[#0c1018]/90 px-4 py-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-sm font-medium text-[#f1f5f9]">
              {permissionStatus === 'granted' ? (
                <ShieldCheck
                  className="h-4 w-4 text-[#34d399]"
                  aria-hidden="true"
                />
              ) : permissionStatus === 'denied' ? (
                <ShieldAlert
                  className="h-4 w-4 text-rose-400"
                  aria-hidden="true"
                />
              ) : (
                <ShieldQuestion
                  className="h-4 w-4 text-[#fb923c]"
                  aria-hidden="true"
                />
              )}
              <span>{permissionMeta.heading}</span>
            </div>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-wide ${permissionMeta.badgeClass}`}
            >
              {permissionMeta.label}
            </span>
          </div>

          <p className="text-xs leading-relaxed text-[#94a3b8]">
            {permissionMeta.description}
          </p>

          {isNotificationSupported && permissionStatus === 'default' && (
            <button
              type="button"
              onClick={handleRequestPermission}
              disabled={requestingPermission}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#f59e0b]/45 bg-[#f59e0b]/15 px-3.5 py-2.5 text-xs font-semibold text-[#fb923c] transition-colors hover:bg-[#f59e0b]/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]/50 disabled:cursor-wait disabled:opacity-60"
            >
              <Bell className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {requestingPermission
                  ? 'Requesting Permission...'
                  : permissionMeta.actionLabel}
              </span>
            </button>
          )}

          {/* Android Exact Alarm Timing Row */}
          {runtimeInfo.isNative && runtimeInfo.platform === 'android' && (
            <div className="border-t border-white/[0.06] pt-3">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 text-xs font-medium text-[#f1f5f9]">
                  <AlarmClock
                    className={`h-3.5 w-3.5 ${
                      runtimeInfo.exactAlarmStatus === 'granted'
                        ? 'text-[#34d399]'
                        : 'text-[#fb923c]'
                    }`}
                    aria-hidden="true"
                  />
                  <span>Exact Alarm Timing</span>
                </div>
                <span
                  className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                    runtimeInfo.exactAlarmStatus === 'granted'
                      ? 'border-[#22c55e]/35 bg-[#22c55e]/15 text-[#34d399]'
                      : runtimeInfo.exactAlarmStatus === 'denied'
                        ? 'border-[#f59e0b]/40 bg-[#f59e0b]/15 text-[#fb923c]'
                        : 'border-white/[0.08] bg-white/[0.04] text-[#94a3b8]'
                  }`}
                >
                  {runtimeInfo.exactAlarmStatus === 'granted'
                    ? 'Exact'
                    : runtimeInfo.exactAlarmStatus === 'denied'
                      ? 'Approximate'
                      : 'N/A'}
                </span>
              </div>
              {runtimeInfo.exactAlarmStatus === 'denied' && (
                <div className="mt-2 space-y-2">
                  <p className="text-[11px] leading-relaxed text-[#94a3b8]">
                    Android may delay reminders during battery saving unless
                    exact alarms are allowed.
                  </p>
                  <button
                    type="button"
                    onClick={handleOpenExactAlarm}
                    disabled={openingExactAlarm}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#f97316]/45 bg-[#f97316]/15 px-3 py-2 text-xs font-semibold text-[#fb923c] transition-colors hover:bg-[#f97316]/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f97316]/50 disabled:cursor-wait disabled:opacity-60"
                  >
                    <AlarmClock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {openingExactAlarm
                        ? 'Opening Settings...'
                        : 'Enable Exact Timing'}
                    </span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Smart Suppression Note */}
        <div className="space-y-1 rounded-xl border border-white/[0.06] bg-[#0c1018]/60 px-3.5 py-2.5 text-[11px] text-[#64748b]">
          <p>
            Silently skipped if today is already 100% complete · Fires at most
            once per day
          </p>
          {formattedLastNotified && (
            <p className="font-mono text-[#94a3b8]">
              Last notified: {formattedLastNotified}
            </p>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-white/[0.07] bg-[#0c1018]/50 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleTestClick}
            disabled={sendingTest}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#f97316]/45 bg-gradient-to-r from-[#f97316]/20 to-[#f59e0b]/15 px-3.5 py-2 text-xs font-semibold text-[#fb923c] transition-all hover:from-[#f97316]/30 hover:to-[#f59e0b]/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f97316]/50 disabled:cursor-wait disabled:opacity-60"
          >
            <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{sendingTest ? 'Sending...' : 'Test Reminder'}</span>
          </button>
          {testSentFlash && (
            <span
              role="status"
              aria-live="polite"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#34d399]"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Test reminder sent!</span>
            </span>
          )}
        </div>
        {!isInline && (
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl border border-white/[0.1] bg-white/[0.06] px-4 py-2 text-xs font-semibold text-[#f1f5f9] transition-colors hover:bg-white/[0.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399]/60"
          >
            Done
          </button>
        )}
      </div>
    </div>
  );

  if (isInline) {
    return cardContent;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="presentation"
    >
      {cardContent}
    </div>
  );
}

'use client';

import { useEffect, useState } from 'react';
import {
  Bell,
  BellRing,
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
  onRequestPermission: () => Promise<ReminderPermissionStatus>;
  onTestReminder: () => void;
}

const PERMISSION_META: Record<
  ReminderPermissionStatus,
  {
    label: string;
    badgeClass: string;
    description: string;
  }
> = {
  granted: {
    label: 'Granted',
    badgeClass: 'border-[#39d353]/40 bg-[#39d353]/15 text-[#39d353]',
    description:
      'Desktop/browser notifications are enabled alongside the in-app banner.',
  },
  default: {
    label: 'Not Requested',
    badgeClass: 'border-[#eab308]/40 bg-[#eab308]/12 text-[#eab308]',
    description:
      'Allow browser notifications to get alerted even when this tab is in the background.',
  },
  denied: {
    label: 'Blocked',
    badgeClass: 'border-rose-500/40 bg-rose-500/12 text-rose-400',
    description:
      'Browser notifications are blocked in your browser settings. You will still see the in-app reminder banner.',
  },
  unsupported: {
    label: 'Unsupported',
    badgeClass: 'border-[#30363d] bg-[#21262d] text-[#8b949e]',
    description:
      'This browser does not support Web Notifications. In-app reminder banners will still appear.',
  },
};

export function ReminderSettingsModal({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  permissionStatus,
  isNotificationSupported,
  onRequestPermission,
  onTestReminder,
}: ReminderSettingsModalProps) {
  const [testSentFlash, setTestSentFlash] = useState(false);
  const [requestingPermission, setRequestingPermission] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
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
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!testSentFlash) return;
    const timer = window.setTimeout(() => setTestSentFlash(false), 2500);
    return () => window.clearTimeout(timer);
  }, [testSentFlash]);

  if (!isOpen) return null;

  const permissionMeta = PERMISSION_META[permissionStatus];

  const handleRequestPermission = async () => {
    setRequestingPermission(true);
    try {
      await onRequestPermission();
    } finally {
      setRequestingPermission(false);
    }
  };

  const handleTestClick = () => {
    onTestReminder();
    setTestSentFlash(true);
  };

  const formattedLastNotified =
    settings.lastNotifiedDate && isValidDateKey(settings.lastNotifiedDate)
      ? formatDisplayDate(settings.lastNotifiedDate)
      : settings.lastNotifiedDate;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reminder-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-2xl border border-[#30363d] bg-[#161b22] shadow-2xl animate-toast-slide-in"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#30363d] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#eab308]/35 bg-[#eab308]/10 text-[#eab308]">
              <Bell className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="reminder-modal-title"
                className="text-base font-semibold text-[#e6edf3]"
              >
                Daily Streak Reminder
              </h2>
              <p className="text-xs text-[#8b949e]">
                Protect your streak before midnight
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reminder settings"
            className="cursor-pointer rounded-lg p-1.5 text-[#8b949e] transition-colors hover:bg-[#21262d] hover:text-[#e6edf3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#39d353]/60"
          >
            <X className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="max-h-[75vh] space-y-4 overflow-y-auto px-5 py-4">
          {/* Enable/Disable Switch */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[#30363d] bg-[#0d1117]/70 px-3.5 py-3">
            <div>
              <p className="text-sm font-medium text-[#e6edf3]">
                Enable Daily Reminder
              </p>
              <p className="text-xs text-[#8b949e]">
                Notify once a day if tasks are still incomplete
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.enabled}
              aria-label="Enable daily reminder"
              onClick={() => onUpdateSettings({ enabled: !settings.enabled })}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#39d353]/60 ${
                settings.enabled
                  ? 'border-[#39d353]/70 bg-[#39d353]'
                  : 'border-[#30363d] bg-[#21262d]'
              }`}
            >
              <span
                className={`inline-block h-4.5 w-4.5 rounded-full bg-white shadow transition-transform ${
                  settings.enabled ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          {/* Time Picker */}
          <div className="rounded-xl border border-[#30363d] bg-[#0d1117]/70 px-3.5 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="reminder-time-input"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#e6edf3]"
              >
                <Clock className="h-4 w-4 text-[#8b949e]" aria-hidden="true" />
                <span>Reminder Time</span>
              </label>
              <span className="rounded-md border border-[#30363d] bg-[#161b22] px-2 py-0.5 font-mono text-xs font-semibold text-[#eab308]">
                {formatTime12h(settings.time)}
              </span>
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
              className="mt-2.5 w-full rounded-lg border border-[#30363d] bg-[#161b22] px-3 py-2 font-mono text-sm text-[#e6edf3] transition-colors focus:border-[#39d353]/70 focus:outline-none focus:ring-2 focus:ring-[#39d353]/25"
            />
          </div>

          {/* Sound Toggle */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[#30363d] bg-[#0d1117]/70 px-3.5 py-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#21262d] text-[#8b949e]">
                {settings.soundEnabled ? (
                  <Volume2
                    className="h-4 w-4 text-[#39d353]"
                    aria-hidden="true"
                  />
                ) : (
                  <VolumeX className="h-4 w-4" aria-hidden="true" />
                )}
              </div>
              <div>
                <p className="text-sm font-medium text-[#e6edf3]">
                  Alert Chime Sound
                </p>
                <p className="text-xs text-[#8b949e]">
                  Play a soft tone when the reminder fires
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
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#39d353]/60 ${
                settings.soundEnabled
                  ? 'border-[#39d353]/70 bg-[#39d353]'
                  : 'border-[#30363d] bg-[#21262d]'
              }`}
            >
              <span
                className={`inline-block h-4.5 w-4.5 rounded-full bg-white shadow transition-transform ${
                  settings.soundEnabled ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          {/* Browser Notification Permission Card */}
          <div className="rounded-xl border border-[#30363d] bg-[#0d1117]/70 px-3.5 py-3">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-sm font-medium text-[#e6edf3]">
                {permissionStatus === 'granted' ? (
                  <ShieldCheck
                    className="h-4 w-4 text-[#39d353]"
                    aria-hidden="true"
                  />
                ) : permissionStatus === 'denied' ? (
                  <ShieldAlert
                    className="h-4 w-4 text-rose-400"
                    aria-hidden="true"
                  />
                ) : (
                  <ShieldQuestion
                    className="h-4 w-4 text-[#eab308]"
                    aria-hidden="true"
                  />
                )}
                <span>Browser Notifications</span>
              </div>
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${permissionMeta.badgeClass}`}
              >
                {permissionMeta.label}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#8b949e]">
              {permissionMeta.description}
            </p>
            {isNotificationSupported && permissionStatus === 'default' && (
              <button
                type="button"
                onClick={handleRequestPermission}
                disabled={requestingPermission}
                className="mt-2.5 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#eab308]/45 bg-[#eab308]/12 px-3 py-2 text-xs font-semibold text-[#eab308] transition-colors hover:bg-[#eab308]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#eab308]/50 disabled:cursor-wait disabled:opacity-60"
              >
                <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {requestingPermission
                    ? 'Requesting Permission...'
                    : 'Allow Browser Notifications'}
                </span>
              </button>
            )}
          </div>

          {/* Smart Suppression Note */}
          <div className="space-y-1 rounded-lg border border-[#21262d] bg-[#0d1117]/40 px-3 py-2.5 text-[11px] text-[#8b949e]">
            <p>
              Silently skipped if today is already 100% complete · Fires at most
              once per day
            </p>
            {formattedLastNotified && (
              <p className="font-mono text-[#8b949e]/85">
                Last notified: {formattedLastNotified}
              </p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#30363d] bg-[#0d1117]/40 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTestClick}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#f97316]/45 bg-[#f97316]/15 px-3 py-2 text-xs font-semibold text-[#f97316] transition-colors hover:bg-[#f97316]/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f97316]/50"
            >
              <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Test Reminder</span>
            </button>
            {testSentFlash && (
              <span
                role="status"
                aria-live="polite"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#39d353]"
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Test reminder sent!</span>
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-[#30363d] bg-[#21262d] px-4 py-2 text-xs font-semibold text-[#e6edf3] transition-colors hover:bg-[#30363d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#39d353]/60"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

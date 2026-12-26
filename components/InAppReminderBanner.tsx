'use client';

import { Bell, Settings2, X } from 'lucide-react';
import type { ReminderBanner } from '@/types/streak';

export interface InAppReminderBannerProps {
  activeBanner: ReminderBanner | null;
  onDismiss: () => void;
  onOpenSettings?: () => void;
}

export function InAppReminderBanner({
  activeBanner,
  onDismiss,
  onOpenSettings,
}: InAppReminderBannerProps) {
  if (!activeBanner) return null;

  return (
    <div
      role="alert"
      aria-live="polite"
      className="animate-toast-slide-in rounded-2xl border border-[#f59e0b]/35 bg-[#111622]/85 bg-gradient-to-r from-[#f97316]/16 via-[#111622]/90 to-[#111622]/85 px-4 py-3.5 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_12px_32px_rgba(0,0,0,0.45)]"
    >
      <div className="flex items-start gap-3">
        <div
          className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#f97316]/35 bg-[#f97316]/18 text-[#fb923c] shadow-[0_0_18px_rgba(249,115,22,0.2)]"
          aria-hidden="true"
        >
          <Bell className="h-4.5 w-4.5" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-[#f1f5f9]">
              {activeBanner.title}
            </p>
            {activeBanner.isTest && (
              <span className="rounded-full border border-[#f97316]/45 bg-[#f97316]/15 px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#fb923c]">
                TEST PREVIEW
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs leading-relaxed text-[#94a3b8]">
            {activeBanner.body}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="hidden cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#0c1018]/90 px-3 py-1.5 text-xs font-medium text-[#f1f5f9] transition-colors hover:border-white/[0.18] hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]/60 sm:inline-flex"
            >
              <Settings2 className="h-3.5 w-3.5 text-[#94a3b8]" aria-hidden="true" />
              <span>Settings</span>
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss reminder banner"
            className="cursor-pointer rounded-xl p-1.5 text-[#64748b] transition-colors hover:bg-white/[0.08] hover:text-[#f1f5f9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]/60"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {onOpenSettings && (
        <div className="mt-2.5 flex justify-end sm:hidden">
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#0c1018]/90 px-3 py-1.5 text-xs font-medium text-[#f1f5f9] transition-colors hover:bg-white/[0.08]"
          >
            <Settings2 className="h-3.5 w-3.5 text-[#94a3b8]" aria-hidden="true" />
            <span>Open Settings</span>
          </button>
        </div>
      )}
    </div>
  );
}

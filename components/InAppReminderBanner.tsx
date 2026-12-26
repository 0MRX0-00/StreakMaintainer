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
      className="animate-toast-slide-in rounded-xl border border-[#eab308]/45 bg-gradient-to-r from-[#eab308]/15 via-[#161b22] to-[#161b22] px-4 py-3 shadow-lg"
    >
      <div className="flex items-start gap-3">
        <div
          className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#eab308]/40 bg-[#eab308]/15 text-[#eab308]"
          aria-hidden="true"
        >
          <Bell className="h-4 w-4" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-[#e6edf3]">
              {activeBanner.title}
            </p>
            {activeBanner.isTest && (
              <span className="rounded border border-[#f97316]/45 bg-[#f97316]/15 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-[#f97316]">
                TEST PREVIEW
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs leading-relaxed text-[#e6edf3]/80">
            {activeBanner.body}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="hidden cursor-pointer items-center gap-1 rounded-lg border border-[#30363d] bg-[#21262d] px-2.5 py-1.5 text-xs font-medium text-[#e6edf3] transition-colors hover:border-[#484f58] hover:bg-[#30363d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#eab308]/60 sm:inline-flex"
            >
              <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Settings</span>
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss reminder banner"
            className="cursor-pointer rounded-lg p-1.5 text-[#8b949e] transition-colors hover:bg-[#21262d] hover:text-[#e6edf3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#eab308]/60"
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
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#30363d] bg-[#21262d] px-2.5 py-1 text-xs font-medium text-[#e6edf3] transition-colors hover:bg-[#30363d]"
          >
            <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Open Settings</span>
          </button>
        </div>
      )}
    </div>
  );
}

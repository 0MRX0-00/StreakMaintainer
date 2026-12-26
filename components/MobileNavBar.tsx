'use client';

import { BarChart3, Bell, Flame } from 'lucide-react';

export type MobileTab = 'today' | 'insights' | 'reminders';

export interface MobileNavBarProps {
  activeTab: MobileTab;
  onChangeTab: (tab: MobileTab) => void;
  reminderEnabled: boolean;
  reminderNeedsAttention: boolean;
}

const TABS: readonly {
  id: MobileTab;
  label: string;
  icon: typeof Flame;
}[] = [
  { id: 'today', label: 'Today', icon: Flame },
  { id: 'insights', label: 'Insights', icon: BarChart3 },
  { id: 'reminders', label: 'Reminders', icon: Bell },
];

export function MobileNavBar({
  activeTab,
  onChangeTab,
  reminderEnabled,
  reminderNeedsAttention,
}: MobileNavBarProps) {
  return (
    <nav
      aria-label="Primary mobile navigation"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 pb-safe lg:hidden"
    >
      <div className="mx-auto max-w-md px-3 pb-3">
        <div
          role="tablist"
          aria-label="App sections"
          className="glass-chrome pointer-events-auto grid grid-cols-3 gap-1 rounded-2xl p-1.5"
        >
          {TABS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            const showDot =
              id === 'reminders' && (reminderEnabled || reminderNeedsAttention);

            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onChangeTab(id)}
                className={`relative flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl px-3 pb-3 pt-2 text-[11px] font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399]/60 ${
                  isActive
                    ? 'bg-gradient-to-b from-white/[0.12] to-white/[0.05] text-[#f1f5f9] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                    : 'text-[#64748b] hover:text-[#94a3b8]'
                }`}
              >
                <div className="relative flex items-center justify-center">
                  <Icon
                    className={`h-5 w-5 transition-all duration-200 ${
                      isActive
                        ? id === 'today'
                          ? 'fill-[#f97316]/30 text-[#fb923c]'
                          : id === 'insights'
                            ? 'text-[#34d399]'
                            : 'text-[#f59e0b]'
                        : 'text-current'
                    }`}
                    strokeWidth={isActive ? 2.2 : 1.9}
                    aria-hidden="true"
                  />
                  {showDot && (
                    <span
                      aria-hidden="true"
                      className={`absolute -right-1 -top-0.5 h-2 w-2 rounded-full ring-2 ring-[#0c1018] ${
                        reminderNeedsAttention
                          ? 'bg-[#f97316]'
                          : 'bg-[#34d399]'
                      }`}
                    />
                  )}
                </div>
                <span className="leading-none tracking-tight">{label}</span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className={`absolute bottom-1 h-0.5 w-6 rounded-full ${
                      id === 'today'
                        ? 'bg-[#fb923c]'
                        : id === 'insights'
                          ? 'bg-[#34d399]'
                          : 'bg-[#f59e0b]'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}

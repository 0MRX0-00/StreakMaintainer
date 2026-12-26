'use client';

import { useEffect, type CSSProperties } from 'react';
import { Flame, Sparkles, Trophy, X } from 'lucide-react';
import type { StreakCelebrationEvent } from '@/types/streak';

export interface CelebrationToastProps {
  event: StreakCelebrationEvent | null;
  onDismiss: () => void;
}

interface ConfettiParticle {
  id: number;
  left: string;
  color: string;
  delay: string;
  duration: string;
  driftX: string;
  width: number;
  height: number;
  rounded: boolean;
}

const CONFETTI_COLORS = [
  '#34d399',
  '#f97316',
  '#f59e0b',
  '#10b981',
  '#818cf8',
  '#f1f5f9',
] as const;

const MILESTONE_LABELS: Record<number, string> = {
  3: 'Spark Tier Unlocked!',
  7: 'Blaze Tier Unlocked!',
  14: 'Inferno Tier Unlocked!',
  30: 'Titan Tier Unlocked!',
  60: 'Phoenix Tier Unlocked!',
  100: 'Legend Tier Unlocked!',
};

const CONFETTI_PARTICLES: readonly ConfettiParticle[] = Array.from(
  { length: 26 },
  (_, index) => {
    const spread = (index * 3.9 + 2) % 96;
    const drift = ((index % 7) - 3) * 30;
    const delayMs = (index % 6) * 85;
    const durationS = 2.1 + (index % 5) * 0.24;
    const isCircle = index % 3 === 0;
    return {
      id: index,
      left: `${spread.toFixed(1)}%`,
      color: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
      delay: `${delayMs}ms`,
      duration: `${durationS.toFixed(2)}s`,
      driftX: `${drift}px`,
      width: isCircle ? 8 : 7,
      height: isCircle ? 8 : 12,
      rounded: isCircle,
    };
  },
);

export function CelebrationToast({ event, onDismiss }: CelebrationToastProps) {
  useEffect(() => {
    if (!event) return;
    const timer = window.setTimeout(() => {
      onDismiss();
    }, 4800);
    return () => window.clearTimeout(timer);
  }, [event, onDismiss]);

  if (!event) return null;

  const taskWord = event.count === 1 ? 'task' : 'tasks';
  const milestoneLabel = MILESTONE_LABELS[event.streak];

  return (
    <>
      {/* Deterministic CSS confetti burst (respects prefers-reduced-motion) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-50 overflow-hidden motion-reduce:hidden"
      >
        {CONFETTI_PARTICLES.map((particle) => {
          const style: CSSProperties & {
            '--confetti-x': string;
            '--confetti-duration': string;
          } = {
            left: particle.left,
            top: '-16px',
            width: `${particle.width}px`,
            height: `${particle.height}px`,
            backgroundColor: particle.color,
            borderRadius: particle.rounded ? '9999px' : '2px',
            animationDelay: particle.delay,
            '--confetti-x': particle.driftX,
            '--confetti-duration': particle.duration,
          };
          return (
            <span
              key={particle.id}
              className="animate-confetti-fall absolute opacity-0"
              style={style}
            />
          );
        })}
      </div>

      {/* Elevated Glass Celebration Toast */}
      <div className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4 pt-safe sm:justify-end sm:px-6">
        <div
          role="status"
          aria-live="polite"
          className="glass-card pointer-events-auto animate-toast-slide-in flex w-full max-w-sm items-center gap-3.5 rounded-2xl border-[#34d399]/40 px-4 py-3.5 shadow-[0_18px_42px_rgba(0,0,0,0.6),0_0_28px_rgba(52,211,153,0.2)]"
        >
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#f97316]/40 bg-gradient-to-br from-[#34d399]/25 via-[#f59e0b]/20 to-[#f97316]/30 shadow-[0_0_18px_rgba(249,115,22,0.28)]"
            aria-hidden="true"
          >
            {milestoneLabel ? (
              <Trophy className="h-5 w-5 text-[#fbbf24]" />
            ) : (
              <Flame className="h-5 w-5 fill-[#f97316] text-[#fb923c]" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="truncate text-sm font-bold text-[#34d399]">
                {milestoneLabel ?? 'Streak Earned!'}
              </p>
              <Sparkles
                className="h-3.5 w-3.5 shrink-0 text-[#f59e0b]"
                aria-hidden="true"
              />
            </div>
            <p className="mt-0.5 text-xs font-medium text-[#f1f5f9]">
              <span className="tabular-nums font-semibold">{event.streak}</span>
              -day streak locked in
            </p>
            <p className="text-[11px] text-[#94a3b8]">
              All {event.count} {taskWord} completed today
            </p>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss streak celebration"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#64748b] transition-colors hover:bg-white/[0.08] hover:text-[#f1f5f9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399]/60"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </>
  );
}

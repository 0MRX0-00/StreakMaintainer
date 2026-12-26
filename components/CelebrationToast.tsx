'use client';

import { useEffect, type CSSProperties } from 'react';
import { Flame, Sparkles, X } from 'lucide-react';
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
  '#39d353',
  '#f97316',
  '#eab308',
  '#26a641',
  '#38bdf8',
  '#e6edf3',
] as const;

const CONFETTI_PARTICLES: readonly ConfettiParticle[] = Array.from(
  { length: 24 },
  (_, index) => {
    const spread = (index * 4.1 + 2) % 96;
    const drift = ((index % 7) - 3) * 28;
    const delayMs = (index % 6) * 90;
    const durationS = 2.1 + (index % 5) * 0.25;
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
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [event, onDismiss]);

  if (!event) return null;

  const taskWord = event.count === 1 ? 'task' : 'tasks';

  return (
    <>
      {/* Lightweight deterministic CSS confetti burst */}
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

      {/* Celebratory Toast */}
      <div className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4 sm:justify-end sm:px-6">
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-auto animate-toast-slide-in flex w-full max-w-sm items-center gap-3 rounded-xl border border-[#39d353]/50 bg-[#161b22]/95 px-4 py-3 shadow-[0_12px_36px_rgba(0,0,0,0.55),0_0_24px_rgba(57,211,83,0.18)] backdrop-blur-sm"
        >
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#f97316]/40 bg-gradient-to-br from-[#39d353]/20 to-[#f97316]/25"
            aria-hidden="true"
          >
            <Flame className="h-5 w-5 fill-[#f97316] text-[#f97316]" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="truncate text-sm font-bold text-[#39d353]">
                Streak Earned!
              </p>
              <Sparkles
                className="h-3.5 w-3.5 shrink-0 text-[#eab308]"
                aria-hidden="true"
              />
            </div>
            <p className="mt-0.5 text-xs font-medium text-[#e6edf3]">
              {event.streak}-day streak locked in
            </p>
            <p className="text-[11px] text-[#8b949e]">
              All {event.count} {taskWord} completed today
            </p>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss streak celebration"
            className="cursor-pointer rounded-lg p-1 text-[#8b949e] transition-colors hover:bg-[#21262d] hover:text-[#e6edf3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#39d353]/60"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </>
  );
}

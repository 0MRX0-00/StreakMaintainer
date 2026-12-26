'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Flame, Sparkles, Trophy, X } from 'lucide-react';
import type { StreakCelebrationEvent } from '@/types/streak';

export interface CelebrationToastProps {
  event: StreakCelebrationEvent | null;
  onDismiss: () => void;
}

export interface ConfettiPoppersProps {
  burstId: number;
}

interface ConfettiParticle {
  id: number;
  left: string;
  color: string;
  delayMs: number;
  durationMs: number;
  driftX: string;
  width: number;
  height: number;
  rounded: boolean;
}

interface PopperParticle {
  id: number;
  originLeft: string;
  originTop: string;
  color: string;
  delayMs: number;
  durationMs: number;
  x1: string;
  y1: string;
  x2: string;
  y2: string;
  r1: string;
  r2: string;
  width: number;
  height: number;
  borderRadius: string;
}

const CONFETTI_COLORS = [
  '#34d399',
  '#f97316',
  '#f59e0b',
  '#10b981',
  '#818cf8',
  '#f1f5f9',
] as const;

const POPPER_COLORS = [
  '#34d399',
  '#f97316',
  '#fbbf24',
  '#38bdf8',
  '#fb7185',
  '#a78bfa',
  '#fde047',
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
  { length: 30 },
  (_, index) => {
    const spread = (index * 3.4 + 2) % 96;
    const drift = ((index % 7) - 3) * 32;
    const delayMs = (index % 6) * 75;
    const durationMs = Math.round((2.05 + (index % 5) * 0.24) * 1000);
    const isCircle = index % 3 === 0;
    return {
      id: index,
      left: `${spread.toFixed(1)}%`,
      color: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
      delayMs,
      durationMs,
      driftX: `${drift}px`,
      width: isCircle ? 8 : 7,
      height: isCircle ? 8 : 13,
      rounded: isCircle,
    };
  },
);

function buildPopperParticles(): PopperParticle[] {
  const particles: PopperParticle[] = [];

  // Left & right side-cannon popper arcs (14 each)
  for (let side = 0; side < 2; side += 1) {
    const dir = side === 0 ? 1 : -1;
    const originLeft = side === 0 ? '4%' : '96%';

    for (let i = 0; i < 14; i += 1) {
      const idx = side * 14 + i;
      const spreadX = 48 + ((i * 29) % 210);
      const liftY = 140 + ((i * 43) % 230);
      const fallDrift = spreadX + 35 + ((i * 19) % 105);
      const dropY = 110 + ((i * 37) % 190);
      const shapeMod = i % 3;
      const durationMs = Math.round((1.45 + (i % 5) * 0.14) * 1000);
      const delayMs = (i % 4) * 35;

      particles.push({
        id: idx,
        originLeft,
        originTop: '62%',
        color: POPPER_COLORS[idx % POPPER_COLORS.length],
        delayMs,
        durationMs,
        x1: `${Math.round(dir * spreadX)}px`,
        y1: `${Math.round(-liftY)}px`,
        x2: `${Math.round(dir * fallDrift)}px`,
        y2: `${Math.round(dropY)}px`,
        r1: `${dir * (140 + (i % 4) * 55)}deg`,
        r2: `${dir * (420 + (i % 5) * 90)}deg`,
        width: shapeMod === 0 ? 8 : shapeMod === 1 ? 6 : 10,
        height: shapeMod === 0 ? 8 : shapeMod === 1 ? 14 : 6,
        borderRadius: shapeMod === 0 ? '9999px' : '2px',
      });
    }
  }

  // Top sprinkle popper burst (10 particles)
  for (let i = 0; i < 10; i += 1) {
    const idx = 28 + i;
    const leftPct = 14 + i * 7.8;
    const drift = ((i % 2 === 0 ? 1 : -1) * (18 + (i % 4) * 18));
    particles.push({
      id: idx,
      originLeft: `${leftPct.toFixed(1)}%`,
      originTop: '-2%',
      color: POPPER_COLORS[(idx + 2) % POPPER_COLORS.length],
      delayMs: (i % 5) * 50,
      durationMs: Math.round((1.6 + (i % 4) * 0.15) * 1000),
      x1: `${Math.round(drift * 0.55)}px`,
      y1: `${110 + (i % 3) * 55}px`,
      x2: `${Math.round(drift)}px`,
      y2: `${480 + (i % 4) * 90}px`,
      r1: `${180 + i * 24}deg`,
      r2: `${540 + i * 38}deg`,
      width: i % 2 === 0 ? 7 : 9,
      height: i % 2 === 0 ? 12 : 9,
      borderRadius: i % 2 === 0 ? '2px' : '9999px',
    });
  }

  return particles;
}

const POPPER_PARTICLES: readonly PopperParticle[] = buildPopperParticles();

export function ConfettiPoppers({ burstId }: ConfettiPoppersProps) {
  const [activeBurstId, setActiveBurstId] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (burstId <= 0) return;
    setActiveBurstId(burstId);
    const timer = window.setTimeout(() => {
      setActiveBurstId((current) => (current === burstId ? null : current));
    }, 2200);
    return () => window.clearTimeout(timer);
  }, [burstId]);

  useEffect(() => {
    if (activeBurstId === null) return;
    const container = containerRef.current;
    if (!container) return;

    const animations: Animation[] = [];
    Array.from(container.children).forEach((child, index) => {
      const particle = POPPER_PARTICLES[index];
      if (!particle || !(child instanceof HTMLElement)) return;

      if (typeof child.animate === 'function') {
        animations.push(
          child.animate(
            [
              {
                opacity: 1,
                transform: 'translate3d(0, 0, 0) scale(0.35) rotate(0deg)',
              },
              {
                offset: 0.28,
                opacity: 1,
                transform: `translate3d(${particle.x1}, ${particle.y1}, 0) scale(1.1) rotate(${particle.r1})`,
              },
              {
                offset: 0.72,
                opacity: 0.95,
              },
              {
                opacity: 0,
                transform: `translate3d(${particle.x2}, ${particle.y2}, 0) scale(0.8) rotate(${particle.r2})`,
              },
            ],
            {
              duration: particle.durationMs,
              delay: particle.delayMs,
              easing: 'cubic-bezier(0.18, 0.72, 0.34, 1)',
              fill: 'forwards',
            },
          ),
        );
      } else {
        child.classList.add('animate-popper-burst');
      }
    });

    return () => {
      animations.forEach((anim) => anim.cancel());
    };
  }, [activeBurstId]);

  if (activeBurstId === null) return null;

  return (
    <div
      ref={containerRef}
      key={activeBurstId}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      {POPPER_PARTICLES.map((particle) => {
        const style: CSSProperties & {
          '--pop-x1': string;
          '--pop-y1': string;
          '--pop-x2': string;
          '--pop-y2': string;
          '--pop-r1': string;
          '--pop-r2': string;
          '--pop-duration': string;
        } = {
          left: particle.originLeft,
          top: particle.originTop,
          width: `${particle.width}px`,
          height: `${particle.height}px`,
          backgroundColor: particle.color,
          borderRadius: particle.borderRadius,
          animationDelay: `${particle.delayMs}ms`,
          '--pop-x1': particle.x1,
          '--pop-y1': particle.y1,
          '--pop-x2': particle.x2,
          '--pop-y2': particle.y2,
          '--pop-r1': particle.r1,
          '--pop-r2': particle.r2,
          '--pop-duration': `${particle.durationMs}ms`,
        };
        return (
          <span
            key={particle.id}
            className="absolute opacity-0"
            style={style}
          />
        );
      })}
    </div>
  );
}

export function CelebrationToast({ event, onDismiss }: CelebrationToastProps) {
  const confettiRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!event) return;
    const timer = window.setTimeout(() => {
      onDismiss();
    }, 4800);
    return () => window.clearTimeout(timer);
  }, [event, onDismiss]);

  useEffect(() => {
    if (!event) return;
    const container = confettiRef.current;
    if (!container) return;

    const animations: Animation[] = [];
    Array.from(container.children).forEach((child, index) => {
      const particle = CONFETTI_PARTICLES[index];
      if (!particle || !(child instanceof HTMLElement)) return;

      if (typeof child.animate === 'function') {
        animations.push(
          child.animate(
            [
              {
                opacity: 1,
                transform: 'translate3d(0, -12vh, 0) rotate(0deg)',
              },
              {
                offset: 0.8,
                opacity: 1,
              },
              {
                opacity: 0,
                transform: `translate3d(${particle.driftX}, 105vh, 0) rotate(720deg)`,
              },
            ],
            {
              duration: particle.durationMs,
              delay: particle.delayMs,
              easing: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
              fill: 'forwards',
            },
          ),
        );
      } else {
        child.classList.add('animate-confetti-fall');
      }
    });

    return () => {
      animations.forEach((anim) => anim.cancel());
    };
  }, [event]);

  if (!event) return null;

  const taskWord = event.count === 1 ? 'task' : 'tasks';
  const milestoneLabel = MILESTONE_LABELS[event.streak];

  return (
    <>
      {/* Deterministic confetti burst */}
      <div
        ref={confettiRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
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
            animationDelay: `${particle.delayMs}ms`,
            '--confetti-x': particle.driftX,
            '--confetti-duration': `${particle.durationMs}ms`,
          };
          return (
            <span
              key={particle.id}
              className="absolute opacity-0"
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

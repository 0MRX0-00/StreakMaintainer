import { DateTime, IANAZone } from 'luxon';
import { ApiError } from '../utils/ApiError';

export interface DayContext {
  utcDate: Date;
  todayKey: string;
  yesterdayKey: string;
  timezone: string;
}

export function resolveTimezone(timezone?: string): string {
  if (!timezone || typeof timezone !== 'string' || !timezone.trim()) {
    return 'UTC';
  }
  const trimmed = timezone.trim();
  if (!IANAZone.isValidZone(trimmed)) {
    throw new ApiError(400, `Invalid timezone: ${trimmed}`);
  }
  return trimmed;
}

/**
 * Computes UTC timestamp and calendar day keys ('YYYY-MM-DD') in the user's IANA timezone.
 * Using Luxon's calendar arithmetic handles DST transitions accurately.
 */
export function getDayContext(timezone: string, now?: Date): DayContext {
  const utcNow = now
    ? DateTime.fromJSDate(now, { zone: 'utc' })
    : DateTime.utc();
  const localNow = utcNow.setZone(timezone);
  const todayKey = localNow.toISODate();
  const yesterdayKey = localNow.minus({ days: 1 }).toISODate();

  if (!todayKey || !yesterdayKey) {
    throw new ApiError(500, 'Failed to compute calendar day context');
  }

  return {
    utcDate: utcNow.toJSDate(),
    todayKey,
    yesterdayKey,
    timezone,
  };
}

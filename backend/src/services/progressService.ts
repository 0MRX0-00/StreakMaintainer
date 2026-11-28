import mongoose from 'mongoose';
import { IProgress, Progress } from '../models/Progress';
import { ApiError } from '../utils/ApiError';
import { getDayContext, resolveTimezone } from './dateService';

export const XP_PER_COMPLETION = 10;
export const XP_PER_LEVEL = 100;

export type CharacterStage = 'Beginner' | 'Apprentice' | 'Warrior';

export interface ProgressDTO {
  habitName: string | null;
  currentStreak: number;
  longestStreak: number;
  totalXp: number;
  currentLevel: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  characterStage: CharacterStage;
  completedToday: boolean;
  lastCompletedDate: Date | null;
  lastCompletedDayKey: string | null;
  timezone: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CompleteProgressResult {
  progress: ProgressDTO;
  xpAwarded: number;
  leveledUp: boolean;
  previousLevel: number;
}

export function calculateLevel(totalXp: number): number {
  return Math.floor(Math.max(0, totalXp) / XP_PER_LEVEL) + 1;
}

export function getCharacterStage(level: number): CharacterStage {
  if (level >= 10) return 'Warrior';
  if (level >= 5) return 'Apprentice';
  return 'Beginner';
}

function toProgressDTO(
  progress: IProgress,
  todayKey: string,
  yesterdayKey: string
): ProgressDTO {
  const completedToday = progress.lastCompletedDayKey === todayKey;
  const isStreakActive =
    completedToday || progress.lastCompletedDayKey === yesterdayKey;
  const effectiveCurrentStreak = isStreakActive ? progress.currentStreak : 0;
  const currentLevel = calculateLevel(progress.totalXp);

  return {
    habitName: progress.habitName,
    currentStreak: effectiveCurrentStreak,
    longestStreak: progress.longestStreak,
    totalXp: progress.totalXp,
    currentLevel,
    xpIntoLevel: progress.totalXp % XP_PER_LEVEL,
    xpForNextLevel: XP_PER_LEVEL,
    characterStage: getCharacterStage(currentLevel),
    completedToday,
    lastCompletedDate: progress.lastCompletedDate,
    lastCompletedDayKey: progress.lastCompletedDayKey,
    timezone: progress.timezone,
    createdAt: progress.createdAt,
    updatedAt: progress.updatedAt,
  };
}

export async function getProgress(
  userId: string,
  timezone?: string,
  now?: Date
): Promise<ProgressDTO> {
  const tz = resolveTimezone(timezone);
  const { todayKey, yesterdayKey } = getDayContext(tz, now);
  const objectUserId = new mongoose.Types.ObjectId(userId);

  let progress = await Progress.findOne({ userId: objectUserId });
  if (!progress) {
    progress = await Progress.create({
      userId: objectUserId,
      habitName: null,
      timezone: tz,
    });
  }

  return toProgressDTO(progress, todayKey, yesterdayKey);
}

export async function completeDailyHabit(
  userId: string,
  timezone?: string,
  now?: Date
): Promise<CompleteProgressResult> {
  const tz = resolveTimezone(timezone);
  const { utcDate, todayKey, yesterdayKey } = getDayContext(tz, now);
  const objectUserId = new mongoose.Types.ObjectId(userId);

  const nextStreakExpr = {
    $cond: {
      if: { $eq: ['$lastCompletedDayKey', yesterdayKey] },
      then: { $add: ['$currentStreak', 1] },
      else: 1,
    },
  };

  const nextTotalXpExpr = { $add: ['$totalXp', XP_PER_COMPLETION] };

  // Atomic conditional update prevents duplicate XP/streak awards on concurrent requests
  const updated = await Progress.findOneAndUpdate(
    {
      userId: objectUserId,
      habitName: { $type: 'string', $ne: '' },
      lastCompletedDayKey: { $ne: todayKey },
    },
    [
      {
        $set: {
          currentStreak: nextStreakExpr,
          longestStreak: {
            $max: ['$longestStreak', nextStreakExpr],
          },
          totalXp: nextTotalXpExpr,
          currentLevel: {
            $add: [
              {
                $floor: {
                  $divide: [nextTotalXpExpr, XP_PER_LEVEL],
                },
              },
              1,
            ],
          },
          lastCompletedDate: utcDate,
          lastCompletedDayKey: todayKey,
          timezone: tz,
          updatedAt: utcDate,
        },
      },
    ],
    { new: true }
  );

  if (!updated) {
    const existing = await Progress.findOne({ userId: objectUserId });
    if (!existing || !existing.habitName) {
      throw new ApiError(
        400,
        'Please create a daily habit before marking it as done.'
      );
    }
    if (existing.lastCompletedDayKey === todayKey) {
      throw new ApiError(409, 'Daily habit already completed today.');
    }
    throw new ApiError(500, 'Could not complete daily habit.');
  }

  const previousTotalXp = updated.totalXp - XP_PER_COMPLETION;
  const previousLevel = calculateLevel(previousTotalXp);
  const dto = toProgressDTO(updated, todayKey, yesterdayKey);

  return {
    progress: dto,
    xpAwarded: XP_PER_COMPLETION,
    leveledUp: dto.currentLevel > previousLevel,
    previousLevel,
  };
}

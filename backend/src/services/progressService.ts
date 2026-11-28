import mongoose from 'mongoose';
import { Habit } from '../models/Habit';
import { IProgress, Progress } from '../models/Progress';
import { ApiError } from '../utils/ApiError';
import { getDayContext, resolveTimezone } from './dateService';
import { HabitDTO, getHabits } from './habitService';

export const XP_PER_COMPLETION = 10;
export const XP_PER_LEVEL = 100;

export type CharacterStage = 'Beginner' | 'Apprentice' | 'Warrior';

export interface ProgressDTO {
  habits: HabitDTO[];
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
  completedHabitId: string;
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
  habits: HabitDTO[],
  todayKey: string,
  yesterdayKey: string
): ProgressDTO {
  const completedToday = progress.lastCompletedDayKey === todayKey;
  const isStreakActive =
    completedToday || progress.lastCompletedDayKey === yesterdayKey;
  const effectiveCurrentStreak = isStreakActive ? progress.currentStreak : 0;
  const currentLevel = calculateLevel(progress.totalXp);

  return {
    habits,
    habitName: habits[0]?.name ?? null,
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

  const habits = await getHabits(userId, tz, now);
  return toProgressDTO(progress, habits, todayKey, yesterdayKey);
}

export async function completeDailyHabit(
  userId: string,
  timezone?: string,
  now?: Date,
  habitId?: string
): Promise<CompleteProgressResult> {
  const tz = resolveTimezone(timezone);
  const { utcDate, todayKey, yesterdayKey } = getDayContext(tz, now);
  const objectUserId = new mongoose.Types.ObjectId(userId);

  let targetHabitId: mongoose.Types.ObjectId;
  if (habitId) {
    if (!mongoose.Types.ObjectId.isValid(habitId)) {
      throw new ApiError(400, 'Invalid habit ID');
    }
    targetHabitId = new mongoose.Types.ObjectId(habitId);
  } else {
    const firstHabit = await Habit.findOne({ userId: objectUserId }).sort({
      createdAt: 1,
    });
    if (!firstHabit) {
      throw new ApiError(
        400,
        'Please create a daily habit before marking it as done.'
      );
    }
    targetHabitId = firstHabit._id;
  }

  const nextHabitStreakExpr = {
    $cond: {
      if: { $eq: ['$lastCompletedDayKey', yesterdayKey] },
      then: { $add: ['$currentStreak', 1] },
      else: 1,
    },
  };

  // Atomic conditional update per habit prevents duplicate XP/streak awards on concurrent requests
  const updatedHabit = await Habit.findOneAndUpdate(
    {
      _id: targetHabitId,
      userId: objectUserId,
      lastCompletedDayKey: { $ne: todayKey },
    },
    [
      {
        $set: {
          currentStreak: nextHabitStreakExpr,
          longestStreak: {
            $max: ['$longestStreak', nextHabitStreakExpr],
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

  if (!updatedHabit) {
    const existingHabit = await Habit.findOne({
      _id: targetHabitId,
      userId: objectUserId,
    });
    if (!existingHabit) {
      throw new ApiError(404, 'Daily habit not found.');
    }
    if (existingHabit.lastCompletedDayKey === todayKey) {
      throw new ApiError(409, 'This habit is already completed today.');
    }
    throw new ApiError(500, 'Could not complete daily habit.');
  }

  const nextGlobalStreakExpr = {
    $cond: {
      if: { $eq: ['$lastCompletedDayKey', todayKey] },
      then: '$currentStreak',
      else: {
        $cond: {
          if: { $eq: ['$lastCompletedDayKey', yesterdayKey] },
          then: { $add: ['$currentStreak', 1] },
          else: 1,
        },
      },
    },
  };

  const nextTotalXpExpr = { $add: ['$totalXp', XP_PER_COMPLETION] };

  const updatedProgress = await Progress.findOneAndUpdate(
    { userId: objectUserId },
    [
      {
        $set: {
          currentStreak: nextGlobalStreakExpr,
          longestStreak: {
            $max: ['$longestStreak', nextGlobalStreakExpr],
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
    { new: true, upsert: true }
  );

  const previousTotalXp = updatedProgress.totalXp - XP_PER_COMPLETION;
  const previousLevel = calculateLevel(previousTotalXp);
  const habits = await getHabits(userId, tz, now);
  const dto = toProgressDTO(updatedProgress, habits, todayKey, yesterdayKey);

  return {
    progress: dto,
    completedHabitId: updatedHabit._id.toString(),
    xpAwarded: XP_PER_COMPLETION,
    leveledUp: dto.currentLevel > previousLevel,
    previousLevel,
  };
}

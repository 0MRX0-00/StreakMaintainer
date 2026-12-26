import { DateTime } from 'luxon';
import mongoose from 'mongoose';
import { Habit } from '../models/Habit';
import { HabitCompletion } from '../models/HabitCompletion';
import { IProgress, Progress } from '../models/Progress';
import { ApiError } from '../utils/ApiError';
import { getDayContext, resolveTimezone } from './dateService';
import { HabitDTO, getHabits } from './habitService';

export const XP_PER_COMPLETION = 10;
export const XP_PER_LEVEL = 100;

export type CharacterStage = 'Beginner' | 'Apprentice' | 'Warrior';
export type StreakStatus = 'completed' | 'at_risk' | 'inactive';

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
  allCompletedToday: boolean;
  completedHabitsToday: number;
  totalHabitsToday: number;
  streakStatus: StreakStatus;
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
  streakIncremented: boolean;
}

export interface UncompleteProgressResult {
  progress: ProgressDTO;
  uncompletedHabitId: string;
  xpDeducted: number;
}

export interface DailyActivityItem {
  date: string;
  completedCount: number;
  totalCount: number;
  allCompleted: boolean;
}

export interface CompletionHistoryDTO {
  month: string;
  todayKey: string;
  currentStreak: number;
  longestStreak: number;
  habitCreatedDate: string | null;
  completedDates: string[];
  dailyActivity: DailyActivityItem[];
  totalActiveHabits: number;
  streakDaysInMonth: number;
}

export interface StreakStats {
  streakDates: string[];
  currentStreak: number;
  longestStreak: number;
  completedToday: boolean;
  streakStatus: StreakStatus;
}

export interface SyncStreakResult {
  progressDoc: IProgress;
  streakIncremented: boolean;
  completedHabitsToday: number;
  totalHabitsToday: number;
}

export function calculateLevel(totalXp: number): number {
  return Math.floor(Math.max(0, totalXp) / XP_PER_LEVEL) + 1;
}

export function getCharacterStage(level: number): CharacterStage {
  if (level >= 10) return 'Warrior';
  if (level >= 5) return 'Apprentice';
  return 'Beginner';
}

function prevDayKey(dateKey: string): string {
  const prev = DateTime.fromISO(dateKey, { zone: 'utc' })
    .minus({ days: 1 })
    .toISODate();
  if (!prev) {
    throw new ApiError(500, `Invalid calendar date key: ${dateKey}`);
  }
  return prev;
}

export function computeStreakStats(
  rawStreakDates: string[],
  todayKey: string,
  yesterdayKey: string
): StreakStats {
  const streakDates = Array.from(
    new Set(rawStreakDates.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)))
  ).sort();
  const dateSet = new Set(streakDates);

  const completedToday = dateSet.has(todayKey);

  let currentStreak = 0;
  let cursor = completedToday
    ? todayKey
    : dateSet.has(yesterdayKey)
      ? yesterdayKey
      : null;
  while (cursor && dateSet.has(cursor)) {
    currentStreak += 1;
    cursor = prevDayKey(cursor);
  }

  let longestStreak = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of streakDates) {
    if (prev !== null && prevDayKey(d) === prev) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longestStreak) longestStreak = run;
    prev = d;
  }

  const streakStatus: StreakStatus = completedToday
    ? 'completed'
    : currentStreak > 0
      ? 'at_risk'
      : 'inactive';

  return {
    streakDates,
    currentStreak,
    longestStreak,
    completedToday,
    streakStatus,
  };
}

function getNormalizedStreakDates(
  progress: Pick<IProgress, 'streakDates' | 'lastCompletedDayKey' | 'currentStreak'>
): string[] {
  if (Array.isArray(progress.streakDates) && progress.streakDates.length > 0) {
    return Array.from(new Set(progress.streakDates)).sort();
  }
  if (progress.lastCompletedDayKey && progress.currentStreak > 0) {
    const backfilled: string[] = [];
    let cursor = progress.lastCompletedDayKey;
    for (let i = 0; i < progress.currentStreak; i += 1) {
      backfilled.push(cursor);
      cursor = prevDayKey(cursor);
    }
    return backfilled.sort();
  }
  return [];
}

export async function syncTodayStreakState(
  objectUserId: mongoose.Types.ObjectId,
  tz: string,
  utcDate: Date,
  todayKey: string,
  yesterdayKey: string
): Promise<SyncStreakResult> {
  const activeHabits = await Habit.find({ userId: objectUserId }).lean();
  const totalHabitsToday = activeHabits.length;
  const completedHabitsToday = activeHabits.filter(
    (h) => h.lastCompletedDayKey === todayKey
  ).length;
  const allCompletedToday =
    totalHabitsToday > 0 && completedHabitsToday === totalHabitsToday;

  let progressDoc = await Progress.findOne({ userId: objectUserId });
  if (!progressDoc) {
    progressDoc = await Progress.create({
      userId: objectUserId,
      habitName: null,
      timezone: tz,
      streakDates: [],
    });
  }

  const initialDates = getNormalizedStreakDates(progressDoc);
  const prevStats = computeStreakStats(initialDates, todayKey, yesterdayKey);
  const streakDatesSet = new Set(initialDates);
  const hadToday = streakDatesSet.has(todayKey);

  if (allCompletedToday) {
    streakDatesSet.add(todayKey);
  } else {
    streakDatesSet.delete(todayKey);
  }

  const stats = computeStreakStats(
    Array.from(streakDatesSet),
    todayKey,
    yesterdayKey
  );

  // Preserve any pre-existing legacy longestStreak exceeding the backfilled run,
  // while still letting uncompleting today's only streak day revert to 0.
  const legacyLongestFloor =
    progressDoc.longestStreak > prevStats.longestStreak
      ? progressDoc.longestStreak
      : 0;

  progressDoc.streakDates = stats.streakDates;
  progressDoc.currentStreak = stats.currentStreak;
  progressDoc.longestStreak = Math.max(stats.longestStreak, legacyLongestFloor);
  progressDoc.currentLevel = calculateLevel(progressDoc.totalXp);
  progressDoc.lastCompletedDayKey =
    stats.streakDates.length > 0
      ? stats.streakDates[stats.streakDates.length - 1]
      : null;

  if (allCompletedToday && !hadToday) {
    progressDoc.lastCompletedDate = utcDate;
  } else if (!allCompletedToday && stats.streakDates.length === 0) {
    progressDoc.lastCompletedDate = null;
  }

  progressDoc.timezone = tz;
  await progressDoc.save();

  return {
    progressDoc,
    streakIncremented: !hadToday && allCompletedToday,
    completedHabitsToday,
    totalHabitsToday,
  };
}

function toProgressDTO(
  progress: IProgress,
  habits: HabitDTO[],
  todayKey: string,
  yesterdayKey: string
): ProgressDTO {
  const stats = computeStreakStats(
    getNormalizedStreakDates(progress),
    todayKey,
    yesterdayKey
  );
  const totalHabitsToday = habits.length;
  const completedHabitsToday = habits.filter((h) => h.completedToday).length;
  const allCompletedToday =
    totalHabitsToday > 0 && completedHabitsToday === totalHabitsToday;
  const streakStatus: StreakStatus = allCompletedToday
    ? 'completed'
    : stats.currentStreak > 0
      ? 'at_risk'
      : 'inactive';
  const currentLevel = calculateLevel(progress.totalXp);

  return {
    habits,
    habitName: habits[0]?.name ?? null,
    currentStreak: stats.currentStreak,
    longestStreak: Math.max(stats.longestStreak, progress.longestStreak),
    totalXp: progress.totalXp,
    currentLevel,
    xpIntoLevel: progress.totalXp % XP_PER_LEVEL,
    xpForNextLevel: XP_PER_LEVEL,
    characterStage: getCharacterStage(currentLevel),
    completedToday: allCompletedToday,
    allCompletedToday,
    completedHabitsToday,
    totalHabitsToday,
    streakStatus,
    lastCompletedDate: progress.lastCompletedDate,
    lastCompletedDayKey:
      stats.streakDates.length > 0
        ? stats.streakDates[stats.streakDates.length - 1]
        : null,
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
      streakDates: [],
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

  // Atomic conditional update prevents duplicate XP/streak awards on concurrent requests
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
      throw new ApiError(409, 'Daily habit already completed today.');
    }
    throw new ApiError(500, 'Could not complete daily habit.');
  }

  // Record immutable completion history (unique index prevents duplicates)
  try {
    await HabitCompletion.create({
      userId: objectUserId,
      habitId: targetHabitId,
      completionDate: todayKey,
      completedAt: utcDate,
    });
  } catch (err: unknown) {
    if (
      typeof err === 'object' &&
      err !== null &&
      'code' in err &&
      (err as { code?: number }).code === 11000
    ) {
      throw new ApiError(409, 'Daily habit already completed today.');
    }
    throw err;
  }

  const nextTotalXpExpr = {
    $add: [{ $ifNull: ['$totalXp', 0] }, XP_PER_COMPLETION],
  };

  const xpUpdated = await Progress.findOneAndUpdate(
    { userId: objectUserId },
    [
      {
        $set: {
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
          streakDates: { $ifNull: ['$streakDates', []] },
          timezone: tz,
          updatedAt: utcDate,
        },
      },
    ],
    { new: true, upsert: true }
  );

  const previousTotalXp = Math.max(0, xpUpdated.totalXp - XP_PER_COMPLETION);
  const previousLevel = calculateLevel(previousTotalXp);

  const syncResult = await syncTodayStreakState(
    objectUserId,
    tz,
    utcDate,
    todayKey,
    yesterdayKey
  );
  const habits = await getHabits(userId, tz, now);
  const dto = toProgressDTO(
    syncResult.progressDoc,
    habits,
    todayKey,
    yesterdayKey
  );

  return {
    progress: dto,
    completedHabitId: updatedHabit._id.toString(),
    xpAwarded: XP_PER_COMPLETION,
    leveledUp: dto.currentLevel > previousLevel,
    previousLevel,
    streakIncremented: syncResult.streakIncremented,
  };
}

export async function uncompleteDailyHabit(
  userId: string,
  timezone?: string,
  now?: Date,
  habitId?: string
): Promise<UncompleteProgressResult> {
  if (!habitId || !mongoose.Types.ObjectId.isValid(habitId)) {
    throw new ApiError(400, 'Invalid habit ID');
  }

  const tz = resolveTimezone(timezone);
  const { utcDate, todayKey, yesterdayKey } = getDayContext(tz, now);
  const objectUserId = new mongoose.Types.ObjectId(userId);
  const targetHabitId = new mongoose.Types.ObjectId(habitId);

  const habit = await Habit.findOne({
    _id: targetHabitId,
    userId: objectUserId,
  });
  if (!habit) {
    throw new ApiError(404, 'Daily habit not found.');
  }

  const deletedCompletion = await HabitCompletion.findOneAndDelete({
    userId: objectUserId,
    habitId: targetHabitId,
    completionDate: todayKey,
  });
  if (!deletedCompletion) {
    throw new ApiError(409, 'Daily habit is not completed today.');
  }

  const remainingCompletions = await HabitCompletion.find({
    userId: objectUserId,
    habitId: targetHabitId,
  })
    .sort({ completionDate: -1 })
    .lean();

  const habitStats = computeStreakStats(
    remainingCompletions.map((c) => c.completionDate),
    todayKey,
    yesterdayKey
  );
  const latestCompletion = remainingCompletions[0] ?? null;

  await Habit.updateOne(
    { _id: targetHabitId, userId: objectUserId },
    {
      $set: {
        currentStreak: habitStats.currentStreak,
        longestStreak: habitStats.longestStreak,
        lastCompletedDayKey: latestCompletion
          ? latestCompletion.completionDate
          : null,
        lastCompletedDate: latestCompletion
          ? latestCompletion.completedAt
          : null,
        timezone: tz,
        updatedAt: utcDate,
      },
    }
  );

  const nextTotalXpExpr = {
    $max: [0, { $subtract: [{ $ifNull: ['$totalXp', 0] }, XP_PER_COMPLETION] }],
  };

  const previousProgress = await Progress.findOneAndUpdate(
    { userId: objectUserId },
    [
      {
        $set: {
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
          streakDates: { $ifNull: ['$streakDates', []] },
          timezone: tz,
          updatedAt: utcDate,
        },
      },
    ],
    { new: false, upsert: true }
  );

  const xpDeducted = Math.min(
    previousProgress?.totalXp ?? 0,
    XP_PER_COMPLETION
  );

  const syncResult = await syncTodayStreakState(
    objectUserId,
    tz,
    utcDate,
    todayKey,
    yesterdayKey
  );
  const habits = await getHabits(userId, tz, now);
  const dto = toProgressDTO(
    syncResult.progressDoc,
    habits,
    todayKey,
    yesterdayKey
  );

  return {
    progress: dto,
    uncompletedHabitId: targetHabitId.toString(),
    xpDeducted,
  };
}

export async function getCompletionHistory(
  userId: string,
  monthParam?: string,
  timezone?: string,
  now?: Date
): Promise<CompletionHistoryDTO> {
  const tz = resolveTimezone(timezone);
  const { todayKey, yesterdayKey } = getDayContext(tz, now);
  const objectUserId = new mongoose.Types.ObjectId(userId);

  const month =
    monthParam && monthParam.trim()
      ? monthParam.trim()
      : todayKey.slice(0, 7);

  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    throw new ApiError(400, 'Month must be formatted as YYYY-MM');
  }

  const [progress, habits, completions] = await Promise.all([
    Progress.findOne({ userId: objectUserId }).lean(),
    Habit.find({ userId: objectUserId }).sort({ createdAt: 1 }).lean(),
    HabitCompletion.find({
      userId: objectUserId,
      completionDate: { $regex: `^${month}-` },
    })
      .sort({ completionDate: 1 })
      .lean(),
  ]);

  const stats = computeStreakStats(
    progress ? getNormalizedStreakDates(progress) : [],
    todayKey,
    yesterdayKey
  );
  const streakDateSet = new Set(stats.streakDates);
  const completedDates = stats.streakDates.filter((d) =>
    d.startsWith(`${month}-`)
  );

  const countByDate = new Map<string, number>();
  for (const c of completions) {
    countByDate.set(
      c.completionDate,
      (countByDate.get(c.completionDate) ?? 0) + 1
    );
  }

  const activeHabitCount = habits.length;
  const allDatesInMonth = Array.from(
    new Set([...countByDate.keys(), ...completedDates])
  ).sort();

  const dailyActivity: DailyActivityItem[] = allDatesInMonth.map((date) => {
    const completedCount = countByDate.get(date) ?? 0;
    return {
      date,
      completedCount,
      totalCount: Math.max(activeHabitCount, completedCount),
      allCompleted: streakDateSet.has(date),
    };
  });

  const habitCreatedDate = habits[0]?.createdAt
    ? DateTime.fromJSDate(habits[0].createdAt, { zone: 'utc' })
        .setZone(tz)
        .toISODate()
    : null;

  return {
    month,
    todayKey,
    currentStreak: stats.currentStreak,
    longestStreak: Math.max(stats.longestStreak, progress?.longestStreak ?? 0),
    habitCreatedDate,
    completedDates,
    dailyActivity,
    totalActiveHabits: activeHabitCount,
    streakDaysInMonth: completedDates.length,
  };
}

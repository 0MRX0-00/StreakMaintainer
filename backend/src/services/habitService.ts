import mongoose from 'mongoose';
import { Habit, IHabit } from '../models/Habit';
import { Progress } from '../models/Progress';
import { ApiError } from '../utils/ApiError';
import { getDayContext, resolveTimezone } from './dateService';
import { syncTodayStreakState } from './progressService';

export interface HabitDTO {
  id: string;
  name: string;
  currentStreak: number;
  longestStreak: number;
  completedToday: boolean;
  lastCompletedDate: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

function validateHabitName(rawName: unknown): string {
  if (typeof rawName !== 'string') {
    throw new ApiError(400, 'Habit name is required');
  }
  const trimmed = rawName.trim();
  if (trimmed.length < 1) {
    throw new ApiError(400, 'Habit name cannot be empty');
  }
  if (trimmed.length > 120) {
    throw new ApiError(400, 'Habit name must be at most 120 characters');
  }
  return trimmed;
}

export function toHabitDTO(
  habit: IHabit,
  todayKey: string,
  yesterdayKey: string
): HabitDTO {
  const completedToday = habit.lastCompletedDayKey === todayKey;
  const isStreakActive =
    completedToday || habit.lastCompletedDayKey === yesterdayKey;

  return {
    id: habit._id.toString(),
    name: habit.name,
    currentStreak: isStreakActive ? habit.currentStreak : 0,
    longestStreak: habit.longestStreak,
    completedToday,
    lastCompletedDate: habit.lastCompletedDate,
    createdAt: habit.createdAt,
    updatedAt: habit.updatedAt,
  };
}

async function migrateLegacyHabitIfNeeded(
  objectUserId: mongoose.Types.ObjectId
): Promise<void> {
  const existingCount = await Habit.countDocuments({ userId: objectUserId });
  if (existingCount > 0) return;

  const progress = await Progress.findOne({ userId: objectUserId });
  if (progress && progress.habitName) {
    await Habit.create({
      userId: objectUserId,
      name: progress.habitName,
      currentStreak: progress.currentStreak,
      longestStreak: progress.longestStreak,
      lastCompletedDate: progress.lastCompletedDate,
      lastCompletedDayKey: progress.lastCompletedDayKey,
      timezone: progress.timezone,
    });
    await Progress.updateOne(
      { _id: progress._id },
      { $set: { habitName: null } }
    );
  }
}

export async function getHabits(
  userId: string,
  timezone?: string,
  now?: Date
): Promise<HabitDTO[]> {
  const tz = resolveTimezone(timezone);
  const { utcDate, todayKey, yesterdayKey } = getDayContext(tz, now);
  const objectUserId = new mongoose.Types.ObjectId(userId);

  const habits = await Habit.find({ userId: objectUserId }).sort({ createdAt: 1 });
  if (habits.length === 0) {
    await migrateLegacyHabitIfNeeded(objectUserId);
    const migrated = await Habit.find({ userId: objectUserId }).sort({ createdAt: 1 });
    return migrated.map((h) => toHabitDTO(h, todayKey, yesterdayKey));
  }
  return habits.map((h) => toHabitDTO(h, todayKey, yesterdayKey));
}

export async function createHabit(
  userId: string,
  rawName: unknown,
  timezone?: string,
  now?: Date
): Promise<HabitDTO> {
  const name = validateHabitName(rawName);
  const tz = resolveTimezone(timezone);
  const { utcDate, todayKey, yesterdayKey } = getDayContext(tz, now);
  const objectUserId = new mongoose.Types.ObjectId(userId);

  const duplicate = await Habit.findOne({ userId: objectUserId, name });
  if (duplicate) {
    throw new ApiError(409, 'You already have a habit with this name.');
  }

  const count = await Habit.countDocuments({ userId: objectUserId });
  if (count >= 20) {
    throw new ApiError(400, 'Maximum of 20 daily habits allowed.');
  }

  const habit = await Habit.create({
    userId: objectUserId,
    name,
    timezone: tz,
  });

  await syncTodayStreakState(objectUserId, tz, utcDate, todayKey, yesterdayKey);

  return toHabitDTO(habit, todayKey, yesterdayKey);
}

export async function updateHabit(
  userId: string,
  habitId: string | undefined,
  rawName: unknown,
  timezone?: string,
  now?: Date
): Promise<HabitDTO> {
  const name = validateHabitName(rawName);
  const tz = resolveTimezone(timezone);
  const { utcDate, todayKey, yesterdayKey } = getDayContext(tz, now);
  const objectUserId = new mongoose.Types.ObjectId(userId);

  let updated: IHabit | null = null;
  if (habitId) {
    if (!mongoose.Types.ObjectId.isValid(habitId)) {
      throw new ApiError(400, 'Invalid habit ID');
    }
    updated = await Habit.findOneAndUpdate(
      { _id: new mongoose.Types.ObjectId(habitId), userId: objectUserId },
      { $set: { name } },
      { new: true }
    );
  } else {
    updated = await Habit.findOneAndUpdate(
      { userId: objectUserId },
      { $set: { name } },
      { new: true, sort: { createdAt: 1 } }
    );
  }

  if (!updated) {
    throw new ApiError(404, 'Daily habit not found.');
  }

  return toHabitDTO(updated, todayKey, yesterdayKey);
}

export async function deleteHabit(
  userId: string,
  habitId: string | undefined,
  timezone?: string,
  now?: Date
): Promise<void> {
  const tz = resolveTimezone(timezone);
  const { utcDate, todayKey, yesterdayKey } = getDayContext(tz, now);
  const objectUserId = new mongoose.Types.ObjectId(userId);

  let deleted: IHabit | null = null;
  if (habitId) {
    if (!mongoose.Types.ObjectId.isValid(habitId)) {
      throw new ApiError(400, 'Invalid habit ID');
    }
    deleted = await Habit.findOneAndDelete({
      _id: new mongoose.Types.ObjectId(habitId),
      userId: objectUserId,
    });
  } else {
    deleted = await Habit.findOneAndDelete(
      { userId: objectUserId },
      { sort: { createdAt: 1 } }
    );
  }

  if (!deleted) {
    throw new ApiError(404, 'Daily habit not found.');
  }

  await syncTodayStreakState(objectUserId, tz, utcDate, todayKey, yesterdayKey);
}

import mongoose from 'mongoose';
import { Progress } from '../models/Progress';
import { ApiError } from '../utils/ApiError';

export interface HabitDTO {
  name: string;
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

export async function getHabit(userId: string): Promise<HabitDTO | null> {
  const progress = await Progress.findOne({
    userId: new mongoose.Types.ObjectId(userId),
  });
  if (!progress || !progress.habitName) {
    return null;
  }
  return {
    name: progress.habitName,
    createdAt: progress.createdAt,
    updatedAt: progress.updatedAt,
  };
}

export async function createHabit(userId: string, rawName: unknown): Promise<HabitDTO> {
  const name = validateHabitName(rawName);
  const objectUserId = new mongoose.Types.ObjectId(userId);

  const updated = await Progress.findOneAndUpdate(
    {
      userId: objectUserId,
      $or: [{ habitName: null }, { habitName: '' }],
    },
    {
      $set: { habitName: name },
    },
    { new: true }
  );

  if (updated) {
    return {
      name: updated.habitName!,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
    };
  }

  const existing = await Progress.findOne({ userId: objectUserId });
  if (!existing) {
    const created = await Progress.create({
      userId: objectUserId,
      habitName: name,
    });
    return {
      name: created.habitName!,
      createdAt: created.createdAt,
      updatedAt: created.updatedAt,
    };
  }

  throw new ApiError(409, 'You already have a daily habit. Edit or delete it first.');
}

export async function updateHabit(userId: string, rawName: unknown): Promise<HabitDTO> {
  const name = validateHabitName(rawName);
  const objectUserId = new mongoose.Types.ObjectId(userId);

  const updated = await Progress.findOneAndUpdate(
    {
      userId: objectUserId,
      habitName: { $type: 'string', $ne: '' },
    },
    {
      $set: { habitName: name },
    },
    { new: true }
  );

  if (!updated || !updated.habitName) {
    throw new ApiError(404, 'No daily habit found. Create one first.');
  }

  return {
    name: updated.habitName,
    createdAt: updated.createdAt,
    updatedAt: updated.updatedAt,
  };
}

export async function deleteHabit(userId: string): Promise<void> {
  const objectUserId = new mongoose.Types.ObjectId(userId);

  const updated = await Progress.findOneAndUpdate(
    {
      userId: objectUserId,
      habitName: { $type: 'string', $ne: '' },
    },
    {
      $set: {
        habitName: null,
        currentStreak: 0,
      },
    },
    { new: true }
  );

  if (!updated) {
    throw new ApiError(404, 'No daily habit found to delete.');
  }
}

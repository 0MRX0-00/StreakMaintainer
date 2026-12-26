import { NextFunction, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import {
  createHabit,
  deleteHabit,
  getHabits,
  updateHabit,
} from '../services/habitService';
import { ApiError } from '../utils/ApiError';

function extractTimezone(req: AuthenticatedRequest): string | undefined {
  const queryTz = typeof req.query.timezone === 'string' ? req.query.timezone : undefined;
  const bodyTz =
    req.body && typeof req.body.timezone === 'string' ? req.body.timezone : undefined;
  const headerTz =
    typeof req.headers['x-timezone'] === 'string' ? req.headers['x-timezone'] : undefined;
  return bodyTz || queryTz || headerTz;
}

export async function handleGetHabit(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.userId) throw new ApiError(401, 'Unauthorized');
    const habits = await getHabits(req.userId, extractTimezone(req));
    res.status(200).json({ habits, habit: habits[0] ?? null });
  } catch (err) {
    next(err);
  }
}

export async function handleCreateHabit(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.userId) throw new ApiError(401, 'Unauthorized');
    const habit = await createHabit(
      req.userId,
      req.body?.name,
      extractTimezone(req)
    );
    res.status(201).json({ habit });
  } catch (err) {
    next(err);
  }
}

export async function handleUpdateHabit(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.userId) throw new ApiError(401, 'Unauthorized');
    const habitId =
      (typeof req.params.id === 'string' ? req.params.id : undefined) ||
      (typeof req.body?.id === 'string' ? req.body.id : undefined);
    const habit = await updateHabit(
      req.userId,
      habitId,
      req.body?.name,
      extractTimezone(req)
    );
    res.status(200).json({ habit });
  } catch (err) {
    next(err);
  }
}

export async function handleDeleteHabit(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.userId) throw new ApiError(401, 'Unauthorized');
    const habitId =
      (typeof req.params.id === 'string' ? req.params.id : undefined) ||
      (typeof req.body?.id === 'string' ? req.body.id : undefined);
    await deleteHabit(req.userId, habitId, extractTimezone(req));
    res.status(200).json({ message: 'Habit deleted successfully' });
  } catch (err) {
    next(err);
  }
}

import { NextFunction, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import {
  completeDailyHabit,
  getCompletionHistory,
  getProgress,
  uncompleteDailyHabit,
} from '../services/progressService';
import { ApiError } from '../utils/ApiError';

function extractTimezone(req: AuthenticatedRequest): string | undefined {
  const queryTz = typeof req.query.timezone === 'string' ? req.query.timezone : undefined;
  const bodyTz =
    req.body && typeof req.body.timezone === 'string' ? req.body.timezone : undefined;
  const headerTz =
    typeof req.headers['x-timezone'] === 'string' ? req.headers['x-timezone'] : undefined;
  return bodyTz || queryTz || headerTz;
}

export async function handleGetProgress(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.userId) throw new ApiError(401, 'Unauthorized');
    const progress = await getProgress(req.userId, extractTimezone(req));
    res.status(200).json({ progress });
  } catch (err) {
    next(err);
  }
}

export async function handleCompleteProgress(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.userId) throw new ApiError(401, 'Unauthorized');
    const habitId =
      req.body && typeof req.body.habitId === 'string' ? req.body.habitId : undefined;
    const result = await completeDailyHabit(
      req.userId,
      extractTimezone(req),
      undefined,
      habitId
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function handleUncompleteProgress(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.userId) throw new ApiError(401, 'Unauthorized');
    const habitId =
      req.body && typeof req.body.habitId === 'string' ? req.body.habitId : undefined;
    const result = await uncompleteDailyHabit(
      req.userId,
      extractTimezone(req),
      undefined,
      habitId
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function handleGetHistory(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.userId) throw new ApiError(401, 'Unauthorized');
    const month = typeof req.query.month === 'string' ? req.query.month : undefined;
    const history = await getCompletionHistory(
      req.userId,
      month,
      extractTimezone(req)
    );
    res.status(200).json({ history });
  } catch (err) {
    next(err);
  }
}

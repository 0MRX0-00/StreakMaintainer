import { NextFunction, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import {
  createHabit,
  deleteHabit,
  getHabit,
  updateHabit,
} from '../services/habitService';
import { ApiError } from '../utils/ApiError';

export async function handleGetHabit(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.userId) throw new ApiError(401, 'Unauthorized');
    const habit = await getHabit(req.userId);
    res.status(200).json({ habit });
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
    const habit = await createHabit(req.userId, req.body?.name);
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
    const habit = await updateHabit(req.userId, req.body?.name);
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
    await deleteHabit(req.userId);
    res.status(200).json({ message: 'Habit deleted successfully' });
  } catch (err) {
    next(err);
  }
}

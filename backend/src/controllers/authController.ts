import { NextFunction, Request, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import {
  getAuthenticatedUser,
  loginUser,
  registerUser,
} from '../services/authService';
import { ApiError } from '../utils/ApiError';

export async function register(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { fullName, email, password, confirmPassword } = req.body ?? {};
    const result = await registerUser({
      fullName,
      email,
      password,
      confirmPassword,
    });
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function login(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { email, password } = req.body ?? {};
    const result = await loginUser({ email, password });
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function me(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.userId) {
      throw new ApiError(401, 'Unauthorized');
    }
    const user = await getAuthenticatedUser(req.userId);
    res.status(200).json({ user });
  } catch (err) {
    next(err);
  }
}

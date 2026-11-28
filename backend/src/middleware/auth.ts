import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { getEnv } from '../config/env';
import { User } from '../models/User';
import { ApiError } from '../utils/ApiError';

export interface AuthenticatedRequest extends Request {
  userId?: string;
}

interface JwtPayload {
  sub?: string;
  email?: string;
}

export async function requireAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new ApiError(401, 'Authentication token is required');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new ApiError(401, 'Authentication token is required');
    }

    const { jwtSecret } = getEnv();
    if (!jwtSecret) {
      throw new ApiError(500, 'JWT secret is not configured');
    }

    let decoded: JwtPayload;
    try {
      decoded = jwt.verify(token, jwtSecret) as JwtPayload;
    } catch {
      throw new ApiError(401, 'Invalid or expired authentication token');
    }

    if (!decoded.sub || !mongoose.Types.ObjectId.isValid(decoded.sub)) {
      throw new ApiError(401, 'Invalid authentication token payload');
    }

    const userExists = await User.exists({ _id: decoded.sub });
    if (!userExists) {
      throw new ApiError(401, 'User account no longer exists');
    }

    req.userId = decoded.sub;
    next();
  } catch (err) {
    next(err);
  }
}

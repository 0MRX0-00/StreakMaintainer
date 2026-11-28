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
  tokenVersion?: number;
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

    // Verify account still exists and session tokenVersion has not been revoked
    const user = await User.findById(decoded.sub)
      .select('tokenVersion')
      .lean();
    if (!user) {
      throw new ApiError(401, 'Account no longer exists');
    }

    const tokenVersion = typeof decoded.tokenVersion === 'number' ? decoded.tokenVersion : 0;
    if ((user.tokenVersion ?? 0) !== tokenVersion) {
      throw new ApiError(401, 'Session has been revoked. Please log in again.');
    }

    req.userId = decoded.sub;
    next();
  } catch (err) {
    next(err);
  }
}

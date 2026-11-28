import bcrypt from 'bcrypt';
import jwt, { SignOptions } from 'jsonwebtoken';
import { getEnv } from '../config/env';
import { Progress } from '../models/Progress';
import { IUser, User } from '../models/User';
import { ApiError } from '../utils/ApiError';

const SALT_ROUNDS = 10;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface RegisterInput {
  fullName: string;
  email: string;
  password: string;
  confirmPassword?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthUserDTO {
  id: string;
  fullName: string;
  email: string;
  createdAt: Date;
}

export interface AuthResponse {
  token: string;
  user: AuthUserDTO;
}

function toUserDTO(user: IUser): AuthUserDTO {
  return {
    id: user._id.toString(),
    fullName: user.fullName,
    email: user.email,
    createdAt: user.createdAt,
  };
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function signAccessToken(user: IUser): string {
  const { jwtSecret, jwtExpiresIn } = getEnv();
  if (!jwtSecret) {
    throw new ApiError(500, 'JWT secret is not configured');
  }

  return jwt.sign(
    {
      sub: user._id.toString(),
      email: user.email,
    },
    jwtSecret,
    { expiresIn: jwtExpiresIn } as SignOptions
  );
}

export async function registerUser(input: RegisterInput): Promise<AuthResponse> {
  const fullName = typeof input.fullName === 'string' ? input.fullName.trim() : '';
  const rawEmail = typeof input.email === 'string' ? input.email : '';
  const password = typeof input.password === 'string' ? input.password : '';

  if (fullName.length < 2 || fullName.length > 80) {
    throw new ApiError(400, 'Full name must be between 2 and 80 characters');
  }

  const email = normalizeEmail(rawEmail);
  if (!EMAIL_REGEX.test(email)) {
    throw new ApiError(400, 'Please provide a valid email address');
  }

  if (password.length < 8) {
    throw new ApiError(400, 'Password must be at least 8 characters long');
  }

  if (input.confirmPassword !== undefined && password !== input.confirmPassword) {
    throw new ApiError(400, 'Passwords do not match');
  }

  const existing = await User.findOne({ email }).lean();
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  let user: IUser;
  try {
    user = await User.create({
      fullName,
      email,
      passwordHash,
    });
  } catch (err: unknown) {
    if (
      typeof err === 'object' &&
      err !== null &&
      'code' in err &&
      (err as { code?: number }).code === 11000
    ) {
      throw new ApiError(409, 'An account with this email already exists');
    }
    throw err;
  }

  await Progress.create({
    userId: user._id,
    habitName: null,
    currentStreak: 0,
    longestStreak: 0,
    totalXp: 0,
    currentLevel: 1,
    lastCompletedDate: null,
    lastCompletedDayKey: null,
  });

  const token = signAccessToken(user);
  return {
    token,
    user: toUserDTO(user),
  };
}

export async function loginUser(input: LoginInput): Promise<AuthResponse> {
  const rawEmail = typeof input.email === 'string' ? input.email : '';
  const password = typeof input.password === 'string' ? input.password : '';

  const email = normalizeEmail(rawEmail);
  if (!email || !password) {
    throw new ApiError(400, 'Email and password are required');
  }

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const token = signAccessToken(user);
  return {
    token,
    user: toUserDTO(user),
  };
}

export async function getAuthenticatedUser(userId: string): Promise<AuthUserDTO> {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }
  return toUserDTO(user);
}

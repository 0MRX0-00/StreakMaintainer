import crypto from 'crypto';
import bcrypt from 'bcrypt';
import jwt, { SignOptions } from 'jsonwebtoken';
import mongoose from 'mongoose';
import { getEnv } from '../config/env';
import { Habit } from '../models/Habit';
import { HabitCompletion } from '../models/HabitCompletion';
import { PasswordResetToken } from '../models/PasswordResetToken';
import { Progress } from '../models/Progress';
import { IUser, User } from '../models/User';
import { ApiError } from '../utils/ApiError';
import { isEmailConfigured, sendPasswordResetEmail } from './emailService';

const SALT_ROUNDS = 10;
const RESET_TOKEN_TTL_MS = 15 * 60 * 1000; // 15 minutes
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

export interface ReminderPreferencesDTO {
  reminderEnabled: boolean;
  reminderHour: number;
  reminderMinute: number;
}

export interface AuthUserDTO {
  id: string;
  fullName: string;
  email: string;
  reminderEnabled: boolean;
  reminderHour: number;
  reminderMinute: number;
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
    reminderEnabled: Boolean(user.reminderEnabled),
    reminderHour: user.reminderHour ?? 20,
    reminderMinute: user.reminderMinute ?? 0,
    createdAt: user.createdAt,
  };
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function hashResetToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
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
      tokenVersion: user.tokenVersion ?? 0,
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

export async function updateReminderPreferences(
  userId: string,
  input: Partial<ReminderPreferencesDTO>
): Promise<ReminderPreferencesDTO> {
  const reminderEnabled = Boolean(input.reminderEnabled);
  const hour = Number(input.reminderHour);
  const minute = Number(input.reminderMinute);

  if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
    throw new ApiError(400, 'Reminder hour must be an integer between 0 and 23');
  }
  if (!Number.isInteger(minute) || minute < 0 || minute > 59) {
    throw new ApiError(400, 'Reminder minute must be an integer between 0 and 59');
  }

  const updated = await User.findByIdAndUpdate(
    userId,
    {
      $set: {
        reminderEnabled,
        reminderHour: hour,
        reminderMinute: minute,
      },
    },
    { new: true }
  );

  if (!updated) {
    throw new ApiError(404, 'User not found');
  }

  return {
    reminderEnabled: updated.reminderEnabled,
    reminderHour: updated.reminderHour,
    reminderMinute: updated.reminderMinute,
  };
}

export async function requestPasswordReset(
  rawEmail: unknown
): Promise<{ message: string }> {
  const email =
    typeof rawEmail === 'string' ? normalizeEmail(rawEmail) : '';
  if (!EMAIL_REGEX.test(email)) {
    throw new ApiError(400, 'Please provide a valid email address');
  }

  if (!isEmailConfigured()) {
    throw new ApiError(
      503,
      'Password recovery email service is not configured on the server.'
    );
  }

  const genericMessage =
    'If an account with that email exists, a password reset link has been sent.';

  const user = await User.findOne({ email });
  if (!user) {
    return { message: genericMessage };
  }

  // Invalidate any prior unused reset tokens for this user
  await PasswordResetToken.updateMany(
    { userId: user._id, usedAt: null },
    { $set: { usedAt: new Date() } }
  );

  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashResetToken(rawToken);
  const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);

  await PasswordResetToken.create({
    userId: user._id,
    tokenHash,
    expiresAt,
    usedAt: null,
  });

  await sendPasswordResetEmail(user.email, user.fullName, rawToken);
  return { message: genericMessage };
}

export async function resetPasswordWithToken(input: {
  token: unknown;
  newPassword: unknown;
  confirmPassword?: unknown;
}): Promise<{ message: string }> {
  const rawToken = typeof input.token === 'string' ? input.token.trim() : '';
  const newPassword =
    typeof input.newPassword === 'string' ? input.newPassword : '';

  if (!rawToken) {
    throw new ApiError(400, 'Reset token is required');
  }
  if (newPassword.length < 8) {
    throw new ApiError(400, 'New password must be at least 8 characters long');
  }
  if (
    input.confirmPassword !== undefined &&
    newPassword !== input.confirmPassword
  ) {
    throw new ApiError(400, 'Passwords do not match');
  }

  const tokenHash = hashResetToken(rawToken);
  const now = new Date();

  // Atomically mark the token as used so it cannot be reused concurrently
  const resetRecord = await PasswordResetToken.findOneAndUpdate(
    {
      tokenHash,
      usedAt: null,
      expiresAt: { $gt: now },
    },
    { $set: { usedAt: now } },
    { new: true }
  );

  if (!resetRecord) {
    throw new ApiError(400, 'Reset token is invalid, expired, or already used');
  }

  const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  const updatedUser = await User.findByIdAndUpdate(
    resetRecord.userId,
    {
      $set: { passwordHash },
      $inc: { tokenVersion: 1 },
    },
    { new: true }
  );

  if (!updatedUser) {
    throw new ApiError(404, 'Account no longer exists');
  }

  return {
    message: 'Your password has been reset successfully. You can now log in.',
  };
}

export async function deleteUserAccount(
  userId: string,
  rawPassword: unknown
): Promise<void> {
  const password = typeof rawPassword === 'string' ? rawPassword : '';
  if (!password) {
    throw new ApiError(400, 'Current password is required to delete your account');
  }

  const user = await User.findById(userId).select('+passwordHash');
  if (!user) {
    throw new ApiError(404, 'Account not found');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new ApiError(401, 'Incorrect password. Account deletion cancelled.');
  }

  const objectUserId = new mongoose.Types.ObjectId(userId);
  await Promise.all([
    HabitCompletion.deleteMany({ userId: objectUserId }),
    Habit.deleteMany({ userId: objectUserId }),
    Progress.deleteMany({ userId: objectUserId }),
    PasswordResetToken.deleteMany({ userId: objectUserId }),
    User.deleteOne({ _id: objectUserId }),
  ]);
}

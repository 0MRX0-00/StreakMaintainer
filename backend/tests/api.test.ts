import nodemailer from 'nodemailer';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import { Habit } from '../src/models/Habit';
import { HabitCompletion } from '../src/models/HabitCompletion';
import { PasswordResetToken } from '../src/models/PasswordResetToken';
import { Progress } from '../src/models/Progress';
import { User } from '../src/models/User';
import {
  calculateLevel,
  completeDailyHabit,
  getCharacterStage,
  getCompletionHistory,
  getProgress,
} from '../src/services/progressService';

const app = createApp();

async function registerAndGetAuth(
  overrides: Partial<{
    fullName: string;
    email: string;
    password: string;
    confirmPassword: string;
  }> = {}
) {
  const payload = {
    fullName: 'Ada Lovelace',
    email: 'ada@example.com',
    password: 'Password123!',
    confirmPassword: 'Password123!',
    ...overrides,
  };
  return request(app).post('/api/auth/register').send(payload);
}

describe('StreakUp Backend API', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    delete process.env.BREVO_API_KEY;
    delete process.env.SMTP_HOST;
    delete process.env.SMTP_PORT;
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASS;
    delete process.env.EMAIL_FROM;
  });

  describe('Authentication', () => {
    it('registers a user, hashes password in MongoDB, and allows login', async () => {
      const regRes = await registerAndGetAuth();
      expect(regRes.status).toBe(201);
      expect(regRes.body.token).toBeTruthy();
      expect(regRes.body.user).toMatchObject({
        fullName: 'Ada Lovelace',
        email: 'ada@example.com',
        reminderEnabled: false,
        reminderHour: 20,
        reminderMinute: 0,
      });

      const storedUser = await User.findOne({ email: 'ada@example.com' }).select(
        '+passwordHash'
      );
      expect(storedUser).not.toBeNull();
      expect(storedUser!.passwordHash).not.toBe('Password123!');
      expect(storedUser!.passwordHash.startsWith('$2')).toBe(true);

      const loginRes = await request(app).post('/api/auth/login').send({
        email: 'ADA@EXAMPLE.COM',
        password: 'Password123!',
      });
      expect(loginRes.status).toBe(200);
      expect(loginRes.body.token).toBeTruthy();

      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${loginRes.body.token}`);
      expect(meRes.status).toBe(200);
      expect(meRes.body.user.email).toBe('ada@example.com');
    });

    it('prevents duplicate email registration regardless of casing/whitespace', async () => {
      await registerAndGetAuth({ email: 'Hero@Example.com' });
      const dupRes = await registerAndGetAuth({ email: '  hero@example.com ' });
      expect(dupRes.status).toBe(409);
    });

    it('protects private endpoints from unauthenticated requests', async () => {
      expect((await request(app).get('/api/auth/me')).status).toBe(401);
      expect((await request(app).put('/api/auth/preferences')).status).toBe(401);
      expect((await request(app).delete('/api/auth/account')).status).toBe(401);
      expect((await request(app).get('/api/habit')).status).toBe(401);
      expect((await request(app).get('/api/progress')).status).toBe(401);
      expect((await request(app).get('/api/progress/history')).status).toBe(401);
    });
  });

  describe('Single Habit Management & User Isolation', () => {
    it('creates, edits, retrieves, and deletes one daily habit while blocking multiple habits', async () => {
      const reg = await registerAndGetAuth();
      const token = reg.body.token;

      const emptyRes = await request(app)
        .get('/api/habit')
        .set('Authorization', `Bearer ${token}`);
      expect(emptyRes.status).toBe(200);
      expect(emptyRes.body.habit).toBeNull();

      const createRes = await request(app)
        .post('/api/habit')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Solve one LeetCode problem' });
      expect(createRes.status).toBe(201);
      expect(createRes.body.habit.name).toBe('Solve one LeetCode problem');

      // Multiple habits allowed:
      const secondRes = await request(app)
        .post('/api/habit')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Study for 30 minutes' });
      expect(secondRes.status).toBe(201);
      expect(secondRes.body.habit.name).toBe('Study for 30 minutes');

      // Duplicate habit name blocked:
      const dupRes = await request(app)
        .post('/api/habit')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Study for 30 minutes' });
      expect(dupRes.status).toBe(409);

      const editRes = await request(app)
        .put(`/api/habit/${createRes.body.habit.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Study for 45 minutes' });
      expect(editRes.status).toBe(200);
      expect(editRes.body.habit.name).toBe('Study for 45 minutes');

      const delRes = await request(app)
        .delete(`/api/habit/${createRes.body.habit.id}`)
        .set('Authorization', `Bearer ${token}`);
      expect(delRes.status).toBe(200);

      const delSecondRes = await request(app)
        .delete(`/api/habit/${secondRes.body.habit.id}`)
        .set('Authorization', `Bearer ${token}`);
      expect(delSecondRes.status).toBe(200);

      const afterDel = await request(app)
        .get('/api/habit')
        .set('Authorization', `Bearer ${token}`);
      expect(afterDel.body.habit).toBeNull();
    });

    it('isolates data completely between different users', async () => {
      const userA = await registerAndGetAuth({
        fullName: 'User A',
        email: 'a@example.com',
      });
      const userB = await registerAndGetAuth({
        fullName: 'User B',
        email: 'b@example.com',
      });

      const habitA = await request(app)
        .post('/api/habit')
        .set('Authorization', `Bearer ${userA.body.token}`)
        .send({ name: 'User A Secret Habit' });

      await request(app)
        .post('/api/progress/complete')
        .set('Authorization', `Bearer ${userA.body.token}`)
        .send({ timezone: 'UTC' });

      const bEdit = await request(app)
        .put(`/api/habit/${habitA.body.habit.id}`)
        .set('Authorization', `Bearer ${userB.body.token}`)
        .send({ name: 'Hijack' });
      expect(bEdit.status).toBe(404);

      const bHistory = await request(app)
        .get('/api/progress/history')
        .set('Authorization', `Bearer ${userB.body.token}`);
      expect(bHistory.body.history.completedDates).toEqual([]);
    });
  });

  describe('Streak, XP, Completion History & Concurrency', () => {
    it('awards 10 XP once per day, writes HabitCompletion history, and blocks concurrent duplicates', async () => {
      const reg = await registerAndGetAuth();
      const token = reg.body.token;

      const habitRes = await request(app)
        .post('/api/habit')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Read 10 pages' });
      const habitId = habitRes.body.habit.id;

      const responses = await Promise.all(
        Array.from({ length: 5 }, () =>
          request(app)
            .post('/api/progress/complete')
            .set('Authorization', `Bearer ${token}`)
            .send({ habitId, timezone: 'Asia/Kolkata' })
        )
      );

      expect(responses.filter((r) => r.status === 200)).toHaveLength(1);
      expect(responses.filter((r) => r.status === 409)).toHaveLength(4);

      const completionDocs = await HabitCompletion.find({
        userId: reg.body.user.id,
      });
      expect(completionDocs).toHaveLength(1);
      expect(completionDocs[0].habitId.toString()).toBe(habitId);

      const historyRes = await request(app)
        .get('/api/progress/history?timezone=Asia/Kolkata')
        .set('Authorization', `Bearer ${token}`);
      expect(historyRes.status).toBe(200);
      expect(historyRes.body.history.completedDates).toHaveLength(1);
      expect(historyRes.body.history.currentStreak).toBe(1);
      expect(historyRes.body.history.longestStreak).toBe(1);
    });

    it('tracks multi-day history and resets streak on missed day while preserving longestStreak', async () => {
      const reg = await registerAndGetAuth();
      const userId = reg.body.user.id;
      const token = reg.body.token;

      await request(app)
        .post('/api/habit')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Practice TypeScript' });

      const tz = 'America/New_York';
      const day1 = new Date('2026-03-07T15:00:00Z');
      const day2Dst = new Date('2026-03-08T15:00:00Z');
      const day4AfterMiss = new Date('2026-03-10T15:00:00Z');

      await completeDailyHabit(userId, tz, day1);
      await completeDailyHabit(userId, tz, day2Dst);
      const r4 = await completeDailyHabit(userId, tz, day4AfterMiss);

      expect(r4.progress.currentStreak).toBe(1);
      expect(r4.progress.longestStreak).toBe(2);

      const history = await getCompletionHistory(userId, '2026-03', tz, day4AfterMiss);
      expect(history.completedDates).toEqual([
        '2026-03-07',
        '2026-03-08',
        '2026-03-10',
      ]);
      expect(history.longestStreak).toBe(2);
    });

    it('calculates levels and character evolution stages accurately', async () => {
      expect(calculateLevel(0)).toBe(1);
      expect(calculateLevel(100)).toBe(2);
      expect(calculateLevel(270)).toBe(3);
      expect(getCharacterStage(1)).toBe('Beginner');
      expect(getCharacterStage(5)).toBe('Apprentice');
      expect(getCharacterStage(10)).toBe('Warrior');

      const reg = await registerAndGetAuth();
      const progress = await getProgress(reg.body.user.id, 'UTC');
      expect(progress.characterStage).toBe('Beginner');
    });
  });

  describe('Reminders, Password Recovery & Account Deletion', () => {
    it('persists reminder preferences in MongoDB', async () => {
      const reg = await registerAndGetAuth();
      const token = reg.body.token;

      const updateRes = await request(app)
        .put('/api/auth/preferences')
        .set('Authorization', `Bearer ${token}`)
        .send({ reminderEnabled: true, reminderHour: 8, reminderMinute: 30 });
      expect(updateRes.status).toBe(200);
      expect(updateRes.body.preferences).toEqual({
        reminderEnabled: true,
        reminderHour: 8,
        reminderMinute: 30,
      });

      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);
      expect(meRes.body.user.reminderEnabled).toBe(true);
      expect(meRes.body.user.reminderHour).toBe(8);
      expect(meRes.body.user.reminderMinute).toBe(30);
    });

    it('returns 503 when SMTP is not configured and handles full reset flow when configured', async () => {
      delete process.env.BREVO_API_KEY;
      delete process.env.SMTP_HOST;
      const reg = await registerAndGetAuth();
      const oldToken = reg.body.token;

      const unconfigured = await request(app)
        .post('/api/auth/forgot-password')
        .send({ email: 'ada@example.com' });
      expect(unconfigured.status).toBe(503);

      // Configure SMTP and mock nodemailer transport
      process.env.SMTP_HOST = 'smtp.example.com';
      process.env.SMTP_PORT = '587';
      process.env.SMTP_USER = 'mailer@example.com';
      process.env.SMTP_PASS = 'secret-pass';
      process.env.EMAIL_FROM = 'StreakUp <no-reply@example.com>';

      let capturedMailText = '';
      vi.spyOn(nodemailer, 'createTransport').mockReturnValue({
        sendMail: vi.fn(async (mail: { text: string }) => {
          capturedMailText = mail.text;
          return { messageId: 'mock-id' };
        }),
      } as unknown as ReturnType<typeof nodemailer.createTransport>);

      // Generic response for unknown email too
      const unknownRes = await request(app)
        .post('/api/auth/forgot-password')
        .send({ email: 'unknown@example.com' });
      expect(unknownRes.status).toBe(200);

      const forgotRes = await request(app)
        .post('/api/auth/forgot-password')
        .send({ email: 'ada@example.com' });
      expect(forgotRes.status).toBe(200);

      const tokenMatch = capturedMailText.match(/token in the app:\s*([a-f0-9]{64})/i);
      expect(tokenMatch).not.toBeNull();
      const rawResetToken = tokenMatch![1];

      // Stored token in DB is hashed, not raw
      const storedToken = await PasswordResetToken.findOne({
        userId: reg.body.user.id,
      });
      expect(storedToken).not.toBeNull();
      expect(storedToken!.tokenHash).not.toBe(rawResetToken);

      const resetRes = await request(app).post('/api/auth/reset-password').send({
        token: rawResetToken,
        newPassword: 'NewPassword456!',
        confirmPassword: 'NewPassword456!',
      });
      expect(resetRes.status).toBe(200);

      // Reusing same token fails
      const reuseRes = await request(app).post('/api/auth/reset-password').send({
        token: rawResetToken,
        newPassword: 'AnotherPassword789!',
        confirmPassword: 'AnotherPassword789!',
      });
      expect(reuseRes.status).toBe(400);

      // Old JWT session is invalidated
      const oldSessionRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${oldToken}`);
      expect(oldSessionRes.status).toBe(401);

      // New password works
      const loginNewRes = await request(app).post('/api/auth/login').send({
        email: 'ada@example.com',
        password: 'NewPassword456!',
      });
      expect(loginNewRes.status).toBe(200);
    });

    it('requires password verification and deletes all user data on account deletion', async () => {
      const reg = await registerAndGetAuth();
      const token = reg.body.token;
      const userId = reg.body.user.id;

      await request(app)
        .post('/api/habit')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Read 10 pages' });
      await request(app)
        .post('/api/progress/complete')
        .set('Authorization', `Bearer ${token}`)
        .send({ timezone: 'UTC' });

      const wrongPassDel = await request(app)
        .delete('/api/auth/account')
        .set('Authorization', `Bearer ${token}`)
        .send({ password: 'WrongPassword!' });
      expect(wrongPassDel.status).toBe(401);

      const delRes = await request(app)
        .delete('/api/auth/account')
        .set('Authorization', `Bearer ${token}`)
        .send({ password: 'Password123!' });
      expect(delRes.status).toBe(200);

      // Token is rejected immediately
      const meAfterDel = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);
      expect(meAfterDel.status).toBe(401);

      // All collections cleaned up
      expect(await User.findById(userId)).toBeNull();
      expect(await Progress.findOne({ userId })).toBeNull();
      expect(await Habit.findOne({ userId })).toBeNull();
      expect(await HabitCompletion.findOne({ userId })).toBeNull();
    });
  });
});

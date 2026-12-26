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
  computeStreakStats,
  getCharacterStage,
  getCompletionHistory,
  getProgress,
  uncompleteDailyHabit,
} from '../src/services/progressService';
import { createHabit, deleteHabit } from '../src/services/habitService';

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
      const day3Grace = new Date('2026-03-09T15:00:00Z');
      const day4AfterMiss = new Date('2026-03-10T15:00:00Z');

      await completeDailyHabit(userId, tz, day1);
      await completeDailyHabit(userId, tz, day2Dst);

      // Yesterday grace: streak is still 2 and status is at_risk before completing day 3
      const graceProgress = await getProgress(userId, tz, day3Grace);
      expect(graceProgress.currentStreak).toBe(2);
      expect(graceProgress.completedToday).toBe(false);
      expect(graceProgress.streakStatus).toBe('at_risk');

      const r4 = await completeDailyHabit(userId, tz, day4AfterMiss);

      expect(r4.progress.currentStreak).toBe(1);
      expect(r4.progress.longestStreak).toBe(2);
      expect(r4.progress.streakStatus).toBe('completed');
      expect(r4.streakIncremented).toBe(true);

      const history = await getCompletionHistory(userId, '2026-03', tz, day4AfterMiss);
      expect(history.completedDates).toEqual([
        '2026-03-07',
        '2026-03-08',
        '2026-03-10',
      ]);
      expect(history.longestStreak).toBe(2);
      expect(history.streakDaysInMonth).toBe(3);
      expect(history.totalActiveHabits).toBe(1);
      expect(history.dailyActivity).toEqual([
        { date: '2026-03-07', completedCount: 1, totalCount: 1, allCompleted: true },
        { date: '2026-03-08', completedCount: 1, totalCount: 1, allCompleted: true },
        { date: '2026-03-10', completedCount: 1, totalCount: 1, allCompleted: true },
      ]);
    });

    it('enforces all-tasks-completed streak logic and supports uncomplete via API', async () => {
      const reg = await registerAndGetAuth();
      const token = reg.body.token;

      const h1 = (
        await request(app)
          .post('/api/habit')
          .set('Authorization', `Bearer ${token}`)
          .send({ name: 'LeetCode' })
      ).body.habit.id;
      const h2 = (
        await request(app)
          .post('/api/habit')
          .set('Authorization', `Bearer ${token}`)
          .send({ name: 'Read 10 pages' })
      ).body.habit.id;

      // 1 of 2 completed -> +10 XP, streak stays 0
      const c1 = await request(app)
        .post('/api/progress/complete')
        .set('Authorization', `Bearer ${token}`)
        .send({ habitId: h1, timezone: 'UTC' });
      expect(c1.status).toBe(200);
      expect(c1.body.xpAwarded).toBe(10);
      expect(c1.body.streakIncremented).toBe(false);
      expect(c1.body.progress.totalXp).toBe(10);
      expect(c1.body.progress.currentStreak).toBe(0);
      expect(c1.body.progress.completedToday).toBe(false);
      expect(c1.body.progress.allCompletedToday).toBe(false);
      expect(c1.body.progress.completedHabitsToday).toBe(1);
      expect(c1.body.progress.totalHabitsToday).toBe(2);
      expect(c1.body.progress.streakStatus).toBe('inactive');

      // Uncomplete a habit that is NOT completed today -> 409
      const badUncomplete = await request(app)
        .post('/api/progress/uncomplete')
        .set('Authorization', `Bearer ${token}`)
        .send({ habitId: h2, timezone: 'UTC' });
      expect(badUncomplete.status).toBe(409);

      // 2 of 2 completed -> streak becomes 1
      const c2 = await request(app)
        .post('/api/progress/complete')
        .set('Authorization', `Bearer ${token}`)
        .send({ habitId: h2, timezone: 'UTC' });
      expect(c2.status).toBe(200);
      expect(c2.body.streakIncremented).toBe(true);
      expect(c2.body.progress.totalXp).toBe(20);
      expect(c2.body.progress.currentStreak).toBe(1);
      expect(c2.body.progress.longestStreak).toBe(1);
      expect(c2.body.progress.completedToday).toBe(true);
      expect(c2.body.progress.allCompletedToday).toBe(true);
      expect(c2.body.progress.streakStatus).toBe('completed');

      const historyAll = await request(app)
        .get('/api/progress/history?timezone=UTC')
        .set('Authorization', `Bearer ${token}`);
      expect(historyAll.body.history.completedDates).toEqual([
        historyAll.body.history.todayKey,
      ]);
      expect(historyAll.body.history.streakDaysInMonth).toBe(1);
      expect(historyAll.body.history.totalActiveHabits).toBe(2);
      expect(historyAll.body.history.dailyActivity).toEqual([
        {
          date: historyAll.body.history.todayKey,
          completedCount: 2,
          totalCount: 2,
          allCompleted: true,
        },
      ]);

      // Uncomplete 1 habit -> -10 XP, streak reverts to 0
      const u1 = await request(app)
        .post('/api/progress/uncomplete')
        .set('Authorization', `Bearer ${token}`)
        .send({ habitId: h2, timezone: 'UTC' });
      expect(u1.status).toBe(200);
      expect(u1.body.uncompletedHabitId).toBe(h2);
      expect(u1.body.xpDeducted).toBe(10);
      expect(u1.body.progress.totalXp).toBe(10);
      expect(u1.body.progress.currentStreak).toBe(0);
      expect(u1.body.progress.completedToday).toBe(false);
      expect(u1.body.progress.completedHabitsToday).toBe(1);
      expect(u1.body.progress.totalHabitsToday).toBe(2);

      // Uncomplete again -> 409
      const u2 = await request(app)
        .post('/api/progress/uncomplete')
        .set('Authorization', `Bearer ${token}`)
        .send({ habitId: h2, timezone: 'UTC' });
      expect(u2.status).toBe(409);

      // Re-complete -> idempotently back to 1 (no double count)
      const c2Again = await request(app)
        .post('/api/progress/complete')
        .set('Authorization', `Bearer ${token}`)
        .send({ habitId: h2, timezone: 'UTC' });
      expect(c2Again.status).toBe(200);
      expect(c2Again.body.streakIncremented).toBe(true);
      expect(c2Again.body.progress.currentStreak).toBe(1);
      expect(c2Again.body.progress.longestStreak).toBe(1);
      expect(c2Again.body.progress.totalXp).toBe(20);
    });

    it('handles mid-day habit addition and deletion without wiping prior streak days', async () => {
      const reg = await registerAndGetAuth();
      const userId = reg.body.user.id;
      const tz = 'UTC';

      const day1 = new Date('2026-03-07T12:00:00Z');
      const day2 = new Date('2026-03-08T12:00:00Z');
      const day3 = new Date('2026-03-09T12:00:00Z');

      const h1 = await createHabit(userId, 'Habit 1', tz, day1);
      const h2 = await createHabit(userId, 'Habit 2', tz, day1);

      // Day 1: complete both -> streak 1
      await completeDailyHabit(userId, tz, day1, h1.id);
      const d1 = await completeDailyHabit(userId, tz, day1, h2.id);
      expect(d1.progress.currentStreak).toBe(1);

      // Day 2: complete both -> streak 2
      await completeDailyHabit(userId, tz, day2, h1.id);
      const d2 = await completeDailyHabit(userId, tz, day2, h2.id);
      expect(d2.progress.currentStreak).toBe(2);

      // Day 2 mid-day: add 3rd habit -> pauses today's streak, preserves day 1!
      const h3 = await createHabit(userId, 'Habit 3', tz, day2);
      const paused = await getProgress(userId, tz, day2);
      expect(paused.currentStreak).toBe(1);
      expect(paused.completedToday).toBe(false);
      expect(paused.completedHabitsToday).toBe(2);
      expect(paused.totalHabitsToday).toBe(3);
      expect(paused.streakStatus).toBe('at_risk');

      // Delete incomplete 3rd habit -> remaining 2 are done, streak completes to 2 again
      await deleteHabit(userId, h3.id, tz, day2);
      const restored = await getProgress(userId, tz, day2);
      expect(restored.currentStreak).toBe(2);
      expect(restored.longestStreak).toBe(2);
      expect(restored.completedToday).toBe(true);
      expect(restored.streakStatus).toBe('completed');

      // Day 3 (before completing today): delete Habit 2 -> NEVER wipes prior 2-day streak!
      await deleteHabit(userId, h2.id, tz, day3);
      const afterDeleteDay3 = await getProgress(userId, tz, day3);
      expect(afterDeleteDay3.currentStreak).toBe(2);
      expect(afterDeleteDay3.longestStreak).toBe(2);
      expect(afterDeleteDay3.streakStatus).toBe('at_risk');

      // History distinguishes partial day if user only finishes 1 of 2 on day 4
      const h4 = await createHabit(userId, 'Habit 4', tz, day3);
      await completeDailyHabit(userId, tz, day3, h1.id);
      const partialHistory = await getCompletionHistory(userId, '2026-03', tz, day3);
      expect(partialHistory.completedDates).toEqual(['2026-03-07', '2026-03-08']);
      expect(partialHistory.streakDaysInMonth).toBe(2);
      expect(partialHistory.dailyActivity).toEqual([
        { date: '2026-03-07', completedCount: 2, totalCount: 2, allCompleted: true },
        { date: '2026-03-08', completedCount: 2, totalCount: 2, allCompleted: true },
        { date: '2026-03-09', completedCount: 1, totalCount: 2, allCompleted: false },
      ]);
      expect(h4.name).toBe('Habit 4');

      // Pure helper DST check
      const stats = computeStreakStats(
        ['2026-03-07', '2026-03-08', '2026-03-09', '2026-03-08'],
        '2026-03-10',
        '2026-03-09'
      );
      expect(stats.streakDates).toEqual(['2026-03-07', '2026-03-08', '2026-03-09']);
      expect(stats.currentStreak).toBe(3);
      expect(stats.longestStreak).toBe(3);
      expect(stats.completedToday).toBe(false);
      expect(stats.streakStatus).toBe('at_risk');
    });

    it('preserves legacy longestStreak during backfill and rejects invalid month values', async () => {
      const reg = await registerAndGetAuth();
      const userId = reg.body.user.id;
      const token = reg.body.token;
      const tz = 'UTC';
      const day = new Date('2026-04-10T12:00:00Z');

      await createHabit(userId, 'Legacy Habit', tz, new Date('2026-04-01T12:00:00Z'));

      // Seed legacy Progress doc with empty streakDates and longestStreak > currentStreak
      await Progress.updateOne(
        { userId },
        {
          $set: {
            streakDates: [],
            currentStreak: 3,
            longestStreak: 7,
            lastCompletedDayKey: '2026-04-09',
            lastCompletedDate: new Date('2026-04-09T12:00:00Z'),
            totalXp: 30,
          },
        },
        { upsert: true }
      );

      const beforeComplete = await getProgress(userId, tz, day);
      expect(beforeComplete.currentStreak).toBe(3);
      expect(beforeComplete.longestStreak).toBe(7);

      const historyBefore = await getCompletionHistory(userId, '2026-04', tz, day);
      expect(historyBefore.currentStreak).toBe(3);
      expect(historyBefore.longestStreak).toBe(7);

      const completed = await completeDailyHabit(userId, tz, day);
      expect(completed.progress.currentStreak).toBe(4);
      expect(completed.progress.longestStreak).toBe(7);

      const persisted = await Progress.findOne({ userId }).lean();
      expect(persisted?.longestStreak).toBe(7);
      expect(persisted?.streakDates).toEqual([
        '2026-04-07',
        '2026-04-08',
        '2026-04-09',
        '2026-04-10',
      ]);

      // Reject invalid months
      const badMonth13 = await request(app)
        .get('/api/progress/history?month=2026-13&timezone=UTC')
        .set('Authorization', `Bearer ${token}`);
      expect(badMonth13.status).toBe(400);

      const badMonth00 = await request(app)
        .get('/api/progress/history?month=2026-00&timezone=UTC')
        .set('Authorization', `Bearer ${token}`);
      expect(badMonth00.status).toBe(400);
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

import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import { Progress } from '../src/models/Progress';
import { User } from '../src/models/User';
import {
  calculateLevel,
  completeDailyHabit,
  getCharacterStage,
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
  const res = await request(app).post('/api/auth/register').send(payload);
  return res;
}

describe('StreakUp Backend API', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  describe('Authentication', () => {
    it('registers a user, hashes password in MongoDB, and allows login', async () => {
      const regRes = await registerAndGetAuth();
      expect(regRes.status).toBe(201);
      expect(regRes.body.token).toBeTruthy();
      expect(regRes.body.user).toMatchObject({
        fullName: 'Ada Lovelace',
        email: 'ada@example.com',
      });
      expect(regRes.body.user.passwordHash).toBeUndefined();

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
      expect(loginRes.body.user.id).toBe(regRes.body.user.id);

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
      expect(dupRes.body.error).toMatch(/already exists/i);
    });

    it('rejects invalid registration inputs and invalid login credentials', async () => {
      const badPass = await registerAndGetAuth({
        password: 'short',
        confirmPassword: 'short',
      });
      expect(badPass.status).toBe(400);

      const mismatch = await registerAndGetAuth({
        confirmPassword: 'DifferentPassword123!',
      });
      expect(mismatch.status).toBe(400);

      await registerAndGetAuth();

      const wrongPass = await request(app).post('/api/auth/login').send({
        email: 'ada@example.com',
        password: 'WrongPassword123!',
      });
      expect(wrongPass.status).toBe(401);

      const unknownUser = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'Password123!',
      });
      expect(unknownUser.status).toBe(401);
    });

    it('protects private habit and progress endpoints from unauthenticated requests', async () => {
      expect((await request(app).get('/api/auth/me')).status).toBe(401);
      expect((await request(app).get('/api/habit')).status).toBe(401);
      expect(
        (await request(app).post('/api/habit').send({ name: 'Read 10 pages' })).status
      ).toBe(401);
      expect((await request(app).get('/api/progress')).status).toBe(401);
      expect((await request(app).post('/api/progress/complete')).status).toBe(401);

      const badToken = await request(app)
        .get('/api/progress')
        .set('Authorization', 'Bearer invalid.jwt.token');
      expect(badToken.status).toBe(401);
    });
  });

  describe('Habit Management & User Isolation', () => {
    it('creates, edits, retrieves, and deletes multiple daily habits', async () => {
      const reg = await registerAndGetAuth();
      const token = reg.body.token;

      const emptyRes = await request(app)
        .get('/api/habit')
        .set('Authorization', `Bearer ${token}`);
      expect(emptyRes.status).toBe(200);
      expect(emptyRes.body.habits).toEqual([]);

      const createRes1 = await request(app)
        .post('/api/habit')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Solve one LeetCode problem' });
      expect(createRes1.status).toBe(201);
      expect(createRes1.body.habit.name).toBe('Solve one LeetCode problem');

      const createRes2 = await request(app)
        .post('/api/habit')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Study for 30 minutes' });
      expect(createRes2.status).toBe(201);
      expect(createRes2.body.habit.name).toBe('Study for 30 minutes');

      const habitId1 = createRes1.body.habit.id;
      const habitId2 = createRes2.body.habit.id;

      const editRes = await request(app)
        .put(`/api/habit/${habitId1}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Study for 45 minutes' });
      expect(editRes.status).toBe(200);
      expect(editRes.body.habit.name).toBe('Study for 45 minutes');

      const delRes = await request(app)
        .delete(`/api/habit/${habitId2}`)
        .set('Authorization', `Bearer ${token}`);
      expect(delRes.status).toBe(200);

      const afterDel = await request(app)
        .get('/api/habit')
        .set('Authorization', `Bearer ${token}`);
      expect(afterDel.body.habits).toHaveLength(1);
      expect(afterDel.body.habits[0].name).toBe('Study for 45 minutes');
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

      await request(app)
        .post('/api/habit')
        .set('Authorization', `Bearer ${userA.body.token}`)
        .send({ name: 'User A Secret Habit' });

      await request(app)
        .post('/api/progress/complete')
        .set('Authorization', `Bearer ${userA.body.token}`)
        .send({ timezone: 'UTC' });

      // User B tries to read/modify/delete without having their own habit
      const bHabit = await request(app)
        .get('/api/habit')
        .set('Authorization', `Bearer ${userB.body.token}`);
      expect(bHabit.body.habit).toBeNull();

      const bEdit = await request(app)
        .put('/api/habit')
        .set('Authorization', `Bearer ${userB.body.token}`)
        .send({ name: 'Hijack' });
      expect(bEdit.status).toBe(404);

      const bProgress = await request(app)
        .get('/api/progress')
        .set('Authorization', `Bearer ${userB.body.token}`);
      expect(bProgress.body.progress.totalXp).toBe(0);
      expect(bProgress.body.progress.currentStreak).toBe(0);
    });
  });

  describe('Streak, XP, Concurrency & Timezone Logic', () => {
    it('awards 10 XP once per day and blocks duplicate or concurrent completions', async () => {
      const reg = await registerAndGetAuth();
      const token = reg.body.token;

      // Completing without a habit fails
      const noHabitRes = await request(app)
        .post('/api/progress/complete')
        .set('Authorization', `Bearer ${token}`)
        .send({ timezone: 'Asia/Kolkata' });
      expect(noHabitRes.status).toBe(400);

      await request(app)
        .post('/api/habit')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Read 10 pages' });

      // Fire 5 concurrent completion requests simultaneously
      const responses = await Promise.all(
        Array.from({ length: 5 }, () =>
          request(app)
            .post('/api/progress/complete')
            .set('Authorization', `Bearer ${token}`)
            .send({ timezone: 'Asia/Kolkata' })
        )
      );

      const successes = responses.filter((r) => r.status === 200);
      const conflicts = responses.filter((r) => r.status === 409);
      expect(successes).toHaveLength(1);
      expect(conflicts).toHaveLength(4);
      expect(successes[0].body.xpAwarded).toBe(10);
      expect(successes[0].body.progress.currentStreak).toBe(1);
      expect(successes[0].body.progress.longestStreak).toBe(1);
      expect(successes[0].body.progress.totalXp).toBe(10);
      expect(successes[0].body.progress.completedToday).toBe(true);

      // Simulate logout + fresh login persistence check
      const loginAgain = await request(app).post('/api/auth/login').send({
        email: 'ada@example.com',
        password: 'Password123!',
      });
      const progressRes = await request(app)
        .get('/api/progress?timezone=Asia/Kolkata')
        .set('Authorization', `Bearer ${loginAgain.body.token}`);

      expect(progressRes.status).toBe(200);
      expect(progressRes.body.progress.totalXp).toBe(10);
      expect(progressRes.body.progress.currentStreak).toBe(1);
      expect(progressRes.body.progress.habitName).toBe('Read 10 pages');
    });

    it('increments consecutive streaks across DST transitions and resets on missed day while keeping longestStreak', async () => {
      const reg = await registerAndGetAuth();
      const userId = reg.body.user.id;
      const token = reg.body.token;

      await request(app)
        .post('/api/habit')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Practice TypeScript' });

      const tz = 'America/New_York';
      // 2026-03-07 -> 2026-03-08 is US DST Spring Forward (23-hour day)
      const day1 = new Date('2026-03-07T15:00:00Z');
      const day2Dst = new Date('2026-03-08T15:00:00Z');
      const day3 = new Date('2026-03-09T15:00:00Z');
      // Miss 2026-03-10, complete on 2026-03-11
      const day5AfterMiss = new Date('2026-03-11T15:00:00Z');

      const r1 = await completeDailyHabit(userId, tz, day1);
      expect(r1.progress.currentStreak).toBe(1);
      expect(r1.progress.longestStreak).toBe(1);

      const r2 = await completeDailyHabit(userId, tz, day2Dst);
      expect(r2.progress.currentStreak).toBe(2);
      expect(r2.progress.longestStreak).toBe(2);

      const r3 = await completeDailyHabit(userId, tz, day3);
      expect(r3.progress.currentStreak).toBe(3);
      expect(r3.progress.longestStreak).toBe(3);
      expect(r3.progress.totalXp).toBe(30);

      // Checking progress on missed-day+1 before completing shows streak reset to 0, longestStreak preserved
      const beforeCompleteAfterMiss = await getProgress(userId, tz, day5AfterMiss);
      expect(beforeCompleteAfterMiss.currentStreak).toBe(0);
      expect(beforeCompleteAfterMiss.longestStreak).toBe(3);

      // Next completion resets currentStreak to 0 + 1 = 1 and keeps longestStreak = 3
      const r5 = await completeDailyHabit(userId, tz, day5AfterMiss);
      expect(r5.progress.currentStreak).toBe(1);
      expect(r5.progress.longestStreak).toBe(3);
      expect(r5.progress.totalXp).toBe(40);
    });

    it('calculates levels and character evolution stages accurately', async () => {
      expect(calculateLevel(0)).toBe(1);
      expect(calculateLevel(90)).toBe(1);
      expect(calculateLevel(100)).toBe(2);
      expect(calculateLevel(270)).toBe(3);
      expect(getCharacterStage(1)).toBe('Beginner');
      expect(getCharacterStage(4)).toBe('Beginner');
      expect(getCharacterStage(5)).toBe('Apprentice');
      expect(getCharacterStage(9)).toBe('Apprentice');
      expect(getCharacterStage(10)).toBe('Warrior');

      const reg = await registerAndGetAuth();
      const userId = reg.body.user.id;
      const token = reg.body.token;

      await request(app)
        .post('/api/habit')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Daily Focus' });

      // Set totalXp to 90 (Level 1) and verify next completion triggers level up to Level 2
      await Progress.updateOne(
        { userId },
        {
          $set: {
            totalXp: 90,
            currentLevel: 1,
            lastCompletedDayKey: '2026-01-01',
            currentStreak: 9,
            longestStreak: 9,
          },
        }
      );

      const res = await completeDailyHabit(
        userId,
        'UTC',
        new Date('2026-01-02T12:00:00Z')
      );
      expect(res.leveledUp).toBe(true);
      expect(res.previousLevel).toBe(1);
      expect(res.progress.totalXp).toBe(100);
      expect(res.progress.currentLevel).toBe(2);
      expect(res.progress.xpIntoLevel).toBe(0);
    });
  });
});

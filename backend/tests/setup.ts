import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { Habit } from '../src/models/Habit';
import { HabitCompletion } from '../src/models/HabitCompletion';
import { PasswordResetToken } from '../src/models/PasswordResetToken';
import { Progress } from '../src/models/Progress';
import { User } from '../src/models/User';

let mongoServer: MongoMemoryServer;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test-super-secret-key-for-streakup-jwt';
  process.env.JWT_EXPIRES_IN = '1d';

  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  process.env.MONGODB_URI = uri;

  await mongoose.connect(uri);
  await Promise.all([
    User.ensureIndexes(),
    Progress.ensureIndexes(),
    Habit.ensureIndexes(),
    HabitCompletion.ensureIndexes(),
    PasswordResetToken.ensureIndexes(),
  ]);
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

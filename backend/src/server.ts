import { createApp } from './app';
import { connectDatabase } from './config/db';
import { assertRequiredEnv } from './config/env';

async function startServer() {
  const env = assertRequiredEnv();

  await connectDatabase(env.mongodbUri);
  console.log('Connected to MongoDB');

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`StreakUp API listening on port ${env.port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start StreakUp API:', err);
  process.exit(1);
});

import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import authRoutes from './routes/authRoutes';
import habitRoutes from './routes/habitRoutes';
import progressRoutes from './routes/progressRoutes';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: '16kb' }));

  app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok', service: 'streakup-api' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/habit', habitRoutes);
  app.use('/api/progress', progressRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

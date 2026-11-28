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

  app.get('/reset-password', (req, res) => {
    const rawToken = typeof req.query.token === 'string' ? req.query.token : '';
    const safeToken = rawToken.replace(/[^a-fA-F0-9]/g, '');
    const deepLink = `streakup://reset-password?token=${encodeURIComponent(safeToken)}`;

    res.status(200).type('html').send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>StreakUp — Reset Password</title>
  <style>
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #100B1F; color: #F5F3FF; display: flex; align-items: center; justify-content: center; min-height: 100vh; padding: 20px; box-sizing: border-box; }
    .card { width: 100%; max-width: 400px; background: #24183D; border: 1px solid #342654; border-radius: 18px; padding: 24px; }
    h1 { margin: 0 0 8px; font-size: 22px; color: #F5F3FF; }
    p { margin: 0 0 16px; font-size: 14px; color: #A69DBB; line-height: 1.5; }
    label { display: block; font-size: 13px; font-weight: 600; color: #C4B5FD; margin: 12px 0 6px; }
    input { width: 100%; box-sizing: border-box; padding: 12px 14px; border-radius: 12px; border: 1px solid #342654; background: #1A1230; color: #F5F3FF; font-size: 15px; }
    .btn { width: 100%; margin-top: 16px; padding: 14px; border: 0; border-radius: 12px; background: #8B5CF6; color: #F5F3FF; font-size: 15px; font-weight: 700; cursor: pointer; text-align: center; display: block; text-decoration: none; box-sizing: border-box; }
    .btn-secondary { background: #1A1230; border: 1px solid #8B5CF6; color: #C4B5FD; margin-top: 10px; }
    .msg { margin-top: 12px; font-size: 13px; line-height: 1.4; }
    .err { color: #F87171; }
    .ok { color: #34D399; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Reset Password</h1>
    <p>Enter a new password for your StreakUp account, or open the link directly in the app.</p>
    <form id="resetForm">
      <label for="np">New Password (min 8 characters)</label>
      <input id="np" type="password" required minlength="8" placeholder="Enter new password" />
      <label for="cp">Confirm New Password</label>
      <input id="cp" type="password" required minlength="8" placeholder="Re-enter new password" />
      <button class="btn" type="submit">Reset Password</button>
    </form>
    <a class="btn btn-secondary" href="${deepLink}">Open in StreakUp App</a>
    <div id="status" class="msg"></div>
  </div>
  <script>
    const token = ${JSON.stringify(safeToken)};
    const statusEl = document.getElementById('status');
    document.getElementById('resetForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      statusEl.className = 'msg';
      statusEl.textContent = 'Updating password...';
      const newPassword = document.getElementById('np').value;
      const confirmPassword = document.getElementById('cp').value;
      try {
        const res = await fetch('/api/auth/reset-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token, newPassword, confirmPassword })
        });
        const data = await res.json();
        if (!res.ok) {
          statusEl.className = 'msg err';
          statusEl.textContent = data.error || 'Failed to reset password.';
        } else {
          statusEl.className = 'msg ok';
          statusEl.textContent = data.message || 'Password reset! You can now log in in the app.';
        }
      } catch (err) {
        statusEl.className = 'msg err';
        statusEl.textContent = 'Network error. Please try again.';
      }
    });
  </script>
</body>
</html>`);
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/habit', habitRoutes);
  app.use('/api/progress', progressRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

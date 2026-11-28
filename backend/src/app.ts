import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import authRoutes from './routes/authRoutes';
import habitRoutes from './routes/habitRoutes';
import progressRoutes from './routes/progressRoutes';

export function createApp() {
  const app = express();

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          ...helmet.contentSecurityPolicy.getDefaultDirectives(),
          'script-src': ["'self'", "'unsafe-inline'"],
        },
      },
    })
  );
  app.use(cors());
  app.use(express.json({ limit: '16kb' }));
  app.use(express.urlencoded({ extended: false, limit: '16kb' }));

  app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok', service: 'streakup-api' });
  });

  app.get('/reset-password', (req, res) => {
    const rawToken = typeof req.query.token === 'string' ? req.query.token : '';
    const safeToken = rawToken.replace(/[^a-fA-F0-9]/g, '');
    const deepLink = `streakup://reset-password?token=${encodeURIComponent(safeToken)}`;
    const hasToken = safeToken.length > 0;

    res.status(200).type('html').send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>StreakUp — Reset Password</title>
  <style>
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #100B1F; color: #F5F3FF; display: flex; align-items: center; justify-content: center; min-height: 100vh; padding: 20px; box-sizing: border-box; }
    .card { width: 100%; max-width: 420px; background: #24183D; border: 1px solid #342654; border-radius: 18px; padding: 28px; box-shadow: 0 12px 36px rgba(0,0,0,0.4); }
    h1 { margin: 0 0 8px; font-size: 24px; font-weight: 800; color: #F5F3FF; }
    p.desc { margin: 0 0 18px; font-size: 14px; color: #A69DBB; line-height: 1.5; }
    .badge-ok { background: rgba(52, 211, 153, 0.15); border: 1px solid #34D399; color: #34D399; padding: 8px 12px; border-radius: 8px; font-size: 13px; margin-bottom: 16px; font-weight: 600; }
    .badge-warn { background: rgba(245, 158, 11, 0.15); border: 1px solid #F59E0B; color: #FBBF24; padding: 10px 12px; border-radius: 8px; font-size: 13px; margin-bottom: 16px; line-height: 1.4; }
    label { display: block; font-size: 13px; font-weight: 600; color: #C4B5FD; margin: 14px 0 6px; }
    input { width: 100%; box-sizing: border-box; padding: 13px 14px; border-radius: 12px; border: 1px solid #342654; background: #1A1230; color: #F5F3FF; font-size: 15px; outline: none; }
    input:focus { border-color: #8B5CF6; }
    .btn { width: 100%; margin-top: 20px; padding: 14px; border: 0; border-radius: 12px; background: #8B5CF6; color: #F5F3FF; font-size: 16px; font-weight: 700; cursor: pointer; text-align: center; display: block; text-decoration: none; box-sizing: border-box; transition: opacity 0.15s; }
    .btn:hover { opacity: 0.92; }
    .btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .btn-secondary { background: #1A1230; border: 1px solid #8B5CF6; color: #C4B5FD; margin-top: 12px; }
    .msg { margin-top: 16px; padding: 12px 14px; border-radius: 10px; font-size: 14px; line-height: 1.4; font-weight: 600; display: none; }
    .err { display: block; background: rgba(248, 113, 113, 0.15); border: 1px solid #F87171; color: #F87171; }
    .ok { display: block; background: rgba(52, 211, 153, 0.18); border: 1px solid #34D399; color: #34D399; }
    .hidden { display: none !important; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Reset Password</h1>
    <p class="desc">Enter a new password for your StreakUp account.</p>

    ${
      hasToken
        ? `<div class="badge-ok">&#10003; Reset security token verified from link</div>`
        : `<div class="badge-warn">&#9888; <strong>No token in link</strong><br/>Please paste the 64-character token from your reset email below.</div>`
    }

    <form id="resetForm" onsubmit="return false;">
      <div id="tokenFieldWrap" class="${hasToken ? 'hidden' : ''}">
        <label for="tok">Reset Token (from email)</label>
        <input id="tok" type="text" value="${safeToken}" placeholder="Paste token from reset email" autocomplete="off" />
      </div>

      <div id="formFields">
        <label for="np">New Password (min 8 characters)</label>
        <input id="np" type="password" required minlength="8" placeholder="Enter new password" />

        <label for="cp">Confirm New Password</label>
        <input id="cp" type="password" required minlength="8" placeholder="Re-enter new password" />

        <button id="submitBtn" class="btn" type="submit">Update Password</button>
      </div>
    </form>

    <div id="status" class="msg"></div>

    <a id="appBtn" class="btn btn-secondary ${hasToken ? '' : 'hidden'}" href="${deepLink}">Open in StreakUp App</a>
  </div>

  <script>
    const urlToken = ${JSON.stringify(safeToken)};
    const form = document.getElementById('resetForm');
    const submitBtn = document.getElementById('submitBtn');
    const statusEl = document.getElementById('status');
    const tokenInput = document.getElementById('tok');
    const formFields = document.getElementById('formFields');
    const appBtn = document.getElementById('appBtn');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      statusEl.className = 'msg hidden';
      statusEl.textContent = '';

      const token = (tokenInput ? tokenInput.value : urlToken).trim();
      const newPassword = document.getElementById('np').value;
      const confirmPassword = document.getElementById('cp').value;

      if (!token) {
        statusEl.className = 'msg err';
        statusEl.textContent = 'Please enter or paste the reset token from your email.';
        return;
      }

      if (newPassword.length < 8) {
        statusEl.className = 'msg err';
        statusEl.textContent = 'Password must be at least 8 characters long.';
        return;
      }

      if (newPassword !== confirmPassword) {
        statusEl.className = 'msg err';
        statusEl.textContent = 'Passwords do not match.';
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Updating password...';

      try {
        const res = await fetch('/api/auth/reset-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token, newPassword, confirmPassword })
        });

        const data = await res.json();

        if (!res.ok) {
          statusEl.className = 'msg err';
          statusEl.textContent = data.error || 'Failed to reset password. Please check your token.';
          submitBtn.disabled = false;
          submitBtn.textContent = 'Update Password';
        } else {
          statusEl.className = 'msg ok';
          statusEl.textContent = '✓ ' + (data.message || 'Password updated successfully! You can now log in.');
          formFields.classList.add('hidden');
          document.getElementById('tokenFieldWrap').classList.add('hidden');
          appBtn.classList.remove('hidden');
        }
      } catch (err) {
        statusEl.className = 'msg err';
        statusEl.textContent = 'Network error. Please try again.';
        submitBtn.disabled = false;
        submitBtn.textContent = 'Update Password';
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

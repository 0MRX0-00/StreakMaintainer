import nodemailer from 'nodemailer';
import { getEnv } from '../config/env';
import { ApiError } from '../utils/ApiError';

export function isEmailConfigured(): boolean {
  const { brevoApiKey, smtpHost, smtpUser, smtpPass, emailFrom } = getEnv();
  const hasBrevoApi = Boolean(brevoApiKey && emailFrom);
  const hasSmtp = Boolean(smtpHost && smtpUser && smtpPass && emailFrom);
  return hasBrevoApi || hasSmtp;
}

function parseSender(emailFrom: string): { name?: string; email: string } {
  const match = emailFrom.match(/^(.*?)<([^>]+)>$/);
  if (match) {
    const name = match[1].trim();
    const email = match[2].trim();
    return name ? { name, email } : { email };
  }
  return { email: emailFrom.trim() };
}

export async function sendPasswordResetEmail(
  toEmail: string,
  fullName: string,
  resetToken: string
): Promise<void> {
  const {
    brevoApiKey,
    smtpHost,
    smtpPort,
    smtpUser,
    smtpPass,
    emailFrom,
    passwordResetUrl,
  } = getEnv();

  if (!isEmailConfigured()) {
    throw new ApiError(
      503,
      'Password recovery email service is not configured on the server.'
    );
  }

  const separator = passwordResetUrl.includes('?') ? '&' : '?';
  const resetLink = `${passwordResetUrl}${separator}token=${encodeURIComponent(
    resetToken
  )}`;

  const subject = 'StreakUp — Reset Your Password';
  const textContent = [
    `Hi ${fullName},`,
    '',
    'We received a request to reset your StreakUp password.',
    `Reset link: ${resetLink}`,
    `Or paste this reset token in the app: ${resetToken}`,
    '',
    'This link expires in 15 minutes and can only be used once.',
    'If you did not request this, you can safely ignore this email.',
  ].join('\n');

  const htmlContent = `
    <div style="font-family: sans-serif; color: #1f2937; max-width: 520px; margin: 0 auto;">
      <h2 style="color: #6D28D9;">StreakUp Password Reset</h2>
      <p>Hi ${fullName},</p>
      <p>We received a request to reset your StreakUp password.</p>
      <p style="margin: 20px 0;">
        <a href="${resetLink}" style="background: #8B5CF6; color: #ffffff; padding: 12px 20px; border-radius: 8px; text-decoration: none; font-weight: 600;">
          Reset Password
        </a>
      </p>
      <p>If the button does not open the app, paste this reset token on the Reset Password screen:</p>
      <p style="background: #f3f4f6; padding: 10px 12px; border-radius: 6px; font-family: monospace; word-break: break-all;">${resetToken}</p>
      <p style="color: #6b7280; font-size: 13px;">This token expires in 15 minutes and can only be used once.</p>
    </div>
  `;

  // Prefer Brevo HTTPS API (port 443) so cloud hosts that block outbound SMTP (e.g. Render free tier) work reliably
  if (brevoApiKey) {
    const sender = parseSender(emailFrom);
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'api-key': brevoApiKey,
      },
      body: JSON.stringify({
        sender,
        to: [{ email: toEmail, name: fullName }],
        subject,
        htmlContent,
        textContent,
      }),
    });

    if (!response.ok) {
      const errBody = await response.text();
      throw new ApiError(
        502,
        `Email delivery failed (${response.status}): ${errBody.slice(0, 160)}`
      );
    }
    return;
  }

  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpPort === 465,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });

  try {
    await transporter.sendMail({
      from: emailFrom,
      to: toEmail,
      subject,
      text: textContent,
      html: htmlContent,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'SMTP error';
    throw new ApiError(
      502,
      `Email delivery failed via SMTP (${msg}). On Render free tier, use BREVO_API_KEY instead of SMTP port 587.`
    );
  }
}

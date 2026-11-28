import nodemailer from 'nodemailer';
import { getEnv } from '../config/env';
import { ApiError } from '../utils/ApiError';

export function isEmailConfigured(): boolean {
  const { smtpHost, smtpUser, smtpPass, emailFrom } = getEnv();
  return Boolean(smtpHost && smtpUser && smtpPass && emailFrom);
}

export async function sendPasswordResetEmail(
  toEmail: string,
  fullName: string,
  resetToken: string
): Promise<void> {
  const {
    smtpHost,
    smtpPort,
    smtpUser,
    smtpPass,
    emailFrom,
    passwordResetUrl,
  } = getEnv();

  if (!smtpHost || !smtpUser || !smtpPass || !emailFrom) {
    throw new ApiError(
      503,
      'Password recovery email service is not configured on the server.'
    );
  }

  const separator = passwordResetUrl.includes('?') ? '&' : '?';
  const resetLink = `${passwordResetUrl}${separator}token=${encodeURIComponent(
    resetToken
  )}`;

  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpPort === 465,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });

  await transporter.sendMail({
    from: emailFrom,
    to: toEmail,
    subject: 'StreakUp — Reset Your Password',
    text: [
      `Hi ${fullName},`,
      '',
      'We received a request to reset your StreakUp password.',
      `Reset link: ${resetLink}`,
      `Or paste this reset token in the app: ${resetToken}`,
      '',
      'This link expires in 15 minutes and can only be used once.',
      'If you did not request this, you can safely ignore this email.',
    ].join('\n'),
    html: `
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
    `,
  });
}

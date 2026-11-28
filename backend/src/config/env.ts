import dotenv from 'dotenv';

dotenv.config();

export function getEnv() {
  const port = Number(process.env.PORT || 5000);
  const mongodbUri = process.env.MONGODB_URI || '';
  const jwtSecret = process.env.JWT_SECRET || '';
  const jwtExpiresIn = process.env.JWT_EXPIRES_IN || '1d';

  const brevoApiKey = process.env.BREVO_API_KEY?.trim() || '';
  const smtpHost = process.env.SMTP_HOST?.trim() || '';
  const smtpPort = Number(process.env.SMTP_PORT || 587);
  const smtpUser = process.env.SMTP_USER?.trim() || '';
  const smtpPass = process.env.SMTP_PASS || '';
  const emailFrom = process.env.EMAIL_FROM?.trim() || '';
  const passwordResetUrl =
    process.env.PASSWORD_RESET_URL?.trim() || 'streakup://reset-password';

  return {
    port: Number.isFinite(port) && port > 0 ? port : 5000,
    mongodbUri,
    jwtSecret,
    jwtExpiresIn,
    brevoApiKey,
    smtpHost,
    smtpPort: Number.isFinite(smtpPort) && smtpPort > 0 ? smtpPort : 587,
    smtpUser,
    smtpPass,
    emailFrom,
    passwordResetUrl,
    nodeEnv: process.env.NODE_ENV || 'development',
  };
}

export function assertRequiredEnv() {
  const env = getEnv();
  if (!env.mongodbUri) {
    throw new Error('MONGODB_URI environment variable is required.');
  }
  if (!env.jwtSecret || env.jwtSecret.length < 16) {
    throw new Error(
      'JWT_SECRET environment variable is required and must be at least 16 characters.'
    );
  }
  return env;
}

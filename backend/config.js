import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function positiveInt(raw, fallback) {
  const parsed = Number.parseInt(String(raw ?? ''), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function isPlaceholder(value) {
  if (!value) return true;
  const trimmed = String(value).trim();
  if (!trimmed) return true;
  return /^(MY_|YOUR_|CHANGE_ME|REPLACE_ME|PLACEHOLDER)/i.test(trimmed);
}

const envJwtSecret = (process.env.JWT_SECRET || '').trim();
function resolveJwtSecret() {
  if (envJwtSecret) {
    if (envJwtSecret.length < 32 && (process.env.NODE_ENV || '').trim() === 'production') {
      throw new Error('JWT_SECRET must be at least 32 characters in production.');
    }
    return envJwtSecret;
  }

  if ((process.env.NODE_ENV || '').trim() === 'production') {
    throw new Error(
      'Missing required JWT_SECRET environment variable in production. Set a persistent 32+ character secret.',
    );
  }

  // Persist a local development secret in gitignored backend/data so dev restarts keep sessions valid.
  const secretFile = path.join(rootDir, 'backend', 'data', '.dev_jwt_secret');
  try {
    if (fs.existsSync(secretFile)) {
      const stored = fs.readFileSync(secretFile, 'utf8').trim();
      if (stored.length >= 32) return stored;
    }
    fs.mkdirSync(path.dirname(secretFile), { recursive: true });
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(secretFile, generated, { mode: 0o600 });
    return generated;
  } catch {
    return crypto.randomBytes(32).toString('hex');
  }
}

const jwtSecret = resolveJwtSecret();
const envOtpPepper = (process.env.OTP_PEPPER || '').trim();
const otpPepper =
  envOtpPepper ||
  crypto.createHash('sha256').update(`${jwtSecret}:briefready-otp-pepper`).digest('hex');

const rawAllowedOrigins = [
  ...(process.env.ALLOWED_ORIGINS || '').split(','),
  process.env.APP_URL || '',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
];

const allowedOrigins = Array.from(
  new Set(
    rawAllowedOrigins
      .map((origin) => origin.trim().replace(/\/+$/, ''))
      .filter((origin) => origin && !isPlaceholder(origin)),
  ),
);

const rawDbPath = (process.env.DB_PATH || '').trim();
const dbPath = rawDbPath
  ? path.isAbsolute(rawDbPath)
    ? rawDbPath
    : path.resolve(rootDir, rawDbPath)
  : path.join(rootDir, 'backend', 'data', 'briefready.sqlite');

export const config = {
  rootDir,
  nodeEnv: (process.env.NODE_ENV || 'development').trim(),
  isProduction: (process.env.NODE_ENV || '').trim() === 'production',
  port: positiveInt(process.env.BACKEND_PORT || process.env.PORT, 4000),
  dbPath,
  jwtSecret,
  jwtSecretIsEphemeral: !envJwtSecret,
  otpPepper,
  authCookieName: 'briefready_session',
  sessionTtlHours: positiveInt(process.env.SESSION_TTL_HOURS, 24),
  rememberMeTtlDays: positiveInt(process.env.REMEMBER_ME_TTL_DAYS, 30),
  allowedOrigins,
  smtp: {
    senderEmail: (process.env.SMTP_SENDER_EMAIL || 'cngowthamkumar@gmail.com').trim(),
    host: (process.env.SMTP_HOST || 'smtp.gmail.com').trim(),
    port: positiveInt(process.env.SMTP_PORT, 465),
    user: (process.env.SMTP_USER || '').trim(),
    pass: (() => {
      const rawHost = (process.env.SMTP_HOST || 'smtp.gmail.com').trim().toLowerCase();
      const rawPass = (process.env.SMTP_PASS || '').trim();
      return rawHost.includes('gmail.com') ? rawPass.replace(/\s+/g, '') : rawPass;
    })(),
  },
  otp: {
    expiryMinutes: positiveInt(process.env.OTP_EXPIRY_MINUTES, 10),
    resendCooldownSeconds: positiveInt(process.env.OTP_RESEND_COOLDOWN_SECONDS, 60),
    maxAttempts: positiveInt(process.env.OTP_MAX_ATTEMPTS, 5),
    tokenExpiryMinutes: positiveInt(process.env.VERIFICATION_TOKEN_EXPIRY_MINUTES, 15),
  },
  gemini: {
    apiKey: (process.env.GEMINI_API_KEY || '').trim(),
    model: (() => {
      const requested = (process.env.GEMINI_MODEL || '').trim();
      if (!requested || /^(gemini-1\.|gemini-2\.0|gemini-2\.5-flash|gemini-pro)/i.test(requested)) {
        return 'gemini-helium';
      }
      return requested;
    })(),
    timeoutMs: positiveInt(process.env.GEMINI_TIMEOUT_MS, 120000),
    maxRetries: positiveInt(process.env.GEMINI_MAX_RETRIES, 1),
  },
  isSmtpConfigured() {
    return (
      !isPlaceholder(this.smtp.host) &&
      this.smtp.port > 0 &&
      !isPlaceholder(this.smtp.user) &&
      !isPlaceholder(this.smtp.pass) &&
      !isPlaceholder(this.smtp.senderEmail)
    );
  },
  isGeminiConfigured() {
    return !isPlaceholder(this.gemini.apiKey);
  },
};

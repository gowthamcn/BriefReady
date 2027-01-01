import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { getDb } from '../database.js';
import {
  consumePasswordResetToken,
  consumeVerificationToken,
  deletePasswordResetOtpRecord,
  isValidEmail,
  issuePasswordResetOtp,
  normalizeEmail,
  verifyPasswordResetOtp,
} from '../otp.js';
import { AppError } from '../utils/appError.js';
import { sendPasswordResetOtpEmail } from './emailService.js';

const BCRYPT_ROUNDS = 12;

function validatePassword(password) {
  const value = String(password ?? '');
  if (value.length < 8) {
    throw new AppError(400, 'Password must be at least 8 characters long.', 'WEAK_PASSWORD');
  }
  if (value.length > 128) {
    throw new AppError(400, 'Password must be 128 characters or fewer.', 'WEAK_PASSWORD');
  }
  const hasUpper = /[A-Z]/.test(value);
  const hasLower = /[a-z]/.test(value);
  const hasNumber = /[0-9]/.test(value);
  const hasSpecial = /[^A-Za-z0-9]/.test(value);

  if (!hasUpper || !hasLower || !hasNumber || !hasSpecial) {
    throw new AppError(
      400,
      'Password must include uppercase, lowercase, numeric, and special characters.',
      'WEAK_PASSWORD',
    );
  }
  return value;
}

function normalizeUsername(username) {
  return String(username ?? '').trim().toLowerCase();
}

function validateUsername(username) {
  const normalized = normalizeUsername(username);
  if (!/^[a-z0-9_.-]{3,32}$/.test(normalized)) {
    throw new AppError(
      400,
      'Username must be 3–32 characters using letters, numbers, dots, underscores, or hyphens.',
      'INVALID_USERNAME',
    );
  }
  return normalized;
}

function mapUserProfile(row) {
  return {
    id: row.id,
    fullName: row.full_name,
    username: row.username,
    email: row.email,
    phone: row.phone,
    avatarUrl: row.avatar_url ?? null,
    emailVerified: Boolean(row.email_verified),
    createdAt: row.created_at,
  };
}

export function getUserById(userId) {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT u.id, u.full_name, u.username, u.email, u.phone, u.email_verified, u.created_at, p.avatar_url
       FROM users u
       LEFT JOIN user_profiles p ON p.user_id = u.id
       WHERE u.id = ?
       LIMIT 1`,
    )
    .get(userId);

  return row ? mapUserProfile(row) : null;
}

export async function registerUser({
  fullName,
  username,
  phone,
  email,
  password,
  verificationToken,
}) {
  const cleanFullName = String(fullName ?? '').trim();
  if (cleanFullName.length < 2 || cleanFullName.length > 100) {
    throw new AppError(
      400,
      'Full name must be between 2 and 100 characters.',
      'INVALID_FULL_NAME',
    );
  }

  const cleanUsername = validateUsername(username);
  const cleanEmail = normalizeEmail(email);
  if (!isValidEmail(cleanEmail)) {
    throw new AppError(400, 'Please enter a valid email address.', 'INVALID_EMAIL');
  }

  const cleanPhone = String(phone ?? '').trim().slice(0, 30);
  const validPassword = validatePassword(password);

  if (!String(verificationToken ?? '').trim()) {
    throw new AppError(
      400,
      'Email verification is required before creating an account.',
      'EMAIL_NOT_VERIFIED',
    );
  }

  const db = getDb();

  // Check duplicates before consuming the email verification token.
  const existingEmail = db
    .prepare(`SELECT id FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1`)
    .get(cleanEmail);
  if (existingEmail) {
    throw new AppError(409, 'An account with this email address already exists.', 'EMAIL_EXISTS');
  }

  const existingUsername = db
    .prepare(`SELECT id FROM users WHERE LOWER(username) = LOWER(?) LIMIT 1`)
    .get(cleanUsername);
  if (existingUsername) {
    throw new AppError(409, 'This username is already taken.', 'USERNAME_EXISTS');
  }

  // Hash password outside the write transaction so the event loop stays responsive.
  const passwordHash = await bcrypt.hash(validPassword, BCRYPT_ROUNDS);
  const userId = crypto.randomUUID();
  const nowIso = new Date().toISOString();

  const createAccountTx = db.transaction(() => {
    consumeVerificationToken(cleanEmail, verificationToken, 'registration');

    db.prepare(
      `INSERT INTO users (
         id, full_name, username, email, phone, password_hash, email_verified, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)`,
    ).run(
      userId,
      cleanFullName,
      cleanUsername,
      cleanEmail,
      cleanPhone,
      passwordHash,
      nowIso,
      nowIso,
    );

    db.prepare(
      `INSERT INTO user_profiles (user_id, avatar_url, role_title, bio, workspace_preferences_json, updated_at)
       VALUES (?, NULL, '', '', '{}', ?)`,
    ).run(userId, nowIso);

    db.prepare(
      `INSERT INTO notification_preferences (
         user_id, email_analysis_ready, email_security_alerts, email_product_updates, in_app_notifications, updated_at
       ) VALUES (?, 1, 1, 0, 1, ?)`,
    ).run(userId, nowIso);
  });

  try {
    createAccountTx();
  } catch (err) {
    if (err instanceof AppError) throw err;
    if (err && err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      throw new AppError(
        409,
        'An account with this email or username already exists.',
        'ACCOUNT_EXISTS',
      );
    }
    throw err;
  }

  return { email: cleanEmail, userId };
}

export async function loginUser({
  identifier,
  password,
  rememberMe = false,
  userAgent = '',
  ipAddress = '',
}) {
  const cleanIdentifier = String(identifier ?? '').trim().toLowerCase();
  const rawPassword = String(password ?? '');

  if (!cleanIdentifier || !rawPassword) {
    throw new AppError(
      400,
      'Please enter your username or email and password.',
      'MISSING_CREDENTIALS',
    );
  }

  const db = getDb();
  const row = db
    .prepare(
      `SELECT u.*, p.avatar_url
       FROM users u
       LEFT JOIN user_profiles p ON p.user_id = u.id
       WHERE LOWER(u.email) = ? OR LOWER(u.username) = ?
       LIMIT 1`,
    )
    .get(cleanIdentifier, cleanIdentifier);

  if (!row) {
    throw new AppError(401, 'Invalid username/email or password.', 'INVALID_CREDENTIALS');
  }

  const passwordMatches = await bcrypt.compare(rawPassword, row.password_hash);
  if (!passwordMatches) {
    throw new AppError(401, 'Invalid username/email or password.', 'INVALID_CREDENTIALS');
  }

  const isRemember = Boolean(rememberMe);
  const maxAgeMs = isRemember
    ? config.rememberMeTtlDays * 24 * 60 * 60 * 1000
    : config.sessionTtlHours * 60 * 60 * 1000;

  const now = new Date();
  const nowIso = now.toISOString();
  const expiresAtIso = new Date(now.getTime() + maxAgeMs).toISOString();
  const sessionId = crypto.randomUUID();
  const tokenJti = crypto.randomUUID();

  db.prepare(
    `INSERT INTO sessions (
       id, user_id, token_jti, remember_me, user_agent, ip_address, created_at, last_seen_at, expires_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    sessionId,
    row.id,
    tokenJti,
    isRemember ? 1 : 0,
    String(userAgent ?? '').slice(0, 300),
    String(ipAddress ?? '').slice(0, 64),
    nowIso,
    nowIso,
    expiresAtIso,
  );

  const token = jwt.sign(
    {
      sub: row.id,
      sid: sessionId,
      jti: tokenJti,
    },
    config.jwtSecret,
    {
      algorithm: 'HS256',
      expiresIn: Math.floor(maxAgeMs / 1000),
    },
  );

  return {
    token,
    maxAgeMs,
    expiresAt: expiresAtIso,
    user: mapUserProfile(row),
  };
}

export function logoutSession(sessionId) {
  if (!sessionId) return;
  const db = getDb();
  const nowIso = new Date().toISOString();
  db.prepare(
    `UPDATE sessions SET revoked_at = ?, last_seen_at = ? WHERE id = ? AND revoked_at IS NULL`,
  ).run(nowIso, nowIso, sessionId);
}

export function logoutAllSessions(userId) {
  const db = getDb();
  const nowIso = new Date().toISOString();
  const result = db
    .prepare(
      `UPDATE sessions SET revoked_at = ?, last_seen_at = ? WHERE user_id = ? AND revoked_at IS NULL`,
    )
    .run(nowIso, nowIso, userId);
  return { revokedCount: result.changes };
}

export function listActiveSessions(userId, currentSessionId) {
  const db = getDb();
  const nowIso = new Date().toISOString();
  const rows = db
    .prepare(
      `SELECT id, user_agent, ip_address, last_seen_at
       FROM sessions
       WHERE user_id = ? AND revoked_at IS NULL AND expires_at > ?
       ORDER BY last_seen_at DESC`,
    )
    .all(userId, nowIso);

  return rows.map((row) => ({
    id: row.id,
    device: row.user_agent ? row.user_agent.slice(0, 120) : 'Browser session',
    location: row.ip_address || undefined,
    lastActive: row.last_seen_at,
    current: row.id === currentSessionId,
  }));
}

export async function changeUserPassword({
  userId,
  currentPassword,
  newPassword,
  currentSessionId,
}) {
  const validNewPassword = validatePassword(newPassword);
  const db = getDb();
  const user = db
    .prepare(`SELECT id, password_hash FROM users WHERE id = ? LIMIT 1`)
    .get(userId);

  if (!user) {
    throw new AppError(404, 'Account not found.', 'USER_NOT_FOUND');
  }

  const matches = await bcrypt.compare(String(currentPassword ?? ''), user.password_hash);
  if (!matches) {
    throw new AppError(401, 'Current password is incorrect.', 'INVALID_PASSWORD');
  }

  const nextHash = await bcrypt.hash(validNewPassword, BCRYPT_ROUNDS);
  const nowIso = new Date().toISOString();

  const tx = db.transaction(() => {
    db.prepare(`UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?`).run(
      nextHash,
      nowIso,
      userId,
    );
    db.prepare(
      `UPDATE sessions
       SET revoked_at = ?
       WHERE user_id = ? AND id != ? AND revoked_at IS NULL`,
    ).run(nowIso, userId, currentSessionId || '');
  });
  tx();
}

export async function deleteUserAccount({ userId, password }) {
  const db = getDb();
  const user = db
    .prepare(`SELECT id, password_hash FROM users WHERE id = ? LIMIT 1`)
    .get(userId);

  if (!user) {
    throw new AppError(404, 'Account not found.', 'USER_NOT_FOUND');
  }

  const matches = await bcrypt.compare(String(password ?? ''), user.password_hash);
  if (!matches) {
    throw new AppError(401, 'Password confirmation is incorrect.', 'INVALID_PASSWORD');
  }

  db.prepare(`DELETE FROM users WHERE id = ?`).run(userId);
}

export async function requestPasswordReset(email) {
  const cleanEmail = normalizeEmail(email);
  if (!isValidEmail(cleanEmail)) {
    throw new AppError(400, 'Please enter a valid email address.', 'INVALID_EMAIL');
  }

  if (!config.isSmtpConfigured()) {
    throw new AppError(
      503,
      'Password recovery email service is temporarily unavailable. No reset code was sent—please try again later.',
      'SMTP_NOT_CONFIGURED',
    );
  }

  const db = getDb();
  const user = db
    .prepare(`SELECT id, email FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1`)
    .get(cleanEmail);

  // Never reveal whether an account exists for the supplied email.
  const genericResponse = {
    cooldownSeconds: config.otp.resendCooldownSeconds,
    message: 'If an account exists for that email, a reset verification code has been sent.',
  };

  if (!user) {
    return genericResponse;
  }

  const { recordId, otp } = issuePasswordResetOtp(user.id, user.email);
  try {
    await sendPasswordResetOtpEmail(user.email, otp);
  } catch (err) {
    deletePasswordResetOtpRecord(recordId);
    throw err;
  }

  return genericResponse;
}

export function verifyResetOtp(email, otp) {
  return verifyPasswordResetOtp(email, otp);
}

export async function completePasswordReset({ resetToken, newPassword }) {
  const validNewPassword = validatePassword(newPassword);
  const newPasswordHash = await bcrypt.hash(validNewPassword, BCRYPT_ROUNDS);
  const db = getDb();
  const nowIso = new Date().toISOString();

  const tx = db.transaction(() => {
    const { userId } = consumePasswordResetToken(resetToken);

    db.prepare(`UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?`).run(
      newPasswordHash,
      nowIso,
      userId,
    );

    db.prepare(
      `UPDATE sessions SET revoked_at = ?, last_seen_at = ? WHERE user_id = ? AND revoked_at IS NULL`,
    ).run(nowIso, nowIso, userId);
  });

  tx();
}

import crypto from 'node:crypto';
import { config } from './config.js';
import { getDb } from './database.js';
import { AppError } from './utils/appError.js';

export function normalizeEmail(email) {
  return String(email ?? '').trim().toLowerCase();
}

export function isValidEmail(email) {
  const normalized = normalizeEmail(email);
  return normalized.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized);
}

export function generateOtp() {
  return crypto.randomInt(100000, 1000000).toString();
}

export function hashOtp(email, purpose, otp) {
  const normalized = `${normalizeEmail(email)}:${purpose}:${String(otp).trim()}`;
  return crypto
    .createHmac('sha256', config.otpPepper)
    .update(normalized)
    .digest('hex');
}

export function hashToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

export function generateOpaqueToken() {
  return crypto.randomBytes(32).toString('hex');
}

function safeEqualHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  if (a.length !== b.length || a.length === 0) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
  } catch {
    return false;
  }
}

export function issueRegistrationOtp(email, purpose = 'registration') {
  const normalizedEmail = normalizeEmail(email);
  if (!isValidEmail(normalizedEmail)) {
    throw new AppError(400, 'Please enter a valid email address.', 'INVALID_EMAIL');
  }

  const db = getDb();
  const now = new Date();
  const nowIso = now.toISOString();

  const latest = db
    .prepare(
      `SELECT id, resend_available_at
       FROM email_verifications
       WHERE email = ? AND purpose = ? AND consumed_at IS NULL
       ORDER BY created_at DESC
       LIMIT 1`,
    )
    .get(normalizedEmail, purpose);

  if (latest && latest.resend_available_at > nowIso) {
    const remainingSeconds = Math.max(
      1,
      Math.ceil((Date.parse(latest.resend_available_at) - now.getTime()) / 1000),
    );
    throw new AppError(
      429,
      `Please wait ${remainingSeconds} seconds before requesting another verification code.`,
      'OTP_COOLDOWN',
    );
  }

  const otp = generateOtp();
  const otpHash = hashOtp(normalizedEmail, purpose, otp);
  const recordId = crypto.randomUUID();
  const expiresAt = new Date(
    now.getTime() + config.otp.expiryMinutes * 60 * 1000,
  ).toISOString();
  const resendAvailableAt = new Date(
    now.getTime() + config.otp.resendCooldownSeconds * 1000,
  ).toISOString();

  const tx = db.transaction(() => {
    db.prepare(
      `UPDATE email_verifications
       SET consumed_at = ?, updated_at = ?
       WHERE email = ? AND purpose = ? AND consumed_at IS NULL`,
    ).run(nowIso, nowIso, normalizedEmail, purpose);

    db.prepare(
      `INSERT INTO email_verifications (
         id, email, purpose, otp_hash, expires_at, resend_available_at,
         attempts, max_attempts, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`,
    ).run(
      recordId,
      normalizedEmail,
      purpose,
      otpHash,
      expiresAt,
      resendAvailableAt,
      config.otp.maxAttempts,
      nowIso,
      nowIso,
    );
  });
  tx();

  return {
    recordId,
    otp,
    expiresInMinutes: config.otp.expiryMinutes,
    cooldownSeconds: config.otp.resendCooldownSeconds,
  };
}

export function deleteRegistrationOtpRecord(recordId) {
  if (!recordId) return;
  const db = getDb();
  db.prepare(`DELETE FROM email_verifications WHERE id = ?`).run(recordId);
}

export function verifyRegistrationOtp(email, otp, purpose = 'registration') {
  const normalizedEmail = normalizeEmail(email);
  const normalizedOtp = String(otp ?? '').trim();

  if (!isValidEmail(normalizedEmail)) {
    throw new AppError(400, 'Please enter a valid email address.', 'INVALID_EMAIL');
  }
  if (!/^\d{6}$/.test(normalizedOtp)) {
    throw new AppError(
      400,
      'Please enter a valid 6-digit numeric verification code.',
      'INVALID_OTP_FORMAT',
    );
  }

  const db = getDb();
  const now = new Date();
  const nowIso = now.toISOString();

  const record = db
    .prepare(
      `SELECT id, otp_hash, expires_at, attempts, max_attempts, verified_at, consumed_at
       FROM email_verifications
       WHERE email = ? AND purpose = ? AND consumed_at IS NULL
       ORDER BY created_at DESC
       LIMIT 1`,
    )
    .get(normalizedEmail, purpose);

  if (!record) {
    throw new AppError(
      400,
      'No active verification code was found for this email. Please request a new code.',
      'OTP_NOT_FOUND',
    );
  }

  if (record.verified_at) {
    throw new AppError(
      400,
      'This verification code has already been used. Please request a new code if needed.',
      'OTP_ALREADY_USED',
    );
  }

  if (record.attempts >= record.max_attempts) {
    throw new AppError(
      429,
      'Too many invalid attempts. Please request a new verification code.',
      'OTP_LOCKED',
    );
  }

  if (record.expires_at <= nowIso) {
    throw new AppError(
      400,
      'This verification code has expired. Please request a new code.',
      'OTP_EXPIRED',
    );
  }

  const candidateHash = hashOtp(normalizedEmail, purpose, normalizedOtp);
  if (!safeEqualHex(record.otp_hash, candidateHash)) {
    const nextAttempts = record.attempts + 1;
    db.prepare(
      `UPDATE email_verifications SET attempts = ?, updated_at = ? WHERE id = ?`,
    ).run(nextAttempts, nowIso, record.id);

    const remaining = Math.max(0, record.max_attempts - nextAttempts);
    if (remaining === 0) {
      throw new AppError(
        429,
        'Too many invalid attempts. Please request a new verification code.',
        'OTP_LOCKED',
      );
    }

    throw new AppError(
      400,
      `Invalid verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
      'OTP_INVALID',
    );
  }

  const verificationToken = generateOpaqueToken();
  const verificationTokenHash = hashToken(verificationToken);
  const tokenExpiresAt = new Date(
    now.getTime() + config.otp.tokenExpiryMinutes * 60 * 1000,
  ).toISOString();

  db.prepare(
    `UPDATE email_verifications
     SET verified_at = ?, verification_token_hash = ?, token_expires_at = ?, updated_at = ?
     WHERE id = ?`,
  ).run(nowIso, verificationTokenHash, tokenExpiresAt, nowIso, record.id);

  return { verificationToken };
}

export function consumeVerificationToken(email, rawToken, purpose = 'registration') {
  const normalizedEmail = normalizeEmail(email);
  const token = String(rawToken ?? '').trim();
  if (!token) {
    throw new AppError(
      400,
      'Email verification is required before creating an account.',
      'EMAIL_NOT_VERIFIED',
    );
  }

  const db = getDb();
  const nowIso = new Date().toISOString();
  const tokenHash = hashToken(token);

  const record = db
    .prepare(
      `SELECT id, email, verified_at, token_expires_at, consumed_at
       FROM email_verifications
       WHERE verification_token_hash = ? AND purpose = ?
       LIMIT 1`,
    )
    .get(tokenHash, purpose);

  if (!record || record.email.toLowerCase() !== normalizedEmail) {
    throw new AppError(
      400,
      'Invalid email verification token. Please verify your email address again.',
      'INVALID_VERIFICATION_TOKEN',
    );
  }
  if (!record.verified_at || record.consumed_at) {
    throw new AppError(
      400,
      'This email verification token has already been used. Please verify your email again.',
      'VERIFICATION_TOKEN_USED',
    );
  }
  if (!record.token_expires_at || record.token_expires_at <= nowIso) {
    throw new AppError(
      400,
      'Your email verification has expired. Please request a new code.',
      'VERIFICATION_TOKEN_EXPIRED',
    );
  }

  const updated = db
    .prepare(
      `UPDATE email_verifications
       SET consumed_at = ?, updated_at = ?
       WHERE id = ? AND consumed_at IS NULL`,
    )
    .run(nowIso, nowIso, record.id);

  if (updated.changes !== 1) {
    throw new AppError(
      400,
      'This email verification token has already been used.',
      'VERIFICATION_TOKEN_USED',
    );
  }

  return true;
}

export function issuePasswordResetOtp(userId, email) {
  const normalizedEmail = normalizeEmail(email);
  const db = getDb();
  const now = new Date();
  const nowIso = now.toISOString();

  const latest = db
    .prepare(
      `SELECT id, resend_available_at
       FROM password_reset_tokens
       WHERE email = ? AND consumed_at IS NULL
       ORDER BY created_at DESC
       LIMIT 1`,
    )
    .get(normalizedEmail);

  if (latest && latest.resend_available_at > nowIso) {
    const remainingSeconds = Math.max(
      1,
      Math.ceil((Date.parse(latest.resend_available_at) - now.getTime()) / 1000),
    );
    throw new AppError(
      429,
      `Please wait ${remainingSeconds} seconds before requesting another reset code.`,
      'OTP_COOLDOWN',
    );
  }

  const otp = generateOtp();
  const otpHash = hashOtp(normalizedEmail, 'password_reset', otp);
  const recordId = crypto.randomUUID();
  const expiresAt = new Date(
    now.getTime() + config.otp.expiryMinutes * 60 * 1000,
  ).toISOString();
  const resendAvailableAt = new Date(
    now.getTime() + config.otp.resendCooldownSeconds * 1000,
  ).toISOString();

  const tx = db.transaction(() => {
    db.prepare(
      `UPDATE password_reset_tokens
       SET consumed_at = ?, updated_at = ?
       WHERE user_id = ? AND consumed_at IS NULL`,
    ).run(nowIso, nowIso, userId);

    db.prepare(
      `INSERT INTO password_reset_tokens (
         id, user_id, email, otp_hash, expires_at, resend_available_at,
         attempts, max_attempts, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`,
    ).run(
      recordId,
      userId,
      normalizedEmail,
      otpHash,
      expiresAt,
      resendAvailableAt,
      config.otp.maxAttempts,
      nowIso,
      nowIso,
    );
  });
  tx();

  return {
    recordId,
    otp,
    expiresInMinutes: config.otp.expiryMinutes,
    cooldownSeconds: config.otp.resendCooldownSeconds,
  };
}

export function deletePasswordResetOtpRecord(recordId) {
  if (!recordId) return;
  const db = getDb();
  db.prepare(`DELETE FROM password_reset_tokens WHERE id = ?`).run(recordId);
}

export function verifyPasswordResetOtp(email, otp) {
  const normalizedEmail = normalizeEmail(email);
  const normalizedOtp = String(otp ?? '').trim();

  if (!isValidEmail(normalizedEmail)) {
    throw new AppError(400, 'Please enter a valid email address.', 'INVALID_EMAIL');
  }
  if (!/^\d{6}$/.test(normalizedOtp)) {
    throw new AppError(
      400,
      'Please enter a valid 6-digit numeric reset code.',
      'INVALID_OTP_FORMAT',
    );
  }

  const db = getDb();
  const now = new Date();
  const nowIso = now.toISOString();

  const record = db
    .prepare(
      `SELECT id, user_id, otp_hash, expires_at, attempts, max_attempts, verified_at, consumed_at
       FROM password_reset_tokens
       WHERE email = ? AND consumed_at IS NULL
       ORDER BY created_at DESC
       LIMIT 1`,
    )
    .get(normalizedEmail);

  if (!record || record.verified_at) {
    throw new AppError(400, 'Invalid or expired reset code.', 'OTP_INVALID');
  }
  if (record.attempts >= record.max_attempts) {
    throw new AppError(
      429,
      'Too many invalid attempts. Please request a new reset code.',
      'OTP_LOCKED',
    );
  }
  if (record.expires_at <= nowIso) {
    throw new AppError(
      400,
      'This reset code has expired. Please request a new code.',
      'OTP_EXPIRED',
    );
  }

  const candidateHash = hashOtp(normalizedEmail, 'password_reset', normalizedOtp);
  if (!safeEqualHex(record.otp_hash, candidateHash)) {
    const nextAttempts = record.attempts + 1;
    db.prepare(
      `UPDATE password_reset_tokens SET attempts = ?, updated_at = ? WHERE id = ?`,
    ).run(nextAttempts, nowIso, record.id);

    if (nextAttempts >= record.max_attempts) {
      throw new AppError(
        429,
        'Too many invalid attempts. Please request a new reset code.',
        'OTP_LOCKED',
      );
    }
    throw new AppError(400, 'Invalid or expired reset code.', 'OTP_INVALID');
  }

  const resetToken = generateOpaqueToken();
  const resetTokenHash = hashToken(resetToken);
  const tokenExpiresAt = new Date(
    now.getTime() + config.otp.tokenExpiryMinutes * 60 * 1000,
  ).toISOString();

  db.prepare(
    `UPDATE password_reset_tokens
     SET verified_at = ?, reset_token_hash = ?, token_expires_at = ?, updated_at = ?
     WHERE id = ?`,
  ).run(nowIso, resetTokenHash, tokenExpiresAt, nowIso, record.id);

  return { resetToken };
}

export function consumePasswordResetToken(rawToken) {
  const token = String(rawToken ?? '').trim();
  if (!token) {
    throw new AppError(400, 'Missing password reset token.', 'INVALID_RESET_TOKEN');
  }

  const db = getDb();
  const nowIso = new Date().toISOString();
  const tokenHash = hashToken(token);

  const record = db
    .prepare(
      `SELECT id, user_id, email, verified_at, token_expires_at, consumed_at
       FROM password_reset_tokens
       WHERE reset_token_hash = ?
       LIMIT 1`,
    )
    .get(tokenHash);

  if (!record || !record.verified_at || record.consumed_at) {
    throw new AppError(
      400,
      'Invalid or already used password reset token.',
      'INVALID_RESET_TOKEN',
    );
  }
  if (!record.token_expires_at || record.token_expires_at <= nowIso) {
    throw new AppError(
      400,
      'Your password reset session has expired. Please request a new reset code.',
      'RESET_TOKEN_EXPIRED',
    );
  }

  const updated = db
    .prepare(
      `UPDATE password_reset_tokens
       SET consumed_at = ?, updated_at = ?
       WHERE id = ? AND consumed_at IS NULL`,
    )
    .run(nowIso, nowIso, record.id);

  if (updated.changes !== 1) {
    throw new AppError(
      400,
      'This password reset token has already been used.',
      'INVALID_RESET_TOKEN',
    );
  }

  return { userId: record.user_id, email: record.email };
}

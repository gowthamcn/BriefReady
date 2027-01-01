import { getDb } from '../database.js';
import { AppError } from '../utils/appError.js';
import { getUserById } from './authService.js';

function normalizeUsername(raw) {
  return String(raw ?? '').trim().toLowerCase();
}

export function updateProfile(userId, { fullName, username, phone }) {
  const cleanFullName = String(fullName ?? '').trim();
  if (cleanFullName.length < 2 || cleanFullName.length > 100) {
    throw new AppError(
      400,
      'Full name must be between 2 and 100 characters.',
      'INVALID_FULL_NAME',
    );
  }

  const cleanUsername = normalizeUsername(username);
  if (!/^[a-z0-9_.-]{3,32}$/.test(cleanUsername)) {
    throw new AppError(
      400,
      'Username must be 3–32 characters using letters, numbers, dots, underscores, or hyphens.',
      'INVALID_USERNAME',
    );
  }

  const cleanPhone = String(phone ?? '').trim().slice(0, 30);
  const db = getDb();

  const conflict = db
    .prepare(`SELECT id FROM users WHERE LOWER(username) = LOWER(?) AND id != ? LIMIT 1`)
    .get(cleanUsername, userId);

  if (conflict) {
    throw new AppError(409, 'This username is already taken.', 'USERNAME_EXISTS');
  }

  const nowIso = new Date().toISOString();
  const result = db
    .prepare(
      `UPDATE users
       SET full_name = ?, username = ?, phone = ?, updated_at = ?
       WHERE id = ?`,
    )
    .run(cleanFullName, cleanUsername, cleanPhone, nowIso, userId);

  if (result.changes === 0) {
    throw new AppError(404, 'Account not found.', 'USER_NOT_FOUND');
  }

  return getUserById(userId);
}

export function saveUserAvatar(userId, avatarDataUrl) {
  const db = getDb();
  const nowIso = new Date().toISOString();

  db.prepare(
    `INSERT INTO user_profiles (user_id, avatar_url, role_title, bio, workspace_preferences_json, updated_at)
     VALUES (?, ?, '', '', '{}', ?)
     ON CONFLICT(user_id) DO UPDATE SET avatar_url = excluded.avatar_url, updated_at = excluded.updated_at`,
  ).run(userId, avatarDataUrl, nowIso);

  return avatarDataUrl;
}

export function getNotificationPreferences(userId) {
  const db = getDb();
  const row = db
    .prepare(`SELECT * FROM notification_preferences WHERE user_id = ? LIMIT 1`)
    .get(userId);

  if (!row) {
    return {
      emailNotifications: true,
      accountNotifications: true,
      briefNotifications: true,
      securityNotifications: true,
    };
  }

  return {
    emailNotifications: Boolean(row.email_product_updates),
    accountNotifications: Boolean(row.in_app_notifications),
    briefNotifications: Boolean(row.email_analysis_ready),
    securityNotifications: Boolean(row.email_security_alerts),
  };
}

export function saveNotificationPreferences(userId, prefs = {}) {
  const emailNotifications = Boolean(prefs.emailNotifications);
  const accountNotifications = Boolean(prefs.accountNotifications);
  const briefNotifications = Boolean(prefs.briefNotifications);
  const securityNotifications = Boolean(prefs.securityNotifications);
  const db = getDb();
  const nowIso = new Date().toISOString();

  db.prepare(
    `INSERT INTO notification_preferences (
       user_id, email_analysis_ready, email_security_alerts, email_product_updates, in_app_notifications, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       email_analysis_ready = excluded.email_analysis_ready,
       email_security_alerts = excluded.email_security_alerts,
       email_product_updates = excluded.email_product_updates,
       in_app_notifications = excluded.in_app_notifications,
       updated_at = excluded.updated_at`,
  ).run(
    userId,
    briefNotifications ? 1 : 0,
    securityNotifications ? 1 : 0,
    emailNotifications ? 1 : 0,
    accountNotifications ? 1 : 0,
    nowIso,
  );

  return {
    emailNotifications,
    accountNotifications,
    briefNotifications,
    securityNotifications,
  };
}

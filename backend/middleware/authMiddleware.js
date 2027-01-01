import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { getDb } from '../database.js';
import { AppError } from '../utils/appError.js';

function extractToken(req) {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return { token, source: 'bearer' };
  }

  const cookieToken = req.cookies?.[config.authCookieName];
  if (typeof cookieToken === 'string' && cookieToken.trim()) {
    return { token: cookieToken.trim(), source: 'cookie' };
  }

  return { token: null, source: null };
}

function isOriginAllowed(origin, req) {
  if (!origin) return true;
  const normalizedOrigin = origin.replace(/\/+$/, '');
  if (config.allowedOrigins.includes(normalizedOrigin)) {
    return true;
  }

  try {
    const originUrl = new URL(normalizedOrigin);
    const forwardedHost = req.headers['x-forwarded-host'];
    const host = (Array.isArray(forwardedHost) ? forwardedHost[0] : forwardedHost) || req.headers.host;
    if (host && originUrl.host === host) {
      return true;
    }
  } catch {
    return false;
  }

  return false;
}

export function requireSameOriginForCookies(req, _res, next) {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return next();
  }

  const { source } = extractToken(req);
  if (source !== 'cookie') {
    return next();
  }

  const origin = req.headers.origin;
  if (origin && !isOriginAllowed(origin, req)) {
    return next(
      new AppError(403, 'Cross-origin state-changing request denied.', 'ORIGIN_FORBIDDEN'),
    );
  }

  return next();
}

export function requireAuth(req, _res, next) {
  const { token, source } = extractToken(req);
  if (!token) {
    return next(new AppError(401, 'Authentication required.', 'UNAUTHORIZED'));
  }

  if (source === 'cookie' && !['GET', 'HEAD', 'OPTIONS'].includes(req.method.toUpperCase())) {
    const origin = req.headers.origin;
    if (origin && !isOriginAllowed(origin, req)) {
      return next(
        new AppError(403, 'Cross-origin state-changing request denied.', 'ORIGIN_FORBIDDEN'),
      );
    }
  }

  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    return next(new AppError(401, 'Invalid or expired session.', 'SESSION_INVALID'));
  }

  if (!payload || typeof payload !== 'object' || !payload.sub || !payload.sid || !payload.jti) {
    return next(new AppError(401, 'Invalid session payload.', 'SESSION_INVALID'));
  }

  const db = getDb();
  const nowIso = new Date().toISOString();

  const row = db
    .prepare(
      `SELECT
         s.id AS session_id,
         s.user_id AS session_user_id,
         s.expires_at AS session_expires_at,
         s.revoked_at AS session_revoked_at,
         u.id,
         u.full_name,
         u.username,
         u.email,
         u.phone,
         u.email_verified,
         u.created_at,
         p.avatar_url
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       LEFT JOIN user_profiles p ON p.user_id = u.id
       WHERE s.id = ? AND s.token_jti = ? AND s.user_id = ?
       LIMIT 1`,
    )
    .get(payload.sid, payload.jti, payload.sub);

  if (!row || row.session_revoked_at || row.session_expires_at <= nowIso) {
    return next(new AppError(401, 'Session is no longer active.', 'SESSION_REVOKED'));
  }

  db.prepare(`UPDATE sessions SET last_seen_at = ? WHERE id = ?`).run(nowIso, row.session_id);

  req.session = {
    id: row.session_id,
    expiresAt: row.session_expires_at,
  };
  req.user = {
    id: row.id,
    fullName: row.full_name,
    username: row.username,
    email: row.email,
    phone: row.phone,
    avatarUrl: row.avatar_url ?? null,
    emailVerified: Boolean(row.email_verified),
    createdAt: row.created_at,
  };

  return next();
}

export function buildAuthCookieOptions(req, maxAgeMs) {
  const forwardedProto = req.headers['x-forwarded-proto'];
  const proto = Array.isArray(forwardedProto) ? forwardedProto[0] : forwardedProto;
  const isHttps = config.isProduction || req.secure || proto === 'https';

  const options = {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    path: '/',
    maxAge: maxAgeMs,
  };

  if (isHttps) {
    options.partitioned = true;
  }

  return options;
}

export function buildClearAuthCookieOptions(req) {
  const options = buildAuthCookieOptions(req, 0);
  delete options.maxAge;
  return options;
}

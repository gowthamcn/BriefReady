import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { config } from '../config.js';
import {
  buildAuthCookieOptions,
  buildClearAuthCookieOptions,
  requireAuth,
  requireSameOriginForCookies,
} from '../middleware/authMiddleware.js';
import {
  changeUserPassword,
  completePasswordReset,
  deleteUserAccount,
  listActiveSessions,
  loginUser,
  logoutAllSessions,
  logoutSession,
  registerUser,
  requestPasswordReset,
  verifyResetOtp,
} from '../services/authService.js';

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many authentication requests. Please try again later.' },
});

const recoveryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many password recovery attempts. Please try again later.' },
});

router.post('/register', authLimiter, async (req, res, next) => {
  try {
    const result = await registerUser({
      fullName: req.body?.fullName,
      username: req.body?.username,
      phone: req.body?.phone,
      email: req.body?.email,
      password: req.body?.password,
      verificationToken: req.body?.verificationToken,
    });

    return res.status(201).json({
      email: result.email,
      message: 'Account created successfully. Please log in.',
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/login', authLimiter, async (req, res, next) => {
  try {
    const result = await loginUser({
      identifier: req.body?.identifier,
      password: req.body?.password,
      rememberMe: req.body?.rememberMe,
      userAgent: req.headers['user-agent'] || '',
      ipAddress: req.ip || req.socket?.remoteAddress || '',
    });

    res.cookie(
      config.authCookieName,
      result.token,
      buildAuthCookieOptions(req, result.maxAgeMs),
    );

    return res.status(200).json({
      user: result.user,
      message: 'Signed in successfully.',
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/session', requireAuth, (req, res) => {
  return res.status(200).json({
    user: req.user,
    message: 'Session active.',
  });
});

router.post('/logout', requireSameOriginForCookies, requireAuth, (req, res) => {
  logoutSession(req.session.id);
  res.clearCookie(config.authCookieName, buildClearAuthCookieOptions(req));
  return res.status(200).json({ message: 'Signed out.' });
});

router.post('/logout-all', requireSameOriginForCookies, requireAuth, (req, res) => {
  const { revokedCount } = logoutAllSessions(req.user.id);
  res.clearCookie(config.authCookieName, buildClearAuthCookieOptions(req));
  return res.status(200).json({
    revokedCount,
    message: 'Signed out from all devices.',
  });
});

router.get('/sessions', requireAuth, (req, res) => {
  const sessions = listActiveSessions(req.user.id, req.session.id);
  return res.status(200).json({ sessions });
});

router.post('/change-password', requireSameOriginForCookies, requireAuth, async (req, res, next) => {
  try {
    await changeUserPassword({
      userId: req.user.id,
      currentPassword: req.body?.currentPassword,
      newPassword: req.body?.newPassword,
      currentSessionId: req.session.id,
    });
    return res.status(200).json({ message: 'Password updated successfully.' });
  } catch (err) {
    return next(err);
  }
});

router.delete('/account', requireSameOriginForCookies, requireAuth, async (req, res, next) => {
  try {
    await deleteUserAccount({
      userId: req.user.id,
      password: req.body?.password,
    });
    res.clearCookie(config.authCookieName, buildClearAuthCookieOptions(req));
    return res.status(200).json({ message: 'Account deleted.' });
  } catch (err) {
    return next(err);
  }
});

router.post('/forgot-password', recoveryLimiter, async (req, res, next) => {
  try {
    const result = await requestPasswordReset(req.body?.email);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
});

router.post('/verify-reset-otp', recoveryLimiter, (req, res, next) => {
  try {
    const { resetToken } = verifyResetOtp(req.body?.email, req.body?.otp);
    return res.status(200).json({
      resetToken,
      message: 'Reset code verified. Choose your new password.',
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/reset-password', recoveryLimiter, async (req, res, next) => {
  try {
    await completePasswordReset({
      resetToken: req.body?.resetToken,
      newPassword: req.body?.newPassword,
    });
    return res.status(200).json({
      message: 'Password updated successfully. Please log in.',
    });
  } catch (err) {
    return next(err);
  }
});

export default router;

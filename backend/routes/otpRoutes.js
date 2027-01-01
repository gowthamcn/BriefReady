import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { config } from '../config.js';
import {
  deleteRegistrationOtpRecord,
  isValidEmail,
  issueRegistrationOtp,
  normalizeEmail,
  verifyRegistrationOtp,
} from '../otp.js';
import { sendRegistrationOtpEmail } from '../services/emailService.js';
import { AppError } from '../utils/appError.js';

const router = express.Router();

const otpSendLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many verification code requests. Please try again later.' },
});

const otpVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many verification attempts. Please try again later.' },
});

router.post('/send', otpSendLimiter, async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const purpose = req.body?.purpose === 'registration' || !req.body?.purpose
      ? 'registration'
      : String(req.body.purpose).trim();

    if (!isValidEmail(email)) {
      throw new AppError(400, 'Please enter a valid email address.', 'INVALID_EMAIL');
    }

    if (purpose !== 'registration') {
      throw new AppError(400, 'Unsupported verification purpose.', 'INVALID_PURPOSE');
    }

    if (!config.isSmtpConfigured()) {
      throw new AppError(
        503,
        'Email verification is temporarily unavailable. No verification code was sent—please try again later.',
        'SMTP_NOT_CONFIGURED',
      );
    }

    const { recordId, otp, cooldownSeconds, expiresInMinutes } = issueRegistrationOtp(
      email,
      purpose,
    );

    try {
      await sendRegistrationOtpEmail(email, otp);
    } catch (err) {
      deleteRegistrationOtpRecord(recordId);
      throw err;
    }

    return res.status(200).json({
      cooldownSeconds,
      expiresInMinutes,
      message: 'Verification code sent to your email address.',
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/verify', otpVerifyLimiter, (req, res, next) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const otp = req.body?.otp;
    const purpose = req.body?.purpose === 'registration' || !req.body?.purpose
      ? 'registration'
      : String(req.body.purpose).trim();

    if (purpose !== 'registration') {
      throw new AppError(400, 'Unsupported verification purpose.', 'INVALID_PURPOSE');
    }

    const { verificationToken } = verifyRegistrationOtp(email, otp, purpose);
    return res.status(200).json({
      verificationToken,
      message: 'Email verified successfully.',
    });
  } catch (err) {
    return next(err);
  }
});

export default router;

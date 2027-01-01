import { ApiResponse } from '../types/auth';
import {
  apiRequest,
  isBackendConfigured,
  OTP_EXPIRY_MINUTES,
  RESEND_COOLDOWN_SECONDS,
} from './apiConfig';

export interface SendOtpResponse {
  cooldownSeconds: number;
  expiresInMinutes: number;
}

export interface VerifyOtpData {
  verificationToken: string;
}

/**
 * Email OTP integration boundary.
 * All OTP generation, hashing, expiration, resend cooldown, rate limiting,
 * attempt lockouts, SMTP delivery, and verification MUST happen on the backend.
 *
 * Backend configuration contract (server-side environment variables only):
 * - Sender address: process.env.SMTP_SENDER_EMAIL
 *   (temporarily cngowthamkumar@gmail.com; swap to briefready@gmail.com later
 *   via environment variable with zero frontend changes)
 * - Subject: "Your BriefReady Email Verification Code"
 * - Body:
 *   "Hello,
 *
 *   Thank you for registering with BriefReady.
 *
 *   Your email verification code is: [OTP]
 *
 *   Please enter this code on the BriefReady registration page to verify your email address.
 *
 *   This code is valid for a limited period. Do not share it with anyone.
 *
 *   Regards,
 *   BriefReady Team"
 *
 * Zero OTP values, sender credentials, or SMTP passwords exist in frontend code.
 */
export async function sendRegistrationOtp(
  email: string,
): Promise<ApiResponse<SendOtpResponse>> {
  const normalizedEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return {
      status: 'error',
      message: 'Please enter a valid email address before requesting a code.',
    };
  }

  if (!isBackendConfigured()) {
    return {
      status: 'not_configured',
      message:
        'Email verification is temporarily unavailable. No verification code was sent—please try again later.',
    };
  }

  try {
    const res = await apiRequest<SendOtpResponse>('/api/otp/send', {
      method: 'POST',
      body: JSON.stringify({
        email: normalizedEmail,
        purpose: 'registration',
      }),
    });

    if (!res.ok) {
      return {
        status: 'error',
        message:
          res.message ??
          `Unable to send the verification code (server returned HTTP ${res.status}).`,
      };
    }

    return {
      status: 'ok',
      message: res.message ?? 'Verification code sent to your email address.',
      data: res.data ?? {
        cooldownSeconds: RESEND_COOLDOWN_SECONDS,
        expiresInMinutes: OTP_EXPIRY_MINUTES,
      },
    };
  } catch {
    return {
      status: 'error',
      message:
        'Could not reach the email verification service. Please check your connection and try again.',
    };
  }
}

export async function verifyRegistrationOtp(
  email: string,
  otp: string,
): Promise<ApiResponse<VerifyOtpData>> {
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedOtp = otp.trim();

  if (!/^\d{6}$/.test(normalizedOtp)) {
    return {
      status: 'error',
      message: 'Please enter a valid 6-digit numeric verification code.',
    };
  }

  if (!isBackendConfigured()) {
    return {
      status: 'not_configured',
      message:
        'Email verification is temporarily unavailable, so your code could not be verified right now. Please try again later.',
    };
  }

  try {
    const res = await apiRequest<VerifyOtpData>('/api/otp/verify', {
      method: 'POST',
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
        purpose: 'registration',
      }),
    });

    if (!res.ok || !res.data?.verificationToken) {
      return {
        status: 'error',
        message: res.message ?? 'Invalid or expired verification code.',
      };
    }

    return {
      status: 'ok',
      message: res.message ?? 'Email verified successfully.',
      data: res.data,
    };
  } catch {
    return {
      status: 'error',
      message: 'Unable to reach the email verification service.',
    };
  }
}

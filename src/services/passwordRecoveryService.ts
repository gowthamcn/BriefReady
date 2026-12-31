import { ApiResponse } from '../types/auth';
import { apiRequest, isBackendConfigured, RESEND_COOLDOWN_SECONDS } from './apiConfig';

export async function requestPasswordResetOtp(
  email: string,
): Promise<ApiResponse<{ cooldownSeconds: number }>> {
  if (!isBackendConfigured()) {
    return {
      status: 'not_configured',
      message:
        'Password recovery is currently unavailable, so no reset code was sent. Please try again later.',
      data: { cooldownSeconds: RESEND_COOLDOWN_SECONDS },
    };
  }

  try {
    const res = await apiRequest<{ cooldownSeconds: number }>(
      '/api/auth/forgot-password',
      {
        method: 'POST',
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      },
    );

    if (!res.ok) {
      return {
        status: 'error',
        message: res.message ?? 'Could not request a password reset right now.',
      };
    }

    return {
      status: 'ok',
      message:
        res.message ??
        'If an account exists for that email, a reset verification code has been sent.',
      data: res.data ?? { cooldownSeconds: RESEND_COOLDOWN_SECONDS },
    };
  } catch {
    return {
      status: 'error',
      message: 'Unable to reach the password recovery service.',
    };
  }
}

export async function verifyPasswordResetOtp(
  email: string,
  otp: string,
): Promise<ApiResponse<{ resetToken: string }>> {
  if (!isBackendConfigured()) {
    return {
      status: 'not_configured',
      message:
        'Reset code verification is currently unavailable. Please try again later.',
    };
  }

  try {
    const res = await apiRequest<{ resetToken: string }>(
      '/api/auth/verify-reset-otp',
      {
        method: 'POST',
        body: JSON.stringify({ email: email.trim().toLowerCase(), otp: otp.trim() }),
      },
    );

    if (!res.ok || !res.data?.resetToken) {
      return {
        status: 'error',
        message: res.message ?? 'Invalid or expired reset code.',
      };
    }

    return {
      status: 'ok',
      message: res.message ?? 'Reset code verified. Choose your new password.',
      data: res.data,
    };
  } catch {
    return {
      status: 'error',
      message: 'Unable to reach the password recovery service.',
    };
  }
}

export async function completePasswordReset(
  resetToken: string,
  newPassword: string,
): Promise<ApiResponse> {
  if (!isBackendConfigured()) {
    return {
      status: 'not_configured',
      message:
        'Password reset is currently unavailable. Please try again later.',
    };
  }

  try {
    const res = await apiRequest('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ resetToken, newPassword }),
    });

    if (!res.ok) {
      return {
        status: 'error',
        message: res.message ?? 'Could not update your password. Please try again.',
      };
    }

    return {
      status: 'ok',
      message: res.message ?? 'Password updated successfully. Please log in.',
    };
  } catch {
    return {
      status: 'error',
      message: 'Unable to reach the password recovery service.',
    };
  }
}

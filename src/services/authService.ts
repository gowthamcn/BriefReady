import { ApiResponse, SessionInfo, UserProfile } from '../types/auth';
import { apiRequest, isBackendConfigured } from './apiConfig';

export interface LoginPayload {
  identifier: string; // username or email
  password: string;
  rememberMe?: boolean;
}

export interface RegisterAccountPayload {
  fullName: string;
  username: string;
  phone: string;
  email: string;
  password: string;
  verificationToken: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

/** Checks current authenticated session via secure backend cookie. */
export async function getCurrentSession(): Promise<ApiResponse<UserProfile>> {
  if (!isBackendConfigured()) {
    return {
      status: 'not_configured',
      message: 'Please sign in to continue.',
    };
  }

  try {
    const res = await apiRequest<{ user: UserProfile }>('/api/auth/session', {
      method: 'GET',
    });

    if (res.status === 401) {
      return { status: 'unauthorized', message: 'No active session.' };
    }

    if (!res.ok || !res.data?.user) {
      return {
        status: 'error',
        message: res.message ?? 'Unable to verify session.',
      };
    }

    return { status: 'ok', message: 'Session active.', data: res.data.user };
  } catch {
    return {
      status: 'error',
      message: 'Unable to reach the authentication server.',
    };
  }
}

export async function loginWithPassword(
  payload: LoginPayload,
): Promise<ApiResponse<UserProfile>> {
  if (!isBackendConfigured()) {
    return {
      status: 'not_configured',
      message:
        'Sign in is currently unavailable. Please try again later.',
    };
  }

  try {
    const res = await apiRequest<{ user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        identifier: payload.identifier.trim(),
        password: payload.password,
        rememberMe: Boolean(payload.rememberMe),
      }),
    });

    if (!res.ok || !res.data?.user) {
      return {
        status: res.status === 401 ? 'unauthorized' : 'error',
        message: res.message ?? 'Invalid username/email or password.',
      };
    }

    return { status: 'ok', message: res.message ?? 'Signed in successfully.', data: res.data.user };
  } catch {
    return {
      status: 'error',
      message: 'Unable to reach the authentication server. Please try again.',
    };
  }
}

export async function registerAccount(
  payload: RegisterAccountPayload,
): Promise<ApiResponse<{ email: string }>> {
  if (!isBackendConfigured()) {
    return {
      status: 'not_configured',
      message:
        'Account registration is currently unavailable. Please try again later.',
    };
  }

  try {
    const res = await apiRequest<{ email: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        fullName: payload.fullName.trim(),
        username: payload.username.trim().toLowerCase(),
        phone: payload.phone.trim(),
        email: payload.email.trim().toLowerCase(),
        password: payload.password,
        verificationToken: payload.verificationToken,
      }),
    });

    if (!res.ok) {
      return {
        status: 'error',
        message: res.message ?? 'Could not complete registration. Please review your details.',
      };
    }

    return {
      status: 'ok',
      message: res.message ?? 'Account created successfully. Please log in.',
      data: res.data ?? { email: payload.email.trim().toLowerCase() },
    };
  } catch {
    return {
      status: 'error',
      message: 'Unable to reach the registration server. Please try again.',
    };
  }
}

export async function logoutSession(): Promise<ApiResponse> {
  if (!isBackendConfigured()) {
    return { status: 'ok', message: 'Signed out locally.' };
  }

  try {
    const res = await apiRequest('/api/auth/logout', { method: 'POST' });
    return res.ok
      ? { status: 'ok', message: 'Signed out.' }
      : { status: 'error', message: res.message ?? 'Could not complete logout.' };
  } catch {
    return { status: 'error', message: 'Unable to reach authentication server.' };
  }
}

export async function changePassword(
  payload: ChangePasswordPayload,
): Promise<ApiResponse> {
  if (!isBackendConfigured()) {
    return {
      status: 'not_configured',
      message: 'Password updates are currently unavailable. Please try again later.',
    };
  }

  try {
    const res = await apiRequest('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.ok
      ? { status: 'ok', message: res.message ?? 'Password updated successfully.' }
      : { status: 'error', message: res.message ?? 'Could not update password.' };
  } catch {
    return { status: 'error', message: 'Unable to reach authentication server.' };
  }
}

export async function listActiveSessions(): Promise<ApiResponse<SessionInfo[]>> {
  if (!isBackendConfigured()) {
    return {
      status: 'not_configured',
      message: 'Session information is currently unavailable.',
      data: [],
    };
  }

  try {
    const res = await apiRequest<{ sessions: SessionInfo[] }>('/api/auth/sessions', {
      method: 'GET',
    });
    if (!res.ok) {
      return {
        status: res.status === 401 ? 'unauthorized' : 'error',
        message: res.message ?? 'Could not load sessions.',
        data: [],
      };
    }
    return { status: 'ok', message: 'Sessions loaded.', data: res.data?.sessions ?? [] };
  } catch {
    return { status: 'error', message: 'Unable to reach authentication server.', data: [] };
  }
}

export async function logoutAllSessions(): Promise<ApiResponse> {
  if (!isBackendConfigured()) {
    return {
      status: 'not_configured',
      message: 'Unable to sign out other devices right now. Please try again later.',
    };
  }

  try {
    const res = await apiRequest('/api/auth/logout-all', { method: 'POST' });
    return res.ok
      ? { status: 'ok', message: res.message ?? 'Signed out from all devices.' }
      : { status: 'error', message: res.message ?? 'Could not sign out from all sessions.' };
  } catch {
    return { status: 'error', message: 'Unable to reach authentication server.' };
  }
}

export async function deleteAccount(confirmPassword: string): Promise<ApiResponse> {
  if (!isBackendConfigured()) {
    return {
      status: 'not_configured',
      message: 'Account deletion is currently unavailable. Please try again later.',
    };
  }

  try {
    const res = await apiRequest('/api/auth/account', {
      method: 'DELETE',
      body: JSON.stringify({ password: confirmPassword }),
    });
    return res.ok
      ? { status: 'ok', message: res.message ?? 'Account deleted.' }
      : { status: 'error', message: res.message ?? 'Could not delete account.' };
  } catch {
    return { status: 'error', message: 'Unable to reach authentication server.' };
  }
}

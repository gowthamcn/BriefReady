import { ApiResponse, NotificationPreferences, UserProfile } from '../types/auth';
import { API_BASE_URL, apiRequest, isBackendConfigured } from './apiConfig';

export interface UpdateProfilePayload {
  fullName: string;
  username: string;
  phone: string;
}

export async function updateUserProfile(
  payload: UpdateProfilePayload,
): Promise<ApiResponse<UserProfile>> {
  if (!isBackendConfigured()) {
    return {
      status: 'not_configured',
      message: 'Saving profile changes is currently unavailable. Please try again later.',
    };
  }

  try {
    const res = await apiRequest<{ user: UserProfile }>('/api/profile', {
      method: 'PATCH',
      body: JSON.stringify({
        fullName: payload.fullName.trim(),
        username: payload.username.trim().toLowerCase(),
        phone: payload.phone.trim(),
      }),
    });

    if (!res.ok || !res.data?.user) {
      return {
        status: res.status === 401 ? 'unauthorized' : 'error',
        message: res.message ?? 'Could not update profile.',
      };
    }

    return {
      status: 'ok',
      message: res.message ?? 'Profile updated successfully.',
      data: res.data.user,
    };
  } catch {
    return { status: 'error', message: 'Unable to reach profile service.' };
  }
}

export async function uploadProfilePhoto(
  file: File,
): Promise<ApiResponse<{ avatarUrl: string }>> {
  if (!isBackendConfigured()) {
    return {
      status: 'not_configured',
      message: 'Profile photo uploads are currently unavailable. Please try again later.',
    };
  }

  try {
    const formData = new FormData();
    formData.append('avatar', file);
    const response = await fetch(`${API_BASE_URL}/api/profile/avatar`, {
      method: 'POST',
      credentials: 'include',
      body: formData,
    });
    const data = (await response.json().catch(() => null)) as
      | { avatarUrl?: string; message?: string }
      | null;

    if (!response.ok || !data?.avatarUrl) {
      return {
        status: response.status === 401 ? 'unauthorized' : 'error',
        message: data?.message ?? 'Could not upload profile photo.',
      };
    }

    return {
      status: 'ok',
      message: 'Profile photo updated.',
      data: { avatarUrl: data.avatarUrl },
    };
  } catch {
    return { status: 'error', message: 'Unable to reach profile upload service.' };
  }
}

export async function getNotificationPreferences(): Promise<
  ApiResponse<NotificationPreferences>
> {
  if (!isBackendConfigured()) {
    return {
      status: 'not_configured',
      message: 'Notification preferences are currently unavailable.',
    };
  }

  try {
    const res = await apiRequest<{ preferences: NotificationPreferences }>(
      '/api/profile/notifications',
      { method: 'GET' },
    );

    if (!res.ok || !res.data?.preferences) {
      return {
        status: res.status === 401 ? 'unauthorized' : 'error',
        message: res.message ?? 'Could not load notification preferences.',
      };
    }

    return {
      status: 'ok',
      message: 'Loaded notification preferences.',
      data: res.data.preferences,
    };
  } catch {
    return { status: 'error', message: 'Unable to reach notification service.' };
  }
}

export async function updateNotificationPreferences(
  prefs: NotificationPreferences,
): Promise<ApiResponse<NotificationPreferences>> {
  if (!isBackendConfigured()) {
    return {
      status: 'not_configured',
      message: 'Saving notification preferences is currently unavailable. Please try again later.',
    };
  }

  try {
    const res = await apiRequest<{ preferences: NotificationPreferences }>(
      '/api/profile/notifications',
      {
        method: 'PUT',
        body: JSON.stringify(prefs),
      },
    );

    if (!res.ok) {
      return {
        status: res.status === 401 ? 'unauthorized' : 'error',
        message: res.message ?? 'Could not save notification preferences.',
      };
    }

    return {
      status: 'ok',
      message: 'Notification preferences saved.',
      data: res.data?.preferences ?? prefs,
    };
  } catch {
    return { status: 'error', message: 'Unable to reach notification service.' };
  }
}

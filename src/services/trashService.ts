import { ApiResponse } from '../types/auth';
import { SavedBriefRecord } from '../types/brief';
import { apiRequest, isBackendConfigured } from './apiConfig';

/**
 * Trash Management API boundary.
 * Supports viewing soft-deleted briefs, restoring them to My Briefs,
 * permanently deleting an individual brief, and emptying Trash.
 */
export async function listTrashBriefs(): Promise<ApiResponse<SavedBriefRecord[]>> {
  if (!isBackendConfigured()) {
    return {
      status: 'not_configured',
      message: 'Trash is currently unavailable.',
      data: [],
    };
  }

  try {
    const res = await apiRequest<{ briefs: SavedBriefRecord[] }>('/api/trash', {
      method: 'GET',
    });
    if (!res.ok) {
      return {
        status: res.status === 401 ? 'unauthorized' : 'error',
        message: res.message ?? 'Could not load Trash.',
        data: [],
      };
    }
    return { status: 'ok', message: 'Trash loaded.', data: res.data?.briefs ?? [] };
  } catch {
    return { status: 'error', message: 'Unable to reach Trash service.', data: [] };
  }
}

export async function restoreBriefFromTrash(
  briefId: string,
): Promise<ApiResponse<SavedBriefRecord>> {
  if (!isBackendConfigured()) {
    return {
      status: 'not_configured',
      message: 'Restoring briefs is currently unavailable. Please try again later.',
    };
  }

  try {
    const res = await apiRequest<{ brief: SavedBriefRecord }>(
      `/api/trash/${encodeURIComponent(briefId)}/restore`,
      { method: 'POST' },
    );
    if (!res.ok || !res.data?.brief) {
      return {
        status: res.status === 401 ? 'unauthorized' : 'error',
        message: res.message ?? 'Could not restore brief.',
      };
    }
    return { status: 'ok', message: 'Brief restored to My Briefs.', data: res.data.brief };
  } catch {
    return { status: 'error', message: 'Unable to reach Trash service.' };
  }
}

export async function permanentlyDeleteBrief(briefId: string): Promise<ApiResponse> {
  if (!isBackendConfigured()) {
    return {
      status: 'not_configured',
      message: 'Deleting briefs permanently is currently unavailable. Please try again later.',
    };
  }

  try {
    const res = await apiRequest(`/api/trash/${encodeURIComponent(briefId)}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      return {
        status: res.status === 401 ? 'unauthorized' : 'error',
        message: res.message ?? 'Could not permanently delete brief.',
      };
    }
    return { status: 'ok', message: 'Brief permanently deleted.' };
  } catch {
    return { status: 'error', message: 'Unable to reach Trash service.' };
  }
}

export async function emptyTrash(): Promise<ApiResponse> {
  if (!isBackendConfigured()) {
    return {
      status: 'not_configured',
      message: 'Emptying Trash is currently unavailable. Please try again later.',
    };
  }

  try {
    const res = await apiRequest('/api/trash', { method: 'DELETE' });
    if (!res.ok) {
      return {
        status: res.status === 401 ? 'unauthorized' : 'error',
        message: res.message ?? 'Could not empty Trash.',
      };
    }
    return { status: 'ok', message: 'Trash emptied.' };
  } catch {
    return { status: 'error', message: 'Unable to reach Trash service.' };
  }
}

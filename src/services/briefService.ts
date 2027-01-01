import { ApiResponse } from '../types/auth';
import {
  BriefStatus,
  ClientClarificationResponse,
  DeliverableChecklistItem,
  FinalisedBriefData,
  ProjectBriefSections,
  SavedBriefRecord,
} from '../types/brief';
import { apiRequest, isBackendConfigured } from './apiConfig';

/**
 * Brief Management API boundary.
 * Never returns fabricated user records. Only authenticated user briefs from
 * the backend populate My Briefs.
 */
export async function listUserBriefs(): Promise<ApiResponse<SavedBriefRecord[]>> {
  if (!isBackendConfigured()) {
    return {
      status: 'not_configured',
      message: 'Your saved briefs are currently unavailable.',
      data: [],
    };
  }

  try {
    const res = await apiRequest<{ briefs: SavedBriefRecord[] }>('/api/briefs', {
      method: 'GET',
    });

    if (!res.ok) {
      return {
        status: res.status === 401 ? 'unauthorized' : 'error',
        message: res.message ?? 'Could not load project briefs.',
        data: [],
      };
    }

    return {
      status: 'ok',
      message: 'Briefs loaded.',
      data: res.data?.briefs ?? [],
    };
  } catch {
    return { status: 'error', message: 'Unable to reach briefs service.', data: [] };
  }
}

export async function getUserBrief(briefId: string): Promise<ApiResponse<SavedBriefRecord>> {
  if (!isBackendConfigured()) {
    return {
      status: 'not_configured',
      message: 'Loading brief details is currently unavailable.',
    };
  }

  try {
    const res = await apiRequest<{ brief: SavedBriefRecord }>(
      `/api/briefs/${encodeURIComponent(briefId)}`,
      { method: 'GET' },
    );
    if (!res.ok || !res.data?.brief) {
      return {
        status: res.status === 401 ? 'unauthorized' : 'error',
        message: res.message ?? 'Could not load project brief.',
      };
    }
    return { status: 'ok', message: 'Brief loaded.', data: res.data.brief };
  } catch {
    return { status: 'error', message: 'Unable to reach briefs service.' };
  }
}

export async function updateUserBrief(
  briefId: string,
  payload: {
    title?: string;
    status?: BriefStatus;
    edited_brief?: ProjectBriefSections;
    checklist?: DeliverableChecklistItem[];
    clarification_responses?: ClientClarificationResponse[];
  },
): Promise<ApiResponse<SavedBriefRecord>> {
  if (!isBackendConfigured()) {
    return {
      status: 'not_configured',
      message: 'Saving brief edits is currently unavailable. Please try again later.',
    };
  }

  try {
    const res = await apiRequest<{ brief: SavedBriefRecord }>(
      `/api/briefs/${encodeURIComponent(briefId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
    );

    if (!res.ok || !res.data?.brief) {
      return {
        status: res.status === 401 ? 'unauthorized' : 'error',
        message: res.message ?? 'Could not save brief changes.',
      };
    }

    return { status: 'ok', message: 'Brief saved.', data: res.data.brief };
  } catch {
    return { status: 'error', message: 'Unable to reach briefs service.' };
  }
}

export async function saveBriefRevision(
  briefId: string,
  payload: {
    label?: string;
    edited_brief: ProjectBriefSections;
    checklist: DeliverableChecklistItem[];
    clarification_responses: ClientClarificationResponse[];
  },
): Promise<ApiResponse<SavedBriefRecord>> {
  if (!isBackendConfigured()) {
    return {
      status: 'not_configured',
      message: 'Saving brief revisions is currently unavailable.',
    };
  }

  try {
    const res = await apiRequest<{ brief: SavedBriefRecord }>(
      `/api/briefs/${encodeURIComponent(briefId)}/versions`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
    if (!res.ok || !res.data?.brief) {
      return {
        status: res.status === 401 ? 'unauthorized' : 'error',
        message: res.message ?? 'Could not save revision.',
      };
    }
    return {
      status: 'ok',
      message: res.message ?? 'Revision saved.',
      data: res.data.brief,
    };
  } catch {
    return { status: 'error', message: 'Unable to reach briefs service.' };
  }
}

export async function finaliseUserBrief(
  briefId: string,
  payload: {
    edited_brief: ProjectBriefSections;
    checklist: DeliverableChecklistItem[];
    clarification_responses: ClientClarificationResponse[];
    finalised_brief: Omit<FinalisedBriefData, 'finalised_at' | 'version_number' | 'unresolved_count_at_finalisation'>;
  },
): Promise<ApiResponse<SavedBriefRecord>> {
  if (!isBackendConfigured()) {
    return {
      status: 'not_configured',
      message: 'Finalising briefs is currently unavailable.',
    };
  }

  try {
    const res = await apiRequest<{ brief: SavedBriefRecord }>(
      `/api/briefs/${encodeURIComponent(briefId)}/finalise`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
    if (!res.ok || !res.data?.brief) {
      return {
        status: res.status === 401 ? 'unauthorized' : 'error',
        message: res.message ?? 'Could not finalise project brief.',
      };
    }
    return {
      status: 'ok',
      message: res.message ?? 'Project brief finalised.',
      data: res.data.brief,
    };
  } catch {
    return { status: 'error', message: 'Unable to reach briefs service.' };
  }
}

/**
 * Soft-deletes a brief by moving it to Trash (records deletion status & timestamp).
 */
export async function softDeleteBrief(
  briefId: string,
): Promise<ApiResponse<{ deleted_at: string }>> {
  if (!isBackendConfigured()) {
    return {
      status: 'not_configured',
      message: 'Moving briefs to Trash is currently unavailable. Please try again later.',
    };
  }

  try {
    const res = await apiRequest<{ deleted_at: string }>(
      `/api/briefs/${encodeURIComponent(briefId)}`,
      { method: 'DELETE' },
    );

    if (!res.ok) {
      return {
        status: res.status === 401 ? 'unauthorized' : 'error',
        message: res.message ?? 'Could not move brief to Trash.',
      };
    }

    return {
      status: 'ok',
      message: 'Brief moved to Trash.',
      data: res.data ?? { deleted_at: new Date().toISOString() },
    };
  } catch {
    return { status: 'error', message: 'Unable to reach briefs service.' };
  }
}

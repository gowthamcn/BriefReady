import { ApiResponse } from '../types/auth';
import { AnalysisResult } from '../types/brief';
import { apiRequest, isBackendConfigured } from './apiConfig';

export const ANALYSIS_STAGES = [
  {
    id: 'send',
    label: 'Sending client request',
    detail: 'Submitting your client request for requirement analysis.',
  },
  {
    id: 'evidence',
    label: 'Linking evidence phrases',
    detail: 'Matching identified statements to exact phrases in the request.',
  },
  {
    id: 'classify',
    label: 'Classifying requirements',
    detail: 'Separating Confirmed, Unclear, and Missing items.',
  },
  {
    id: 'brief',
    label: 'Structuring brief draft',
    detail: 'Assembling clarification questions, brief sections, and checklist.',
  },
];

/**
 * Requirement Analysis API boundary.
 * Mock/sample demonstration analyses have been removed. Only real backend
 * analysis responses are returned; when unconfigured, an honest
 * `not_configured` status is returned.
 */
export async function analyzeProjectRequest(
  requestText: string,
): Promise<ApiResponse<AnalysisResult>> {
  const trimmed = requestText.trim();
  if (!trimmed) {
    return {
      status: 'error',
      message: 'Please enter a project request before running analysis.',
    };
  }

  if (!isBackendConfigured()) {
    return {
      status: 'not_configured',
      message:
        'Requirement analysis is currently unavailable. Please try again later.',
    };
  }

  try {
    const res = await apiRequest<{ analysis: AnalysisResult }>('/api/analyze', {
      method: 'POST',
      body: JSON.stringify({ requestText: trimmed }),
    });

    if (!res.ok || !res.data?.analysis) {
      return {
        status: res.status === 401 ? 'unauthorized' : 'error',
        message:
          res.message ??
          'Unable to complete requirement analysis right now. Please try again.',
      };
    }

    return {
      status: 'ok',
      message: 'Analysis completed.',
      data: res.data.analysis,
    };
  } catch {
    return {
      status: 'error',
      message: 'Unable to reach the analysis service. Please verify your connection.',
    };
  }
}

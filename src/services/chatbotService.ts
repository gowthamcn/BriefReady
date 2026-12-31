import { ApiResponse } from '../types/auth';
import { ChatMessage } from '../types/brief';
import { apiRequest, isBackendConfigured } from './apiConfig';

export interface SendChatMessagePayload {
  message: string;
  history: Pick<ChatMessage, 'role' | 'content'>[];
}

export interface SendChatMessageData {
  reply: string;
}

/**
 * BriefReady Assistant AI chatbot integration boundary.
 * The backend will invoke the Gemini API server-side (never expose GEMINI_API_KEY
 * in frontend code). Never returns fabricated or hardcoded AI answers.
 */
export async function sendChatMessage(
  payload: SendChatMessagePayload,
): Promise<ApiResponse<SendChatMessageData>> {
  const trimmed = payload.message.trim();
  if (!trimmed) {
    return { status: 'error', message: 'Please enter a message before sending.' };
  }

  if (!isBackendConfigured()) {
    return {
      status: 'not_configured',
      message:
        'BriefReady Assistant is currently unavailable. Please try again later or contact our support team for help.',
    };
  }

  try {
    const res = await apiRequest<SendChatMessageData>('/api/chat', {
      method: 'POST',
      body: JSON.stringify({
        message: trimmed,
        history: payload.history.slice(-16),
      }),
    });

    if (!res.ok || !res.data?.reply) {
      return {
        status: res.status === 401 ? 'unauthorized' : 'error',
        message:
          res.message ??
          'BriefReady Assistant could not generate a response right now. Please try again.',
      };
    }

    return {
      status: 'ok',
      message: 'Response received.',
      data: { reply: res.data.reply },
    };
  } catch {
    return {
      status: 'error',
      message: 'Unable to reach the AI assistant service. Please check your connection.',
    };
  }
}

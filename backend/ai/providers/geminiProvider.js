import { GoogleGenAI } from '@google/genai';
import { config } from '../../config.js';
import { AppError } from '../../utils/appError.js';

let cachedClient = null;

function getClient() {
  if (!config.isGeminiConfigured()) {
    throw new AppError(
      503,
      'Requirement analysis is temporarily unavailable because the AI service is not configured on the server.',
      'GEMINI_NOT_CONFIGURED',
    );
  }

  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey: config.gemini.apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }

  return cachedClient;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientError(error) {
  const status = error?.status ?? error?.statusCode ?? error?.code;
  if (status === 429 || status === 500 || status === 502 || status === 503 || status === 504) {
    return true;
  }
  const msg = String(error?.message || '').toLowerCase();
  return (
    msg.includes('timeout') ||
    msg.includes('econnreset') ||
    msg.includes('etimedout') ||
    msg.includes('unavailable') ||
    msg.includes('overloaded') ||
    msg.includes('fetch failed')
  );
}

function mapGeminiError(error) {
  if (error instanceof AppError) return error;

  const status = Number(error?.status ?? error?.statusCode ?? 0);
  const rawMessage = String(error?.message || '').toLowerCase();

  if (rawMessage.includes('timeout') || error?.name === 'AbortError') {
    return new AppError(
      504,
      'The AI analysis request timed out. Please try again.',
      'GEMINI_TIMEOUT',
    );
  }

  if (status === 429 || rawMessage.includes('quota') || rawMessage.includes('rate limit')) {
    return new AppError(
      429,
      'The AI analysis service is currently rate-limited or out of quota. Please wait and try again.',
      'GEMINI_QUOTA_EXCEEDED',
    );
  }

  if (status === 401 || status === 403 || rawMessage.includes('api key')) {
    return new AppError(
      502,
      'The server could not authenticate with the AI analysis provider.',
      'GEMINI_AUTH_ERROR',
    );
  }

  if (status === 404 || rawMessage.includes('model not found') || rawMessage.includes('not found')) {
    return new AppError(
      502,
      'The configured AI analysis model is unavailable on the provider.',
      'GEMINI_MODEL_NOT_FOUND',
    );
  }

  if (rawMessage.includes('fetch failed') || rawMessage.includes('enotfound') || rawMessage.includes('econnrefused')) {
    return new AppError(
      502,
      'Unable to reach the AI analysis provider due to a network error.',
      'GEMINI_NETWORK_ERROR',
    );
  }

  return new AppError(
    502,
    'The AI analysis provider failed to process this request. Please try again.',
    'GEMINI_PROVIDER_ERROR',
  );
}

async function withTimeout(promise, timeoutMs) {
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          const timeoutErr = new Error('AI provider request timed out.');
          timeoutErr.name = 'AbortError';
          reject(timeoutErr);
        }, timeoutMs);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

export async function generateStructuredAnalysis({
  systemInstruction,
  userPrompt,
  responseSchema,
}) {
  const client = getClient();
  const maxRetries = config.gemini.maxRetries;
  let lastError = null;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      const interaction = await withTimeout(
        client.interactions.create({
          model: config.gemini.model,
          system_instruction: systemInstruction,
          input: userPrompt,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: responseSchema,
          },
        }),
        config.gemini.timeoutMs,
      );

      const rawText = interaction?.output_text;
      if (typeof rawText !== 'string' || !rawText.trim()) {
        throw new AppError(
          502,
          'The AI analysis service returned an empty response.',
          'GEMINI_EMPTY_RESPONSE',
        );
      }

      let parsed;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        throw new AppError(
          502,
          'The AI analysis service returned malformed structured data.',
          'GEMINI_INVALID_JSON',
        );
      }

      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new AppError(
          502,
          'The AI analysis service returned an unexpected response structure.',
          'GEMINI_INVALID_SCHEMA',
        );
      }

      return parsed;
    } catch (error) {
      lastError = error;
      const retryable = isTransientError(error) && !(error instanceof AppError);
      if (retryable && attempt < maxRetries) {
        await sleep(500 * Math.pow(2, attempt));
        continue;
      }
      throw mapGeminiError(error);
    }
  }

  throw mapGeminiError(lastError);
}

export async function generateSupportChatReply({ systemInstruction, message, history = [] }) {
  const client = getClient();
  const safeHistory = Array.isArray(history)
    ? history
        .filter(
          (item) =>
            item &&
            (item.role === 'user' || item.role === 'assistant') &&
            typeof item.content === 'string' &&
            item.content.trim(),
        )
        .slice(-12)
        .map((item) => `${item.role === 'user' ? 'User' : 'Assistant'}: ${item.content.trim().slice(0, 1500)}`)
    : [];

  const promptParts = [];
  if (safeHistory.length > 0) {
    promptParts.push('Recent conversation context:');
    promptParts.push(...safeHistory);
    promptParts.push('');
  }
  promptParts.push(`Latest user question: ${String(message).trim().slice(0, 2000)}`);

  try {
    const interaction = await withTimeout(
      client.interactions.create({
        model: config.gemini.model,
        system_instruction: systemInstruction,
        input: promptParts.join('\n'),
        store: false,
      }),
      Math.min(config.gemini.timeoutMs, 60000),
    );

    const reply = interaction?.output_text;
    if (typeof reply !== 'string' || !reply.trim()) {
      throw new AppError(
        502,
        'BriefReady Assistant returned an empty response. Please try again.',
        'GEMINI_EMPTY_RESPONSE',
      );
    }

    return reply.trim();
  } catch (error) {
    throw mapGeminiError(error);
  }
}

/**
 * Central API configuration for future OpenCode backend integration.
 *
 * No API keys or private secrets are ever read in frontend code.
 * Set `VITE_API_BASE_URL` in your environment when connecting the backend.
 * Sessions should rely on server-issued HttpOnly, Secure cookies (`credentials: 'include'`).
 */

const rawApiBaseUrl = (
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ||
  (import.meta.env.VITE_AUTH_API_URL as string | undefined) ||
  ''
)
  .trim()
  .replace(/\/+$/, '');

function resolveApiBaseUrl(configured: string): string {
  if (!configured) return '';
  if (typeof window === 'undefined') return configured;

  try {
    const parsed = new URL(configured, window.location.origin);
    const targetIsLoopback =
      parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
    const pageIsLoopback =
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1';

    // A cloud/HTTPS preview browser can never reach a localhost backend URL
    // (such as a stale VITE_API_BASE_URL=http://localhost:5000 secret).
    if (targetIsLoopback && (!pageIsLoopback || window.location.protocol === 'https:')) {
      return '';
    }
  } catch {
    return '';
  }

  return configured;
}

export const API_BASE_URL = resolveApiBaseUrl(rawApiBaseUrl);

/**
 * Defaulting to an empty string sends requests to the same-origin `/api/*`
 * backend mounted on the running server (or Vite dev proxy). Setting
 * `VITE_API_BASE_URL` overrides this when hosting the API on another origin.
 */
export function isBackendConfigured(): boolean {
  return import.meta.env.VITE_DISABLE_BACKEND !== 'true';
}

export const RESEND_COOLDOWN_SECONDS = 60;
export const OTP_LENGTH = 6;
export const OTP_EXPIRY_MINUTES = 10;

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<{ ok: boolean; status: number; data: T | null; message?: string }> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    },
  });

  const payload = (await response.json().catch(() => null)) as
    | (T & { message?: string })
    | null;

  return {
    ok: response.ok,
    status: response.status,
    data: payload,
    message: payload?.message,
  };
}

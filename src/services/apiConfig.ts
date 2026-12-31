/**
 * Central API configuration for future OpenCode backend integration.
 *
 * No API keys or private secrets are ever read in frontend code.
 * Set `VITE_API_BASE_URL` in your environment when connecting the backend.
 * Sessions should rely on server-issued HttpOnly, Secure cookies (`credentials: 'include'`).
 */

export const API_BASE_URL = (
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ||
  (import.meta.env.VITE_AUTH_API_URL as string | undefined) ||
  ''
)
  .trim()
  .replace(/\/+$/, '');

export function isBackendConfigured(): boolean {
  return API_BASE_URL.length > 0;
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

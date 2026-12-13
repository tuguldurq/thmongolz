import { cookies } from 'next/headers';
import { normalizeApiUrl } from './api-url';

export const ACCESS_COOKIE = 'tmz_access';
export const REFRESH_COOKIE = 'tmz_refresh';

export const apiUrl = normalizeApiUrl();

export async function setSession(session: {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}): Promise<void> {
  const store = await cookies();
  const secure =
    process.env.SESSION_COOKIE_SECURE === undefined
      ? process.env.NODE_ENV === 'production'
      : process.env.SESSION_COOKIE_SECURE === 'true';
  store.set(ACCESS_COOKIE, session.accessToken, {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge: session.expiresIn,
  });
  store.set(REFRESH_COOKIE, session.refreshToken, {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearSession(): Promise<void> {
  const store = await cookies();
  store.delete(ACCESS_COOKIE);
  store.delete(REFRESH_COOKIE);
}

export async function refreshSession(): Promise<string | null> {
  const store = await cookies();
  const refreshToken = store.get(REFRESH_COOKIE)?.value;
  if (!refreshToken) return null;
  const response = await fetch(`${apiUrl}/auth/refresh`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
    cache: 'no-store',
  });
  if (!response.ok) {
    await clearSession();
    return null;
  }
  const session = (await response.json()) as {
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
  };
  await setSession(session);
  return session.accessToken;
}

export async function authenticatedRequest(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const store = await cookies();
  let accessToken = store.get(ACCESS_COOKIE)?.value;
  if (!accessToken) accessToken = (await refreshSession()) ?? undefined;
  if (!accessToken) return new Response(null, { status: 401 });

  const request = (token: string) => {
    const headers = new Headers(init.headers);
    headers.set('authorization', `Bearer ${token}`);
    return fetch(`${apiUrl}${path}`, {
      ...init,
      headers,
      cache: 'no-store',
    });
  };
  let response = await request(accessToken);
  if (response.status === 401) {
    const refreshed = await refreshSession();
    if (refreshed) response = await request(refreshed);
  }
  return response;
}

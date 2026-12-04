import { ApiProblem } from './types';

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`/api/backend/${path.replace(/^\//, '')}`, {
    ...init,
    headers: {
      ...(init.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...init.headers,
    },
    cache: 'no-store',
  });
  if (!response.ok) {
    const problem = (await response.json().catch(() => ({
      status: response.status,
      code: 'REQUEST_FAILED',
      detail: 'The request could not be completed',
      traceId: '',
    }))) as ApiProblem;
    throw new Error(problem.detail || 'The request could not be completed');
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export function body(value: unknown): BodyInit {
  return JSON.stringify(value);
}

import { NextRequest, NextResponse } from 'next/server';
import { authenticatedRequest, apiUrl } from '@/lib/session';

async function proxy(request: NextRequest, path: string[]): Promise<NextResponse> {
  const incoming = new Headers(request.headers);
  const headers = new Headers();
  const contentType = incoming.get('content-type');
  if (contentType) headers.set('content-type', contentType);
  const idempotencyKey = incoming.get('idempotency-key');
  if (idempotencyKey) headers.set('idempotency-key', idempotencyKey);
  const target = `/${path.map(encodeURIComponent).join('/')}${request.nextUrl.search}`;
  const init: RequestInit = {
    method: request.method,
    headers,
    body:
      request.method === 'GET' || request.method === 'HEAD'
        ? undefined
        : await request.arrayBuffer(),
    cache: 'no-store',
  };
  const publicRequest =
    (path[0] === 'catalog' && request.method === 'GET') ||
    (path[0] === 'runtime' && request.method === 'GET') ||
    (path[0] === 'games' && path[2] === 'leaderboard' && request.method === 'GET') ||
    (path[0] === 'launch' && request.method === 'GET') ||
    (path[0] === 'beta' && path[1] === 'applications' && request.method === 'POST');
  const response = publicRequest
    ? await fetch(`${apiUrl}${target}`, init)
    : await authenticatedRequest(target, init);
  const body = await response.arrayBuffer();
  return new NextResponse(body, {
    status: response.status,
    headers: {
      'content-type': response.headers.get('content-type') ?? 'application/json',
      'cache-control': 'no-store',
    },
  });
}

type Context = { params: Promise<{ path: string[] }> };
export const GET = (request: NextRequest, context: Context) =>
  context.params.then(({ path }) => proxy(request, path));
export const POST = GET;
export const PATCH = GET;
export const PUT = GET;
export const DELETE = GET;

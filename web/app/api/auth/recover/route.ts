import { NextResponse } from 'next/server';
import { apiUrl } from '@/lib/session';

async function forward(request: Request, action: string): Promise<NextResponse> {
  const response = await fetch(`${apiUrl}/auth/${action}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: await request.text(),
  });
  return NextResponse.json(response.status === 204 ? {} : await response.json(), {
    status: response.status,
  });
}

export const requestReset = (request: Request) => forward(request, 'password-reset/request');
export const confirmReset = (request: Request) => forward(request, 'password-reset/confirm');
export const verifyEmail = (request: Request) => forward(request, 'email-verification/confirm');

export async function POST(request: Request): Promise<NextResponse> {
  const action = request.headers.get('x-recovery-action');
  if (action === 'confirm') return confirmReset(request);
  if (action === 'verify') return verifyEmail(request);
  return requestReset(request);
}

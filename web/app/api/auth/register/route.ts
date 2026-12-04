import { NextResponse } from 'next/server';
import { apiUrl, setSession } from '@/lib/session';

export async function POST(request: Request): Promise<NextResponse> {
  const response = await fetch(`${apiUrl}/auth/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: await request.text(),
  });
  const payload = (await response.json()) as Record<string, unknown>;
  if (!response.ok) {
    return NextResponse.json(payload, { status: response.status });
  }
  const registered = payload as {
    account: unknown;
    tokens: { accessToken: string; refreshToken: string; expiresIn: number };
  };
  await setSession(registered.tokens);
  return NextResponse.json({ account: registered.account, authenticated: true });
}

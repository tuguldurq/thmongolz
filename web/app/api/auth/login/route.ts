import { NextResponse } from 'next/server';
import { apiUrl, setSession } from '@/lib/session';

export async function POST(request: Request): Promise<NextResponse> {
  const response = await fetch(`${apiUrl}/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: await request.text(),
  });
  const payload = (await response.json()) as Record<string, unknown>;
  if (!response.ok) {
    return NextResponse.json(payload, { status: response.status });
  }
  const session = payload as {
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
  };
  await setSession(session);
  return NextResponse.json({ authenticated: true });
}

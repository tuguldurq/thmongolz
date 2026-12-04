import { NextResponse } from 'next/server';
import { authenticatedRequest } from '@/lib/session';

export async function GET(): Promise<NextResponse> {
  const response = await authenticatedRequest('/auth/me');
  if (!response.ok) {
    return NextResponse.json({ authenticated: false });
  }
  return NextResponse.json({ authenticated: true, account: await response.json() });
}

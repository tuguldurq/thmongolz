import { describe, expect, it, vi } from 'vitest';
import { ThemongolzClient } from '../src/client.js';

describe('ThemongolzClient', () => {
  it('uses bearer auth and automatically rotates an expired session', async () => {
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(
        Response.json({
          accessToken: 'fresh-access',
          refreshToken: 'fresh-refresh',
          expiresIn: 900,
          tokenType: 'Bearer',
        }),
      )
      .mockResolvedValueOnce(Response.json({ id: 'account-id' }));
    const refreshed = vi.fn();
    const client = new ThemongolzClient({
      baseUrl: 'https://api.example.test/api/v1',
      accessToken: 'expired-access',
      refreshToken: 'refresh-token',
      fetch,
      onTokenRefreshed: refreshed,
    });

    await expect(client.me()).resolves.toEqual({ id: 'account-id' });
    expect(fetch).toHaveBeenCalledTimes(3);
    const retryHeaders = fetch.mock.calls[2]?.[1]?.headers as Headers;
    expect(retryHeaders.get('authorization')).toBe('Bearer fresh-access');
    expect(refreshed).toHaveBeenCalledWith(
      expect.objectContaining({ accessToken: 'fresh-access' }),
    );
  });

  it('assigns idempotency keys to matchmaking mutations', async () => {
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValue(Response.json({ ticketId: 'ticket-id', status: 'QUEUED' }));
    const client = new ThemongolzClient({
      baseUrl: 'https://api.example.test/api/v1',
      accessToken: 'access',
      fetch,
    });

    await client.enqueue('lobby-id');
    const headers = fetch.mock.calls[0]?.[1]?.headers as Headers;
    expect(headers.get('idempotency-key')).toMatch(/^[0-9a-f-]{36}$/);
  });
});

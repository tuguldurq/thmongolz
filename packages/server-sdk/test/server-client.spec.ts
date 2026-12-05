import { describe, expect, it, vi } from 'vitest';
import { ThemongolzServer } from '../src/server-client.js';

describe('ThemongolzServer', () => {
  it('uses only the scoped server capability for introspection', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(
      Response.json({
        active: true,
        accountId: 'account-id',
        sessionId: 'session-id',
        serverId: 'server-id',
      }),
    );
    const sdk = new ThemongolzServer({
      apiBaseUrl: 'https://api.example.test/api/v1',
      serverId: 'server-id',
      capabilitySecret: 'server-secret',
      fetch,
    });

    await sdk.introspect('player-credential');
    expect(fetch).toHaveBeenCalledWith(
      'https://api.example.test/api/v1/servers/server-id/sessions/introspect',
      expect.objectContaining({
        body: JSON.stringify({ token: 'player-credential' }),
        headers: {
          'content-type': 'application/json',
          authorization: 'Bearer server-secret',
        },
      }),
    );
  });

  it('rejects failed heartbeats explicitly', async () => {
    const sdk = new ThemongolzServer({
      apiBaseUrl: 'https://api.example.test/api/v1',
      serverId: 'server-id',
      capabilitySecret: 'server-secret',
      fetch: vi.fn().mockResolvedValue(new Response(null, { status: 503 })),
    });
    await expect(sdk.heartbeat({ activeSessions: 0, playerCount: 0 })).rejects.toThrow(
      'Server heartbeat rejected (503)',
    );
  });
});

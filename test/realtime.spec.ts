import { describe, expect, it, vi } from 'vitest';
import { RealtimeService } from '../src/multiplayer/realtime.service';

describe('RealtimeService', () => {
  it('persists a server-assigned sequence before publishing an event', async () => {
    const transaction = vi.fn(
      async (operation: (client: { query: ReturnType<typeof vi.fn> }) => Promise<unknown>) =>
        operation({
          query: vi
            .fn()
            .mockResolvedValueOnce({ rows: [{ realtime_sequence: '7' }] })
            .mockResolvedValueOnce({ rows: [] }),
        }),
    );
    const database = {
      query: vi.fn().mockResolvedValue({ rows: [{ id: 'session-id' }] }),
      transaction,
    };
    const publish = vi.fn().mockResolvedValue(undefined);
    const service = new RealtimeService(database as never, { publish } as never);

    const event = await service.publish('session-id', 'account-id', 'turn.action', {
      action: 'move',
    });

    expect(event).toMatchObject({
      specVersion: 1,
      sessionId: 'session-id',
      accountId: 'account-id',
      type: 'turn.action',
      sequence: 7,
      data: { action: 'move' },
    });
    expect(publish).toHaveBeenCalledWith('session-id', event);
  });
});

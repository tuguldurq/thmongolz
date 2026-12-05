import { describe, expect, it, vi } from 'vitest';
import { MeteringService } from '../src/hosting/metering.service';

describe('MeteringService', () => {
  it('ties each usage row to one authenticated health source event', async () => {
    const inserted: unknown[][] = [];
    const client = {
      query: vi
        .fn()
        .mockResolvedValueOnce({
          rows: [
            {
              health_id: '7',
              server_id: 'server-id',
              game_id: 'game-id',
              studio_id: 'studio-id',
              received_at: new Date('2026-12-06T00:00:00Z'),
              active_sessions: 2,
              player_count: 2,
              cpu_percent: '50',
              cpu_milli: 1000,
              memory_mib: 512,
              storage_mib: 1024,
              interval_seconds: 60,
              bandwidth_bytes: '4096',
            },
          ],
        })
        .mockImplementation((_sql: string, values: unknown[] = []) => {
          inserted.push(values);
          return Promise.resolve({ rows: [] });
        }),
    };
    const database = {
      transaction: (operation: (value: unknown) => Promise<unknown>) => operation(client),
      query: vi.fn().mockResolvedValue({ rows: [] }),
    };
    const service = new MeteringService(database as never);

    await expect(service.processHealthMeasurements()).resolves.toBe(1);
    const measurement = inserted.find((values) => values[3] === '7');
    expect(measurement).toEqual([
      'server-id',
      'game-id',
      'studio-id',
      '7',
      new Date('2026-12-06T00:00:00Z'),
      60,
      30000,
      30720,
      61440,
      4096,
      2,
    ]);
  });
});

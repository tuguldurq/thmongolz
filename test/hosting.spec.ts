import { BadRequestException, ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { HostingService } from '../src/hosting/hosting.service';
import { UpsertHostingPolicyDto } from '../src/hosting/hosting.dto';

const manifest = {
  resources: {
    cpuMilli: 750,
    memoryMiB: 1024,
    storageMiB: 2048,
    maxProcesses: 64,
  },
};

describe('HostingService', () => {
  it('rejects invalid autoscaling bounds before persistence', async () => {
    const database = {
      query: vi.fn().mockResolvedValue({
        rows: [
          {
            id: 'game-id',
            studio_id: 'studio-id',
            status: 'PUBLISHED',
            published_version_id: 'version-id',
            server_mode: 'PLATFORM_HOSTED',
            manifest,
          },
        ],
      }),
    };
    const service = new HostingService(
      database as never,
      { requireRole: vi.fn().mockResolvedValue('DEVELOPER') } as never,
    );

    const invalid = Object.assign(new UpsertHostingPolicyDto(), {
      minInstances: 4,
      maxInstances: 2,
      targetPlayersPerInstance: 32,
      enabledRegions: ['sea-sin-1'],
    });
    await expect(service.upsertPolicy('game-id', 'account-id', invalid)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('enforces plan server quotas for platform hosting', async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce({
        rows: [
          {
            studio_id: 'studio-id',
            plan_id: 'free-monthly',
            spending_limit_cents: 0,
            alert_threshold_percent: 80,
            max_platform_servers: 1,
          },
        ],
      })
      .mockResolvedValueOnce({ rows: [{ count: '1' }] });
    const service = new HostingService({ query } as never, {} as never);

    await expect(service.enforceProvisioningQuota('game-id', 'studio-id')).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('returns a platform-scoped runtime profile from the manifest', async () => {
    const row = {
      game_id: 'game-id',
      game_version_id: 'version-id',
      target_players_per_instance: 16,
      cpu_milli: 750,
      memory_mib: 1024,
      storage_mib: 2048,
      max_processes: 64,
      egress_allowlist: ['https://telemetry.example.com'],
      enabled_regions: ['sea-sin-1'],
    };
    const service = new HostingService(
      { query: vi.fn().mockResolvedValue({ rows: [row] }) } as never,
      {} as never,
    );

    await expect(service.provisioningPolicy('game-id', 'sea-sin-1')).resolves.toMatchObject({
      targetPlayersPerInstance: 16,
      resources: {
        cpuMilli: 750,
        memoryMiB: 1024,
        nonRoot: true,
        readOnlyRootFilesystem: true,
        allowPrivilegeEscalation: false,
        droppedCapabilities: ['ALL'],
        metadataEndpointsDenied: true,
      },
    });
  });
});

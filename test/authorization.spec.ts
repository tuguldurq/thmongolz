import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { StudioAccessService } from '../src/studios/studio-access.service';

describe('StudioAccessService', () => {
  it('allows an account with sufficient studio permission', async () => {
    const query = vi.fn().mockResolvedValue({ rows: [{ role: 'ADMIN' }] });
    const service = new StudioAccessService({ query } as never);

    await expect(service.requireRole('studio-id', 'account-id', 'DEVELOPER')).resolves.toBe(
      'ADMIN',
    );
  });

  it('hides a studio when the account is not a member', async () => {
    const query = vi.fn().mockResolvedValue({ rows: [] });
    const service = new StudioAccessService({ query } as never);

    await expect(
      service.requireRole('studio-id', 'other-account', 'VIEWER'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});

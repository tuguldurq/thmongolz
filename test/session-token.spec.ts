import { ConfigService } from '@nestjs/config';
import { describe, expect, it } from 'vitest';
import { validateEnvironment } from '../src/config/env';
import { SessionTokenService } from '../src/multiplayer/session-token.service';

const environment = validateEnvironment({
  DATABASE_URL: 'postgresql://user:secret@localhost:5432/app',
  REDIS_URL: 'redis://localhost:6379',
  PUBLIC_BASE_URL: 'https://api.example.test',
  JWT_SECRET: 'test-secret-that-is-long-enough-32',
});

describe('SessionTokenService', () => {
  it('binds credentials to the exact server and session', async () => {
    const service = new SessionTokenService(new ConfigService(environment));
    const claims = {
      accountId: 'account-id',
      gameId: 'game-id',
      versionId: 'version-id',
      sessionId: 'session-id',
      regionId: 'east-asia-1',
      serverId: 'server-a',
      matchId: 'match-id',
    };
    const issued = await service.issue(claims);

    await expect(service.verify(issued.token, 'server-a')).resolves.toMatchObject({
      ...claims,
      jti: issued.jti,
    });
    await expect(service.verify(issued.token, 'server-b')).rejects.toThrow(
      'Invalid game session credential',
    );
  });
});

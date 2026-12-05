import { describe, expect, it, vi } from 'vitest';
import { validateEnvironment } from '../src/config/env';
import { HealthController } from '../src/health/health.controller';

describe('environment validation', () => {
  const valid = {
    DATABASE_URL: 'postgresql://user:secret@localhost:5432/app',
    REDIS_URL: 'redis://localhost:6379',
  };

  it('rejects missing production dependencies', () => {
    expect(() => validateEnvironment({})).toThrow('Invalid environment configuration');
  });

  it('applies safe documented defaults', () => {
    expect(validateEnvironment(valid)).toMatchObject({
      NODE_ENV: 'development',
      PORT: 3000,
      SESSION_TOKEN_TTL_SECONDS: 300,
    });
  });

  it('requires production secrets and package scanner configuration', () => {
    expect(() =>
      validateEnvironment({
        ...valid,
        NODE_ENV: 'production',
      }),
    ).toThrow('JWT_SECRET must be set in production');

    expect(() =>
      validateEnvironment({
        ...valid,
        NODE_ENV: 'production',
        JWT_SECRET: 'a-production-secret-that-is-at-least-32-characters',
      }),
    ).toThrow('package scanner endpoint and token are required in production');

    expect(() =>
      validateEnvironment({
        ...valid,
        NODE_ENV: 'production',
        JWT_SECRET: 'a-production-secret-that-is-at-least-32-characters',
        PACKAGE_SCANNER_ENDPOINT: 'https://scanner.example.test/scan',
        PACKAGE_SCANNER_TOKEN: 'scanner-token-is-long',
      }),
    ).toThrow('server orchestrator endpoint and token are required in production');
  });
});

describe('HealthController', () => {
  it('reports liveness without an external dependency', () => {
    const controller = new HealthController({} as never, {} as never, {} as never);
    expect(controller.liveness()).toEqual({ status: 'ok' });
  });

  it('checks database readiness', async () => {
    const query = vi.fn().mockResolvedValue({ rows: [{ '?column?': 1 }] });
    const controller = new HealthController(
      { get: vi.fn().mockReturnValue('1.2.3') } as never,
      { query } as never,
      { ping: vi.fn().mockResolvedValue('PONG') } as never,
    );

    await expect(controller.readiness()).resolves.toEqual({
      status: 'ready',
      checks: { database: 'ok', redis: 'ok' },
      version: '1.2.3',
    });
    expect(query).toHaveBeenCalledWith('select 1');
  });
});

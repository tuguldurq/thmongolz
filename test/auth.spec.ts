import { VERSION_NEUTRAL } from '@nestjs/common';
import { VERSION_METADATA } from '@nestjs/common/constants';
import { ConfigService } from '@nestjs/config';
import { describe, expect, it } from 'vitest';
import { AuthController } from '../src/auth/auth.controller';
import { PasswordService } from '../src/auth/password.service';
import { TokenService } from '../src/auth/token.service';
import { validateEnvironment } from '../src/config/env';

const environment = validateEnvironment({
  DATABASE_URL: 'postgresql://user:secret@localhost:5432/app',
  REDIS_URL: 'redis://localhost:6379',
  PUBLIC_BASE_URL: 'https://api.example.test',
  JWT_SECRET: 'test-secret-that-is-long-enough-32',
});

describe('AuthController', () => {
  it('keeps authentication available at versioned and legacy neutral routes', () => {
    expect(Reflect.getMetadata(VERSION_METADATA, AuthController)).toEqual([
      '1',
      VERSION_NEUTRAL,
    ]);
  });
});

describe('PasswordService', () => {
  it('uses Argon2 hashes and verifies without storing plaintext', async () => {
    const service = new PasswordService();
    const password = 'correct horse battery staple';
    const passwordHash = await service.hash(password);

    expect(passwordHash).toMatch(/^\$argon2id\$/);
    expect(passwordHash).not.toContain(password);
    await expect(service.verify(passwordHash, password)).resolves.toBe(true);
    await expect(service.verify(passwordHash, 'wrong password')).resolves.toBe(false);
  });
});

describe('TokenService', () => {
  it('issues audience- and issuer-bound access tokens', async () => {
    const service = new TokenService(new ConfigService(environment));
    const principal = {
      accountId: 'a7de0d5a-06d3-4a1d-b2e0-18e18ccaf5e2',
      email: 'developer@example.test',
      username: 'developer',
      platformRoles: ['PLATFORM_ADMIN' as const],
    };

    const token = await service.createAccessToken(principal);

    await expect(service.verifyAccessToken(token)).resolves.toEqual(principal);
    await expect(service.verifyAccessToken(`${token}x`)).rejects.toThrow('Invalid access token');
  });

  it('creates random, independently hashable refresh tokens', () => {
    const service = new TokenService(new ConfigService(environment));
    const first = service.createRefreshToken();
    const second = service.createRefreshToken();

    expect(first.token).not.toBe(second.token);
    expect(first.hash).toHaveLength(64);
    expect(service.hashToken(first.token)).toBe(first.hash);
  });
});
